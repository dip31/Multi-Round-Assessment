import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

function formatDuration(minutes) {
    if (!minutes) return 'As configured';
    if (minutes < 60) return `${minutes} minutes`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return mins > 0 ? `${hours}h ${mins}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
}

export default function MockDriveInterRound() {
    const { driveId } = useParams();
    const navigate = useNavigate();
    const [transition, setTransition] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [starting, setStarting] = useState(false);

    useEffect(() => {
        let cancelled = false;

        api.get(`/mock-drives/${driveId}/inter-round`)
            .then((response) => {
                if (!cancelled) {
                    setTransition(response.data);
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    console.error('Failed to load inter-round info:', err);
                    
                    // If no inter-round state (e.g., all rounds complete), redirect to orchestrator
                    if (err.response?.status === 400) {
                        navigate(`/mock-drive/${driveId}/orchestrator`, { replace: true });
                    } else {
                        setError(
                            err.response?.data?.detail ||
                            'Unable to load round transition information.'
                        );
                    }
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [driveId, navigate]);

    const handleStartNextRound = async () => {
        setStarting(true);
        setError('');

        try {
            await api.post(`/mock-drives/${driveId}/start-round`, {
                round_key: transition.next_round,
                confirmed: true,
            });

            // Navigate to orchestrator which will route to the actual round
            navigate(`/mock-drive/${driveId}/orchestrator`);
        } catch (err) {
            console.error('Failed to start next round:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to start the next round. Please try again.'
            );
            setStarting(false);
        }
    };

    if (loading) {
        return (
            <StudentModeLayout>
                <div className="mx-auto max-w-4xl px-6 py-8">
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
                        Loading...
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    if (error && !transition) {
        return (
            <StudentModeLayout>
                <div className="mx-auto max-w-4xl px-6 py-8">
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
                        <p className="font-semibold">Error</p>
                        <p className="mt-1 text-sm">{error}</p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate('/mock-drive')}
                        className="mt-4 rounded-lg bg-slate-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                        Return to Dashboard
                    </button>
                </div>
            </StudentModeLayout>
        );
    }

    if (!transition) {
        return null;
    }

    return (
        <StudentModeLayout>
            <div className="mx-auto max-w-4xl px-6 py-8">
                {/* Header */}
                <div className="mb-8 text-center">
                    <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
                        <svg className="h-8 w-8 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                    </div>
                    <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-900">
                        Round {transition.previous_round_number} Completed
                    </h1>
                    <p className="text-sm text-slate-600">
                        {transition.company_name} - {transition.target_role}
                    </p>
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                {/* Progress Indicator */}
                <div className="mb-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <div className="mb-4 flex items-center justify-between text-sm font-semibold text-slate-700">
                        <span>Assessment Progress</span>
                        <span>{transition.completed_rounds} of {transition.total_rounds} rounds completed</span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                            style={{
                                width: `${(transition.completed_rounds / transition.total_rounds) * 100}%`
                            }}
                        ></div>
                    </div>
                </div>

                {/* Next Round Information */}
                <div className="mb-8 rounded-2xl border border-indigo-200 bg-indigo-50 p-6 shadow-sm">
                    <div className="mb-4 flex items-center gap-2">
                        <span className="inline-block rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
                            Next Up
                        </span>
                        <span className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                            Round {transition.next_round_number} of {transition.total_rounds}
                        </span>
                    </div>
                    
                    <h2 className="mb-4 text-2xl font-bold text-slate-900">
                        {transition.next_round_name}
                    </h2>

                    {transition.next_round_instructions && (
                        <p className="mb-6 text-sm text-slate-700">
                            {transition.next_round_instructions}
                        </p>
                    )}

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {transition.next_round_question_count && (
                            <div className="rounded-xl bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Questions
                                </p>
                                <p className="mt-1 text-xl font-bold text-slate-900">
                                    {transition.next_round_question_count}
                                </p>
                            </div>
                        )}
                        {transition.next_round_duration_minutes && (
                            <div className="rounded-xl bg-white p-4">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Duration
                                </p>
                                <p className="mt-1 text-xl font-bold text-slate-900">
                                    {formatDuration(transition.next_round_duration_minutes)}
                                </p>
                            </div>
                        )}
                    </div>
                </div>

                {/* Important Notice */}
                <div className="mb-8 rounded-xl border border-amber-200 bg-amber-50 p-4">
                    <div className="flex gap-3">
                        <div className="flex-shrink-0">
                            <svg className="h-5 w-5 text-amber-600" fill="currentColor" viewBox="0 0 20 20">
                                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                            </svg>
                        </div>
                        <div className="text-sm text-amber-800">
                            <p className="font-semibold">Important</p>
                            <p className="mt-1">
                                You cannot return to previous rounds once you proceed. Results will be available after all rounds are completed.
                            </p>
                        </div>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-center">
                    <button
                        type="button"
                        onClick={handleStartNextRound}
                        disabled={starting}
                        className="rounded-xl bg-indigo-600 px-8 py-3 text-base font-bold text-white shadow-lg transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {starting ? 'Starting Round...' : 'Start Next Round'}
                    </button>
                </div>
            </div>
        </StudentModeLayout>
    );
}
