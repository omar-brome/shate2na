"""Pydantic v2 response/request schemas for the Shate2na API (CONTRACT.md §1).

Note on BeachOut.stats: it is declared as a required-shape `BeachStatsOut` that
is NEVER null in API responses. A `mode="before"` validator (plus a default
factory) synthesizes an empty stats object (`total_reviews=0`, all averages
None) whenever the ORM `Beach.stats` relationship is None — so routers can
simply do `BeachOut.model_validate(beach)` without special-casing unreviewed
beaches.
"""

from __future__ import annotations

import datetime
import uuid
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, StringConstraints, field_validator

from models.database import CrowdLevel, EntranceFee, Region


class AmenitiesOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    has_parking: bool
    has_showers: bool
    has_toilets: bool
    has_restaurants: bool
    has_cafes: bool
    has_sun_beds: bool
    has_water_sports: bool
    has_lifeguard: bool
    is_pet_friendly: bool
    is_family_friendly: bool


class BeachStatsOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    avg_overall_rating: float | None = None
    avg_cleanliness_score: float | None = None
    avg_water_quality: float | None = None
    most_common_crowd_level: str | None = None
    total_reviews: int = 0


def _empty_stats() -> BeachStatsOut:
    return BeachStatsOut(
        avg_overall_rating=None,
        avg_cleanliness_score=None,
        avg_water_quality=None,
        most_common_crowd_level=None,
        total_reviews=0,
    )


class BeachOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name_en: str
    name_ar: str
    region: Region
    description_en: str
    description_ar: str
    latitude: float
    longitude: float
    cover_image_url: str
    entrance_fee: EntranceFee
    is_public: bool
    created_at: datetime.datetime
    stats: BeachStatsOut = Field(default_factory=_empty_stats)
    amenities: AmenitiesOut | None = None

    @field_validator("stats", mode="before")
    @classmethod
    def _stats_never_null(cls, value: object) -> object:
        """Beaches without a BeachStats row still serialize with default stats."""
        if value is None:
            return _empty_stats()
        return value


class MapPin(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name_en: str
    name_ar: str
    region: Region
    latitude: float
    longitude: float
    avg_rating: float | None = None
    total_reviews: int = 0


class ReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    beach_id: uuid.UUID
    display_name: str
    overall_rating: float
    cleanliness_score: int
    crowd_level: CrowdLevel
    water_quality: int
    comment_en: str | None = None
    comment_ar: str | None = None
    visit_date: datetime.date
    created_at: datetime.datetime


class ReviewCreate(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    beach_id: uuid.UUID
    display_name: Annotated[
        str, StringConstraints(strip_whitespace=True, min_length=2, max_length=40)
    ]
    overall_rating: float = Field(ge=1, le=5)
    cleanliness_score: int = Field(ge=1, le=5)
    crowd_level: CrowdLevel
    water_quality: int = Field(ge=1, le=5)
    comment_en: str | None = None
    comment_ar: str | None = None
    visit_date: datetime.date


class ReviewPage(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    items: list[ReviewOut]
    total: int
    page: int
    page_size: int
    has_more: bool
