"""allow_multiple_active_sessions_per_context

Revision ID: 604c0a6e54c6
Revises: faculty_practice_simple
Create Date: 2026-12-11 00:47:50.096921

Replace the single active session per user constraint with:
- One active session per user per context (context_id) for sessions with context
- One active session per user for legacy sessions without context (context_id IS NULL)
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '604c0a6e54c6'
down_revision: Union[str, None] = 'faculty_practice_simple'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Drop the old single active session per user index
    op.drop_index(op.f('one_active_session_per_user'), table_name='assessment_sessions', postgresql_where="((status)::text = 'in_progress'::text)")
    
    # Create new index: one active session per user per context (for sessions with context_id)
    op.create_index(
        'one_active_session_per_user_per_context',
        'assessment_sessions',
        ['user_id', 'context_id'],
        unique=True,
        postgresql_where="((status)::text = 'in_progress'::text) AND (context_id IS NOT NULL)"
    )
    
    # Create index: one active legacy session per user (for sessions without context_id)
    op.create_index(
        'one_active_legacy_session_per_user',
        'assessment_sessions',
        ['user_id'],
        unique=True,
        postgresql_where="((status)::text = 'in_progress'::text) AND (context_id IS NULL)"
    )


def downgrade() -> None:
    # Drop the new indexes
    op.drop_index('one_active_session_per_user_per_context', table_name='assessment_sessions', postgresql_where="((status)::text = 'in_progress'::text) AND (context_id IS NOT NULL)")
    op.drop_index('one_active_legacy_session_per_user', table_name='assessment_sessions', postgresql_where="((status)::text = 'in_progress'::text) AND (context_id IS NULL)")
    
    # Restore the old index
    op.create_index(
        op.f('one_active_session_per_user'),
        'assessment_sessions',
        ['user_id'],
        unique=True,
        postgresql_where="((status)::text = 'in_progress'::text)"
    )
