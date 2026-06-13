"""Beach endpoints (CONTRACT.md §1, endpoint table).

Routes:
    GET /api/beaches            — filtered/sorted list of beaches
    GET /api/beaches/map        — lightweight pins for the map view
                                  (declared BEFORE /{beach_id}; route order matters)
    GET /api/beaches/{beach_id} — full beach detail or 404
"""

from __future__ import annotations

import uuid
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import case, func, or_, select
from sqlalchemy.orm import Session, selectinload

from models.database import Amenity, Beach, BeachStats, EntranceFee, Region, get_db
from schemas.models import AmenitiesOut, BeachOut, MapPin

router = APIRouter(prefix="/api/beaches", tags=["beaches"])

# Single source of truth for the 10 valid amenity flag names — derived from the
# contract schema so the validation list can never drift from AmenitiesOut.
AMENITY_FIELDS: tuple[str, ...] = tuple(AmenitiesOut.model_fields)


def _like_pattern(term: str) -> str:
    """Build a %substring% LIKE pattern with the wildcards in `term` escaped."""
    escaped = term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return f"%{escaped}%"


@router.get("", response_model=list[BeachOut])
def list_beaches(
    region: Annotated[
        Region | None,
        Query(description="Filter by region (north, mount_lebanon, beirut, south)."),
    ] = None,
    min_rating: Annotated[
        float | None,
        Query(
            ge=0,
            le=5,
            description=(
                "Only beaches whose average overall rating is at least this "
                "value. Unreviewed beaches are excluded when set."
            ),
        ),
    ] = None,
    entrance_fee: Annotated[
        Literal["free", "paid"] | None,
        Query(description="Filter by entrance fee (free or paid)."),
    ] = None,
    amenity: Annotated[
        list[str] | None,
        Query(
            description=(
                "Repeatable amenity flag that must be true, e.g. "
                "?amenity=has_parking&amenity=has_showers."
            ),
        ),
    ] = None,
    search: Annotated[
        str | None,
        Query(description="Case-insensitive substring match on name_en OR name_ar."),
    ] = None,
    sort: Annotated[
        Literal["name", "rating"],
        Query(
            description=(
                "name = name_en ascending (default); rating = average rating "
                "descending with unreviewed beaches last, then review count."
            ),
        ),
    ] = "name",
    db: Session = Depends(get_db),
) -> list[Beach]:
    """List beaches with optional region/rating/fee/amenity/search filters."""
    stmt = select(Beach).options(
        selectinload(Beach.amenities), selectinload(Beach.stats)
    )

    if region is not None:
        stmt = stmt.where(Beach.region == region)

    if entrance_fee is not None:
        stmt = stmt.where(Beach.entrance_fee == EntranceFee(entrance_fee))

    if amenity:
        invalid = sorted({name for name in amenity if name not in AMENITY_FIELDS})
        if invalid:
            raise HTTPException(
                status_code=422,
                detail=(
                    f"Unknown amenity field(s): {', '.join(invalid)}. "
                    f"Valid values: {', '.join(AMENITY_FIELDS)}."
                ),
            )
        stmt = stmt.join(Amenity, Amenity.beach_id == Beach.id)
        for name in dict.fromkeys(amenity):  # dedupe, preserve order
            stmt = stmt.where(getattr(Amenity, name).is_(True))

    if search is not None and search.strip():
        pattern = _like_pattern(search.strip())
        stmt = stmt.where(
            or_(
                Beach.name_en.ilike(pattern, escape="\\"),
                Beach.name_ar.ilike(pattern, escape="\\"),
            )
        )

    needs_stats_join = min_rating is not None or sort == "rating"
    if needs_stats_join:
        stmt = stmt.outerjoin(BeachStats, BeachStats.beach_id == Beach.id)

    if min_rating is not None:
        # NULL averages fail the comparison, so unreviewed beaches drop out.
        stmt = stmt.where(BeachStats.avg_overall_rating >= min_rating)

    if sort == "rating":
        stmt = stmt.order_by(
            # Portable "NULLS LAST": rated beaches (0) before unrated (1).
            case((BeachStats.avg_overall_rating.is_(None), 1), else_=0).asc(),
            BeachStats.avg_overall_rating.desc(),
            func.coalesce(BeachStats.total_reviews, 0).desc(),
            Beach.name_en.asc(),
        )
    else:
        stmt = stmt.order_by(Beach.name_en.asc())

    return list(db.execute(stmt).scalars().unique().all())


@router.get("/map", response_model=list[MapPin])
def get_map_pins(db: Session = Depends(get_db)) -> list[MapPin]:
    """All beaches as lightweight map pins (id, names, coords, rating)."""
    beaches = (
        db.execute(
            select(Beach)
            .options(selectinload(Beach.stats))
            .order_by(Beach.name_en.asc())
        )
        .scalars()
        .all()
    )
    return [
        MapPin(
            id=beach.id,
            name_en=beach.name_en,
            name_ar=beach.name_ar,
            region=beach.region,
            latitude=beach.latitude,
            longitude=beach.longitude,
            avg_rating=beach.stats.avg_overall_rating if beach.stats else None,
            total_reviews=beach.stats.total_reviews if beach.stats else 0,
        )
        for beach in beaches
    ]


@router.get("/{beach_id}", response_model=BeachOut)
def get_beach(beach_id: uuid.UUID, db: Session = Depends(get_db)) -> Beach:
    """Full beach detail with amenities and stats, or 404."""
    beach = db.get(
        Beach,
        beach_id,
        options=(selectinload(Beach.amenities), selectinload(Beach.stats)),
    )
    if beach is None:
        raise HTTPException(status_code=404, detail="Beach not found")
    return beach
