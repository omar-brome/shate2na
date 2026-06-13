"""Initial schema: beaches, amenities, reviews, beach_stats

Revision ID: 0001
Revises:
Create Date: 2026-06-13

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = "0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "beaches",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("name_en", sa.String(length=120), nullable=False),
        sa.Column("name_ar", sa.String(length=120), nullable=False),
        sa.Column(
            "region",
            sa.Enum(
                "north",
                "mount_lebanon",
                "beirut",
                "south",
                name="region",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("description_en", sa.Text(), nullable=False),
        sa.Column("description_ar", sa.Text(), nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column("cover_image_url", sa.String(length=500), nullable=False),
        sa.Column(
            "entrance_fee",
            sa.Enum(
                "free",
                "paid",
                "unknown",
                name="entrancefee",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("is_public", sa.Boolean(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint("id"),
    )

    op.create_table(
        "amenities",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("beach_id", sa.Uuid(), nullable=False),
        sa.Column("has_parking", sa.Boolean(), nullable=False),
        sa.Column("has_showers", sa.Boolean(), nullable=False),
        sa.Column("has_toilets", sa.Boolean(), nullable=False),
        sa.Column("has_restaurants", sa.Boolean(), nullable=False),
        sa.Column("has_cafes", sa.Boolean(), nullable=False),
        sa.Column("has_sun_beds", sa.Boolean(), nullable=False),
        sa.Column("has_water_sports", sa.Boolean(), nullable=False),
        sa.Column("has_lifeguard", sa.Boolean(), nullable=False),
        sa.Column("is_pet_friendly", sa.Boolean(), nullable=False),
        sa.Column("is_family_friendly", sa.Boolean(), nullable=False),
        sa.ForeignKeyConstraint(["beach_id"], ["beaches.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("beach_id"),
    )

    op.create_table(
        "reviews",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("beach_id", sa.Uuid(), nullable=False),
        sa.Column("display_name", sa.String(length=40), nullable=False),
        sa.Column("overall_rating", sa.Float(), nullable=False),
        sa.Column("cleanliness_score", sa.Integer(), nullable=False),
        sa.Column(
            "crowd_level",
            sa.Enum(
                "empty",
                "quiet",
                "moderate",
                "busy",
                "packed",
                name="crowdlevel",
                native_enum=False,
            ),
            nullable=False,
        ),
        sa.Column("water_quality", sa.Integer(), nullable=False),
        sa.Column("comment_en", sa.Text(), nullable=True),
        sa.Column("comment_ar", sa.Text(), nullable=True),
        sa.Column("visit_date", sa.Date(), nullable=False),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["beach_id"], ["beaches.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_reviews_beach_id"), "reviews", ["beach_id"], unique=False
    )

    op.create_table(
        "beach_stats",
        sa.Column("beach_id", sa.Uuid(), nullable=False),
        sa.Column("avg_overall_rating", sa.Float(), nullable=True),
        sa.Column("avg_cleanliness_score", sa.Float(), nullable=True),
        sa.Column("avg_water_quality", sa.Float(), nullable=True),
        sa.Column(
            "most_common_crowd_level", sa.String(length=20), nullable=True
        ),
        sa.Column("total_reviews", sa.Integer(), nullable=False),
        sa.Column("last_updated", sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(["beach_id"], ["beaches.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("beach_id"),
    )


def downgrade() -> None:
    op.drop_table("beach_stats")
    op.drop_index(op.f("ix_reviews_beach_id"), table_name="reviews")
    op.drop_table("reviews")
    op.drop_table("amenities")
    op.drop_table("beaches")
