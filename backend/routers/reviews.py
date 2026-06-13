"""Review endpoints + beach stats recalculation (CONTRACT.md §1, endpoint table).

Routes:
    GET  /api/reviews/{beach_id} — paginated reviews, newest first (ReviewPage)
    POST /api/reviews            — create review, 201; recalculates the beach's
                                   BeachStats row inside the same transaction

Helper:
    recalc_beach_stats(db, beach_id) — upserts the BeachStats row from the
    current reviews of the beach (averages rounded to 2 decimals; most common
    crowd level = mode, ties broken by the busier level). Does NOT commit —
    the caller owns the transaction.
"""

from __future__ import annotations

import datetime
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from models.database import Beach, BeachStats, CrowdLevel, Review, get_db
from schemas.models import ReviewCreate, ReviewOut, ReviewPage

router = APIRouter(prefix="/api/reviews", tags=["reviews"])

# Definition order of CrowdLevel is quietest → busiest, so a higher index means
# a busier level. Used to break mode ties in favor of the busier level.
_CROWD_BUSYNESS: dict[CrowdLevel, int] = {
    level: index for index, level in enumerate(CrowdLevel)
}


def _utcnow() -> datetime.datetime:
    """Naive UTC timestamp (matches the models' created_at/last_updated)."""
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


def recalc_beach_stats(db: Session, beach_id: uuid.UUID) -> BeachStats:
    """Recompute and upsert the BeachStats row for `beach_id`.

    Runs inside the caller's transaction (flush new reviews first so the
    aggregates see them). Averages are rounded to 2 decimals; with zero
    reviews the averages and crowd level are reset to None.
    """
    total, avg_overall, avg_cleanliness, avg_water = db.execute(
        select(
            func.count(Review.id),
            func.avg(Review.overall_rating),
            func.avg(Review.cleanliness_score),
            func.avg(Review.water_quality),
        ).where(Review.beach_id == beach_id)
    ).one()

    crowd_counts = db.execute(
        select(Review.crowd_level, func.count(Review.id))
        .where(Review.beach_id == beach_id)
        .group_by(Review.crowd_level)
    ).all()

    most_common_crowd_level: str | None = None
    if crowd_counts:
        def _rank(row: tuple) -> tuple[int, int]:
            level = row[0] if isinstance(row[0], CrowdLevel) else CrowdLevel(row[0])
            return (row[1], _CROWD_BUSYNESS[level])

        best = max(crowd_counts, key=_rank)
        best_level = (
            best[0] if isinstance(best[0], CrowdLevel) else CrowdLevel(best[0])
        )
        most_common_crowd_level = best_level.value

    stats = db.get(BeachStats, beach_id)
    if stats is None:
        stats = BeachStats(beach_id=beach_id)
        db.add(stats)

    stats.total_reviews = int(total or 0)
    stats.avg_overall_rating = (
        round(float(avg_overall), 2) if avg_overall is not None else None
    )
    stats.avg_cleanliness_score = (
        round(float(avg_cleanliness), 2) if avg_cleanliness is not None else None
    )
    stats.avg_water_quality = (
        round(float(avg_water), 2) if avg_water is not None else None
    )
    stats.most_common_crowd_level = most_common_crowd_level
    stats.last_updated = _utcnow()
    return stats


@router.get("/{beach_id}", response_model=ReviewPage)
def list_reviews(
    beach_id: uuid.UUID,
    page: Annotated[int, Query(ge=1, description="1-based page number.")] = 1,
    page_size: Annotated[
        int, Query(ge=1, le=50, description="Reviews per page (max 50).")
    ] = 10,
    db: Session = Depends(get_db),
) -> ReviewPage:
    """Paginated reviews for a beach, newest first."""
    if db.get(Beach, beach_id) is None:
        raise HTTPException(status_code=404, detail="Beach not found")

    total = db.execute(
        select(func.count(Review.id)).where(Review.beach_id == beach_id)
    ).scalar_one()

    items = (
        db.execute(
            select(Review)
            .where(Review.beach_id == beach_id)
            .order_by(Review.created_at.desc(), Review.id.desc())
            .offset((page - 1) * page_size)
            .limit(page_size)
        )
        .scalars()
        .all()
    )

    return ReviewPage(
        items=[ReviewOut.model_validate(review) for review in items],
        total=total,
        page=page,
        page_size=page_size,
        has_more=page * page_size < total,
    )


@router.post("", response_model=ReviewOut, status_code=status.HTTP_201_CREATED)
def create_review(payload: ReviewCreate, db: Session = Depends(get_db)) -> Review:
    """Create a review and recalculate the beach's stats in one transaction."""
    if db.get(Beach, payload.beach_id) is None:
        raise HTTPException(status_code=404, detail="Beach not found")

    review = Review(
        beach_id=payload.beach_id,
        display_name=payload.display_name,
        overall_rating=payload.overall_rating,
        cleanliness_score=payload.cleanliness_score,
        crowd_level=payload.crowd_level,
        water_quality=payload.water_quality,
        comment_en=payload.comment_en,
        comment_ar=payload.comment_ar,
        visit_date=payload.visit_date,
    )
    db.add(review)
    db.flush()  # make the new review visible to the aggregate queries
    recalc_beach_stats(db, payload.beach_id)
    db.commit()
    db.refresh(review)
    return review
