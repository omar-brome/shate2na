"""Amenities endpoint (CONTRACT.md §1, endpoint table).

Routes:
    GET /api/amenities/{beach_id} — AmenitiesOut for the beach, or 404 if the
    beach does not exist. A beach that exists but has no amenities row yet
    serializes as an all-false AmenitiesOut so the response shape stays stable.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from models.database import Amenity, Beach, get_db
from schemas.models import AmenitiesOut

router = APIRouter(prefix="/api/amenities", tags=["amenities"])


@router.get("/{beach_id}", response_model=AmenitiesOut)
def get_amenities(beach_id: uuid.UUID, db: Session = Depends(get_db)) -> AmenitiesOut:
    """Amenities for a beach, or 404 when the beach does not exist."""
    amenity = db.execute(
        select(Amenity).where(Amenity.beach_id == beach_id)
    ).scalar_one_or_none()
    if amenity is not None:
        return AmenitiesOut.model_validate(amenity)

    if db.get(Beach, beach_id) is None:
        raise HTTPException(status_code=404, detail="Beach not found")

    # Beach exists but has no amenities row — default everything to false.
    return AmenitiesOut(**dict.fromkeys(AmenitiesOut.model_fields, False))
