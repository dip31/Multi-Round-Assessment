import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';
import { Toast } from './Toast';

export default function StudentPracticeAssignments() {
    const navigate = useNavigate();
    const [assignments, setAssignments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [toast, setToast] = useState(null);
    const [activeSession, setActiveSession] = useState(null);
    const [showAbandonModal, setShowAbandonModal] = useState(false);

    useEffect(() => {
        loadAssignments();
        checkActiveSession();
    }, []);

    const checkActiveSession = async () => {
        try {
            const response = await api.get('/practice/status');
            if (response.data?.active_round) {
                setActiveSession(response.data);
            }
        } catch (err) {
            // No active session or error - ignore
            console.debug('No active session:', err);
        }
    };

    const handleAbandonSession = async () => {
        try {
            console.log('Attempting to abandon session...');
            console.log('Active session:', activeSession);
            
            // Try abandon-active endpoint first
            try {
                const { abandonActivePracticeRound } = await import('../services/sessionService');
                await abandonActivePracticeRound();
                console.log('Successfully abandoned via abandon-active');
            } catch (abandonError) {
                console.log('abandon-active failed, trying fallback...', abandonError);
                
                // Fallback: If 404, try using abandon-round with explicit round_id
                if (abandonError.response?.status === 404 && activeSession?.active_round) {
                    const { abandonPracticeRound } = await import('../services/sessionService');
                    await abandonPracticeRound(
                        activeSession.active_round.id,
                        activeSession.active_round.round_type
                    );
                    console.log('Successfully abandoned via abandon-round fallback');
                } else {
                    throw abandonError;
                }
            }
            
            setActiveSession(null);
            setShowAbandonModal(false);
            setToast({ type: 'success', message: 'Previous practice session abandoned. You can now start your assignment.' });
            await loadAssignments();
        } catch (err) {
            console.error('All abandon attempts failed:', err);
            console.error('Error response:', err.response);
            
            setToast({ 
                type: 'error', 
                message: err.response?.data?.detail || 'Failed to abandon session. Please complete your active practice session first.' 
            });
        }
    };

    const loadAssignments = async () => {
        try {
            setLoading(true);
            const response = await api.get('/student/practice-assignments');
            setAssignments(Array.isArray(response.data) ? response.data : []);
            setError(null);
        } catch (err) {
            console.error('Failed to load practice assignments:', err);
            if (err.response?.status === 403) {
                setError('You need student access to view assignments.');
            } else {
                setError('Unable to load practice assignments. Please try again later.');
            }
        } finally {
            setLoading(false);
        }
    };

    const handleStartAssignment = async (assignmentId, roundId, roundType, practiceType) => {
        try {
            setToast({ type: 'info', message: 'Starting assigned round...' });
            
            // Start the practice round with assignment context
            const { startPractice } = await import('../services/sessionService');
            const result = await startPractice(roundType, practiceType, assignmentId, roundId);
            
            console.log('Practice started:', result);

            // Store assignment context
            const assignmentContext = {
                assignment_id: assignmentId,
                assessment_round_id: roundId,
                is_assigned: true
            };
            localStorage.setItem('assignment_context', JSON.stringify(assignmentContext));

            // Navigate based on round type with proper state
            if (roundType === 'aptitude') {
                // For aptitude rounds (MCQ, Technical, Combined)
                const practiceConfig = {
                    practice_type: practiceType,
                    subject: null, // Can be extended later if needed
                    assignment_id: assignmentId,
                    assessment_round_id: roundId
                };
                
                localStorage.setItem('edi5_practice_config', JSON.stringify(practiceConfig));
                
                navigate('/aptitude', { 
                    state: { 
                        practice_config: practiceConfig,
                        assignment_id: assignmentId, 
                        assessment_round_id: roundId,
                        is_assigned: true
                    },
                    replace: false
                });
            } else if (roundType === 'coding') {
                navigate('/coding', { 
                    state: { 
                        assignment_id: assignmentId, 
                        assessment_round_id: roundId,
                        is_assigned: true
                    },
                    replace: false
                });
            } else if (roundType === 'interview') {
                const interviewType = practiceType || 'technical';
                navigate('/resume-upload', { 
                    state: { 
                        assignment_id: assignmentId, 
                        assessment_round_id: roundId,
                        interview_type: interviewType,
                        is_assigned: true
                    },
                    replace: false
                });
            }
            
            setToast({ type: 'success', message: 'Round started successfully!' });
        } catch (err) {
            console.error('Failed to start assignment:', err);
            
            // Extract the actual error message from backend
            const errorDetail = err.response?.data?.detail || err.message || 'Failed to start assigned round';
            
            // Check if it's a 409 conflict (active session exists)
            if (err.response?.status === 409) {
                // Reload active session info
                await checkActiveSession();
                
                // Show error with the active session banner now visible
                setToast({ 
                    type: 'error', 
                    message: `${errorDetail}. Please see the warning above.` 
                });
            } else {
                setToast({ 
                    type: 'error', 
                    message: errorDetail
                });
            }
        }
    };

    const getStatusBadge = (status) => {
        const badges = {
            not_started: { label: 'Not Started', color: 'slate', icon: '⏸️' },
            in_progress: { label: 'In Progress', color: 'sky', icon: '▶️' },
            attempt_completed: { label: 'Completed', color: 'emerald', icon: '✓' },
            evaluation_pending: { label: 'Under Review', color: 'amber', icon: '⏳' },
            evaluated: { label: 'Evaluated', color: 'emerald', icon: '✓' },
            failed: { label: 'Failed', color: 'rose', icon: '✗' },
        };

        const badge = badges[status] || badges.not_started;
        const colorClasses = {
            slate: 'bg-slate-100 text-slate-700 border-slate-200',
            sky: 'bg-sky-50 text-sky-700 border-sky-200',
            emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
            amber: 'bg-amber-50 text-amber-700 border-amber-200',
            rose: 'bg-rose-50 text-rose-700 border-rose-200',
        };

        return (
            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${colorClasses[badge.color]}`}>
                <span>{badge.icon}</span>
                {badge.label}
            </span>
        );
    };

    const getAvailabilityStatus = (assignment) => {
        if (!assignment.available) {
            const now = new Date();
            if (assignment.availability_start && new Date(assignment.availability_start) > now) {
                return { 
                    available: false, 
                    message: `Available from ${new Date(assignment.availability_start).toLocaleDateString()}` 
                };
            }
            if (assignment.availability_end && new Date(assignment.availability_end) < now) {
                return { 
                    available: false, 
                    message: 'No longer available' 
                };
            }
            if (assignment.assessment_status === 'cancelled') {
                return { 
                    available: false, 
                    message: 'Assessment cancelled' 
                };
            }
            return { available: false, message: 'Not available' };
        }
        return { available: true, message: null };
    };

    if (loading) {
        return (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center justify-center py-8">
                    <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="ml-3 text-sm text-slate-600">Loading assignments...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white border border-rose-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-center gap-3 text-rose-700">
                    <span className="text-2xl">⚠️</span>
                    <div>
                        <h3 className="text-sm font-bold">Unable to Load Assignments</h3>
                        <p className="text-xs text-rose-600 mt-1">{error}</p>
                    </div>
                </div>
                <button
                    onClick={loadAssignments}
                    className="mt-4 px-4 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-semibold transition-all"
                >
                    Try Again
                </button>
            </div>
        );
    }

    if (assignments.length === 0) {
        return (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="text-center py-8">
                    <div className="w-16 h-16 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center mx-auto mb-4 text-3xl">
                        📋
                    </div>
                    <h3 className="text-lg font-bold text-slate-900 mb-2">No Assignments Yet</h3>
                    <p className="text-sm text-slate-600">
                        Your faculty will assign practice assessments that will appear here.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {toast && <Toast {...toast} onClose={() => setToast(null)} />}
            
            {/* Active Session Warning */}
            {activeSession && activeSession.active_round && (
                <div className="bg-amber-50 border-2 border-amber-300 rounded-2xl p-5 shadow-sm">
                    <div className="flex items-start gap-4">
                        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center shrink-0">
                            <span className="text-xl">⚠️</span>
                        </div>
                        <div className="flex-1">
                            <h3 className="text-sm font-bold text-amber-900 mb-1">Active Practice Session Detected</h3>
                            <p className="text-xs text-amber-800 mb-3">
                                You have an active <strong className="capitalize">{activeSession.active_round.round_type}</strong> practice session. 
                                Please complete or abandon it before starting an assigned assessment.
                            </p>
                            <div className="flex gap-2">
                                <button
                                    onClick={() => {
                                        // Navigate to the active round
                                        const roundType = activeSession.active_round.round_type;
                                        if (roundType === 'aptitude') navigate('/aptitude');
                                        else if (roundType === 'coding') navigate('/coding');
                                        else if (roundType === 'interview') navigate('/interview');
                                    }}
                                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold transition-all"
                                >
                                    Continue Active Session
                                </button>
                                <button
                                    onClick={() => setShowAbandonModal(true)}
                                    className="px-4 py-2 bg-white hover:bg-amber-50 text-amber-700 border border-amber-300 rounded-lg text-xs font-semibold transition-all"
                                >
                                    Abandon Session
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Abandon Confirmation Modal */}
            {showAbandonModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl">
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Abandon Practice Session?</h3>
                        <p className="text-sm text-slate-600 mb-6">
                            This will end your current practice session without saving progress. This action cannot be undone.
                        </p>
                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowAbandonModal(false)}
                                className="flex-1 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold transition-all"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAbandonSession}
                                className="flex-1 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-sm font-semibold transition-all"
                            >
                                Abandon Session
                            </button>
                        </div>
                    </div>
                </div>
            )}
            
            {assignments.map((assignment) => {
                const availabilityStatus = getAvailabilityStatus(assignment);
                const nextRound = assignment.next_round;
                const hasNextRound = availabilityStatus.available && nextRound;

                return (
                    <div
                        key={assignment.assignment_id}
                        className="bg-white border border-slate-200 hover:border-indigo-300 rounded-2xl p-6 shadow-sm transition-all"
                    >
                        {/* Assignment Header */}
                        <div className="flex items-start justify-between gap-4 mb-4">
                            <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                    <h3 className="text-lg font-bold text-slate-900">{assignment.title}</h3>
                                    {getStatusBadge(assignment.status)}
                                </div>
                                {assignment.description && (
                                    <p className="text-sm text-slate-600 mb-2">{assignment.description}</p>
                                )}
                                {assignment.instructions && (
                                    <div className="text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded-lg p-3 mt-2">
                                        <strong className="text-slate-700">Instructions:</strong> {assignment.instructions}
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Progress Summary */}
                        <div className="flex items-center gap-4 mb-4 text-xs">
                            <div className="flex items-center gap-2 text-slate-600">
                                <span className="font-semibold text-slate-900">{assignment.completed_rounds}</span>
                                <span>/</span>
                                <span>{assignment.round_count}</span>
                                <span>rounds completed</span>
                            </div>
                            {assignment.availability_end && (
                                <div className="flex items-center gap-2 text-slate-600">
                                    <span>⏰</span>
                                    <span>Due: {new Date(assignment.availability_end).toLocaleDateString()}</span>
                                </div>
                            )}
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-2 bg-slate-100 rounded-full mb-4 overflow-hidden">
                            <div
                                className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                                style={{
                                    width: `${assignment.round_count > 0 ? (assignment.completed_rounds / assignment.round_count) * 100 : 0}%`
                                }}
                            ></div>
                        </div>

                        {/* Availability Warning */}
                        {!availabilityStatus.available && (
                            <div className="mb-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                                ⚠️ {availabilityStatus.message}
                            </div>
                        )}

                        {/* Rounds List */}
                        <div className="space-y-2 mb-4">
                            {Array.isArray(assignment.rounds) && assignment.rounds.map((round, index) => {
                                const isNextRound = hasNextRound && nextRound && round.id === nextRound.id;
                                const isLocked = round.status === 'not_started' && !isNextRound && availabilityStatus.available;
                                const isCompleted = ['evaluated', 'evaluation_pending', 'attempt_completed'].includes(round.status);
                                const isInProgress = round.status === 'in_progress';
                                
                                return (
                                    <div
                                        key={round.id}
                                        className={`relative flex items-center justify-between p-4 rounded-xl transition-all ${
                                            isNextRound 
                                                ? 'bg-indigo-50 border-2 border-indigo-300 shadow-sm' 
                                                : isLocked
                                                ? 'bg-slate-50 border border-slate-200 opacity-60'
                                                : 'bg-slate-50 border border-slate-200'
                                        }`}
                                    >
                                        {/* Round Number Badge */}
                                        <div className={`absolute -left-2 -top-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow-sm ${
                                            isCompleted
                                                ? 'bg-emerald-500 text-white'
                                                : isInProgress
                                                ? 'bg-sky-500 text-white'
                                                : isNextRound
                                                ? 'bg-indigo-600 text-white'
                                                : 'bg-slate-300 text-slate-600'
                                        }`}>
                                            {round.sequence || index + 1}
                                        </div>

                                        <div className="flex items-center gap-3 flex-1">
                                            <span className="text-2xl">
                                                {round.round_type === 'aptitude' && '📝'}
                                                {round.round_type === 'coding' && '💻'}
                                                {round.round_type === 'interview' && '🎤'}
                                            </span>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="text-sm font-bold text-slate-900 capitalize">
                                                        {round.practice_type || round.round_type} Round
                                                    </div>
                                                    {isNextRound && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-600 text-white">
                                                            ▶ Next
                                                        </span>
                                                    )}
                                                    {isLocked && (
                                                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-bold bg-slate-300 text-slate-700">
                                                            🔒 Locked
                                                        </span>
                                                    )}
                                                </div>
                                                {round.score !== null && round.score !== undefined && (
                                                    <div className="text-xs text-slate-600">
                                                        Score: <span className="font-bold text-indigo-600">{Math.round(round.score * 100) / 100}</span>
                                                    </div>
                                                )}
                                                {isLocked && (
                                                    <div className="text-xs text-slate-500 mt-1">
                                                        Complete previous rounds first
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                        <div>
                                            {getStatusBadge(round.status)}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Next Round Action */}
                        {hasNextRound && (
                            <div className="space-y-2">
                                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg">
                                    <div className="flex items-center gap-2 text-xs font-semibold text-indigo-900 mb-1">
                                        <span>🎯</span>
                                        <span>Ready to Start Next Round</span>
                                    </div>
                                    <div className="text-xs text-indigo-700">
                                        Round {nextRound.sequence || '?'} of {assignment.round_count}: <span className="font-bold capitalize">{nextRound.practice_type || nextRound.round_type}</span>
                                        {nextRound.round_type === 'aptitude' && ' - Multiple choice questions'}
                                        {nextRound.round_type === 'coding' && ' - Programming challenges'}
                                        {nextRound.round_type === 'interview' && ' - AI interview simulation'}
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleStartAssignment(
                                        assignment.assignment_id, 
                                        nextRound.id, 
                                        nextRound.round_type,
                                        nextRound.practice_type || nextRound.round_type
                                    )}
                                    className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2"
                                >
                                    {nextRound.round_type === 'aptitude' && <span>📝</span>}
                                    {nextRound.round_type === 'coding' && <span>💻</span>}
                                    {nextRound.round_type === 'interview' && <span>🎤</span>}
                                    <span>Start {nextRound.practice_type || nextRound.round_type} Round</span>
                                    <span>→</span>
                                </button>
                            </div>
                        )}

                        {!hasNextRound && assignment.status === 'in_progress' && (
                            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-center text-sm font-semibold text-amber-700">
                                ⏳ Complete the current round to continue
                            </div>
                        )}

                        {assignment.status === 'completed' && (
                            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center text-sm font-semibold text-emerald-700">
                                ✓ All rounds completed!
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
