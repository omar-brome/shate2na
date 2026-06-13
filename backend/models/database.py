"""SQLAlchemy 2.0 declarative models and database session setup for Shate2na.

Exports (per CONTRACT.md §1):
    Base, engine, SessionLocal, get_db,
    Region, EntranceFee, CrowdLevel,
    Beach, Amenity, Review, BeachStats
"""

from __future__ import annotations

import datetime
import enum
import os
import uuid
from typing import Generator

from dotenv import load_dotenv
from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    Uuid,
    create_engine,
)
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    Session,
    mapped_column,
    relationship,
    sessionmaker,
)

load_dotenv()

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./shate2na.db")

# SQLite needs check_same_thread disabled so FastAPI can share connections
# across its threadpool; other backends need no special connect args.
_connect_args = (
    {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
)

engine = create_engine(DATABASE_URL, connect_args=_connect_args)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session and always closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _utcnow() -> datetime.datetime:
    """Naive UTC timestamp for column defaults.

    Replacement for the deprecated ``datetime.datetime.utcnow`` (same naive-UTC
    semantics, no DeprecationWarning on Python 3.12+).
    """
    return datetime.datetime.now(datetime.timezone.utc).replace(tzinfo=None)


# ---------------------------------------------------------------------------
# Enums (stored as lowercase strings in the DB — native_enum=False)
# ---------------------------------------------------------------------------


class Region(str, enum.Enum):
    NORTH = "north"
    MOUNT_LEBANON = "mount_lebanon"
    BEIRUT = "beirut"
    SOUTH = "south"


class EntranceFee(str, enum.Enum):
    FREE = "free"
    PAID = "paid"
    UNKNOWN = "unknown"


class CrowdLevel(str, enum.Enum):
    EMPTY = "empty"
    QUIET = "quiet"
    MODERATE = "moderate"
    BUSY = "busy"
    PACKED = "packed"


def _enum_column(enum_cls: type[enum.Enum]) -> Enum:
    """Portable string-backed Enum column storing the lowercase values."""
    return Enum(
        enum_cls,
        native_enum=False,
        values_callable=lambda e: [m.value for m in e],
    )


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------


class Base(DeclarativeBase):
    pass


class Beach(Base):
    __tablename__ = "beaches"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name_en: Mapped[str] = mapped_column(String(120), nullable=False)
    name_ar: Mapped[str] = mapped_column(String(120), nullable=False)
    region: Mapped[Region] = mapped_column(_enum_column(Region), nullable=False)
    description_en: Mapped[str] = mapped_column(Text, nullable=False)
    description_ar: Mapped[str] = mapped_column(Text, nullable=False)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    cover_image_url: Mapped[str] = mapped_column(String(500), nullable=False)
    entrance_fee: Mapped[EntranceFee] = mapped_column(
        _enum_column(EntranceFee), nullable=False, default=EntranceFee.UNKNOWN
    )
    is_public: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )

    amenities: Mapped["Amenity | None"] = relationship(
        "Amenity",
        back_populates="beach",
        uselist=False,
        cascade="all, delete-orphan",
    )
    reviews: Mapped[list["Review"]] = relationship(
        "Review",
        back_populates="beach",
        cascade="all, delete-orphan",
        order_by="Review.created_at.desc()",
    )
    stats: Mapped["BeachStats | None"] = relationship(
        "BeachStats",
        back_populates="beach",
        uselist=False,
        cascade="all, delete-orphan",
    )


class Amenity(Base):
    __tablename__ = "amenities"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    beach_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("beaches.id", ondelete="CASCADE"), nullable=False, unique=True
    )
    has_parking: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_showers: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_toilets: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_restaurants: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    has_cafes: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_sun_beds: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    has_water_sports: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    has_lifeguard: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    is_pet_friendly: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )
    is_family_friendly: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False
    )

    beach: Mapped["Beach"] = relationship("Beach", back_populates="amenities")


class Review(Base):
    __tablename__ = "reviews"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    beach_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("beaches.id", ondelete="CASCADE"), nullable=False, index=True
    )
    display_name: Mapped[str] = mapped_column(String(40), nullable=False)
    overall_rating: Mapped[float] = mapped_column(Float, nullable=False)
    cleanliness_score: Mapped[int] = mapped_column(Integer, nullable=False)
    crowd_level: Mapped[CrowdLevel] = mapped_column(
        _enum_column(CrowdLevel), nullable=False
    )
    water_quality: Mapped[int] = mapped_column(Integer, nullable=False)
    comment_en: Mapped[str | None] = mapped_column(Text, nullable=True)
    comment_ar: Mapped[str | None] = mapped_column(Text, nullable=True)
    visit_date: Mapped[datetime.date] = mapped_column(Date, nullable=False)
    created_at: Mapped[datetime.datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )

    beach: Mapped["Beach"] = relationship("Beach", back_populates="reviews")


class BeachStats(Base):
    __tablename__ = "beach_stats"

    beach_id: Mapped[uuid.UUID] = mapped_column(
        Uuid, ForeignKey("beaches.id", ondelete="CASCADE"), primary_key=True
    )
    avg_overall_rating: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_cleanliness_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    avg_water_quality: Mapped[float | None] = mapped_column(Float, nullable=True)
    most_common_crowd_level: Mapped[str | None] = mapped_column(
        String(20), nullable=True
    )
    total_reviews: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_updated: Mapped[datetime.datetime] = mapped_column(
        DateTime, nullable=False, default=_utcnow
    )

    beach: Mapped["Beach"] = relationship("Beach", back_populates="stats")
