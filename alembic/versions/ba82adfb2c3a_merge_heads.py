"""merge_heads

Revision ID: ba82adfb2c3a
Revises: add_interview_pool_cache_key, use_unspecified_student_department_default
Create Date: 2026-12-10 23:15:46.711390

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ba82adfb2c3a'
down_revision: Union[str, None] = ('add_interview_pool_cache_key', 'use_unspecified_student_department_default')
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    pass


def downgrade() -> None:
    pass
