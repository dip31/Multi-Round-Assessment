"""Add stable cache identity to generated interview question pools."""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "add_interview_pool_cache_key"
down_revision: Union[str, Sequence[str], None] = (
    "47555f247a64",
    "add_faculty_practice_assignments",
)
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "approved_question_pools",
        sa.Column("generation_cache_key", sa.String(length=64), nullable=True),
    )
    op.add_column(
        "approved_question_pools",
        sa.Column("interview_type", sa.String(length=30), nullable=True),
    )
    op.create_index(
        "ix_approved_question_pools_generation_cache_key",
        "approved_question_pools",
        ["generation_cache_key"],
    )
    op.create_index(
        "ix_approved_question_pools_interview_type",
        "approved_question_pools",
        ["interview_type"],
    )


def downgrade() -> None:
    op.drop_index(
        "ix_approved_question_pools_interview_type",
        table_name="approved_question_pools",
    )
    op.drop_index(
        "ix_approved_question_pools_generation_cache_key",
        table_name="approved_question_pools",
    )
    op.drop_column("approved_question_pools", "interview_type")
    op.drop_column("approved_question_pools", "generation_cache_key")
