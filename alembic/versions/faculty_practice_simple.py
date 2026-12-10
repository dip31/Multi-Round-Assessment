"""add faculty practice assessment tables

Revision ID: faculty_practice_simple
Revises: ba82adfb2c3a
Create Date: 2026-12-10 23:20:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = 'faculty_practice_simple'
down_revision: Union[str, None] = 'ba82adfb2c3a'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create faculty_practice_assessments table
    op.create_table(
        'faculty_practice_assessments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('faculty_id', sa.Integer(), nullable=False),
        sa.Column('request_key', sa.String(length=80), nullable=True),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('instructions', sa.Text(), nullable=True),
        sa.Column('availability_start', sa.DateTime(), nullable=True),
        sa.Column('availability_end', sa.DateTime(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='published'),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['faculty_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('faculty_id', 'request_key', name='uq_faculty_practice_request_key')
    )
    op.create_index(op.f('ix_faculty_practice_assessments_faculty_id'), 'faculty_practice_assessments', ['faculty_id'], unique=False)

    # Create faculty_practice_assessment_rounds table
    op.create_table(
        'faculty_practice_assessment_rounds',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('assessment_id', sa.Integer(), nullable=False),
        sa.Column('round_type', sa.String(length=20), nullable=False),
        sa.Column('sequence', sa.Integer(), nullable=False),
        sa.Column('configuration', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='{}'),
        sa.ForeignKeyConstraint(['assessment_id'], ['faculty_practice_assessments.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('assessment_id', 'sequence', name='uq_faculty_practice_round_sequence')
    )
    op.create_index(op.f('ix_faculty_practice_assessment_rounds_assessment_id'), 'faculty_practice_assessment_rounds', ['assessment_id'], unique=False)

    # Create faculty_practice_assignments table
    op.create_table(
        'faculty_practice_assignments',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('assessment_id', sa.Integer(), nullable=False),
        sa.Column('student_id', sa.Integer(), nullable=False),
        sa.Column('assigned_at', sa.DateTime(), nullable=False, server_default=sa.func.now()),
        sa.ForeignKeyConstraint(['assessment_id'], ['faculty_practice_assessments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['student_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('assessment_id', 'student_id', name='uq_faculty_practice_recipient')
    )
    op.create_index(op.f('ix_faculty_practice_assignments_assessment_id'), 'faculty_practice_assignments', ['assessment_id'], unique=False)
    op.create_index(op.f('ix_faculty_practice_assignments_student_id'), 'faculty_practice_assignments', ['student_id'], unique=False)

    # Create faculty_practice_round_attempts table
    op.create_table(
        'faculty_practice_round_attempts',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('assignment_id', sa.Integer(), nullable=False),
        sa.Column('assessment_round_id', sa.Integer(), nullable=False),
        sa.Column('session_id', sa.Integer(), nullable=False),
        sa.Column('round_id', sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(['assignment_id'], ['faculty_practice_assignments.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['assessment_round_id'], ['faculty_practice_assessment_rounds.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_id'], ['assessment_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['round_id'], ['assessment_rounds.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('assignment_id', 'assessment_round_id', name='uq_faculty_practice_round_attempt'),
        sa.UniqueConstraint('session_id', 'round_id', name='uq_faculty_practice_engine_link')
    )
    op.create_index(op.f('ix_faculty_practice_round_attempts_assignment_id'), 'faculty_practice_round_attempts', ['assignment_id'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_faculty_practice_round_attempts_assignment_id'), table_name='faculty_practice_round_attempts')
    op.drop_table('faculty_practice_round_attempts')
    op.drop_index(op.f('ix_faculty_practice_assignments_student_id'), table_name='faculty_practice_assignments')
    op.drop_index(op.f('ix_faculty_practice_assignments_assessment_id'), table_name='faculty_practice_assignments')
    op.drop_table('faculty_practice_assignments')
    op.drop_index(op.f('ix_faculty_practice_assessment_rounds_assessment_id'), table_name='faculty_practice_assessment_rounds')
    op.drop_table('faculty_practice_assessment_rounds')
    op.drop_index(op.f('ix_faculty_practice_assessments_faculty_id'), table_name='faculty_practice_assessments')
    op.drop_table('faculty_practice_assessments')
