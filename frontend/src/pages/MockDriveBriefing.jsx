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

export default function MockDriveBriefing() {
    const { driveId } = useParams();
    const navigate = useNavigate();
    const [briefing, setBriefing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [confirmed, setConfirmed] = useState(false);
    const [starting, setStarting] = useState(false);

    useEffect(() => {
        let cancelled = false;
        
        api.get(`/mock-drives/${driveId}/briefing`)
            .then((response) => {
                if (!cancelled) {
                    setBriefing(response.data);
                    
                    // If already in progress, redirect to current round
                    if (response.data.status === 'in_progress' && response.data.session_id) {
                        navigate(`/mock-drive/${driveId}/orchestrator`);
                    }
                    // If completed, redirect to dashboard
                    if (response.data.status === 'completed') {
                        navigate('/mock-drive');
                    }
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    console.error('Failed to load briefing:', err);
                    setError(
                        err.response?.data?.detail ||
                        'Unable to load assessment briefing.'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [driveId, navigate]);

    const handleStartAssessment = async () => {
        if (!confirmed) {
            setError('Please confirm that you have read and understood the instructions.');
            return;
        }

        setStarting(true);
        setError('');

        try {
            // Start the first round
            const firstRound = briefing.rounds[0];
            await api.post(`/mock-drives/${driveId}/start-round`, {
                round_key: firstRound.round_key,
                confirmed: true,
            });

            // Navigate to orchestrator which will handle round routing
            navigate(`/mock-drive/${driveId}/orchestrator`);
        } catch (err) {
            console.error('Failed to start assessment:', err);
            setError(
                err.response?.data?.detail ||
                'Unable to start the assessment. Please try again.'
            );
            setStarting(false);
        }
    };

    const handleReturnToDashboard = () => {
        navigate('/mock-drive');
    };

    if (loading) {
        return (
            <StudentModeLayout>
                <div className="mx-auto max-w-5xl px-6 py-8">
                    <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                        <div className="relative w-16 h-16 mx-auto mb-5">
                            <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <p className="text-slate-600 font-semibold">Loading assessment briefing...</p>
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    if (error && !briefing) {
        return (
            <StudentModeLayout>
                <div className="mx-auto max-w-5xl px-6 py-8">
                    <div className="rounded-3xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-rose-50 p-8 shadow-xl">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-lg">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="flex-1">
                                <p className="font-black text-lg text-slate-900 mb-1">Error Loading Briefing</p>
                                <p className="text-sm text-slate-700">{error}</p>
                            </div>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={handleReturnToDashboard}
                        className="mt-6 rounded-xl bg-gradient-to-r from-slate-600 to-slate-700 px-6 py-3 text-sm font-bold text-white hover:from-slate-700 hover:to-slate-800 shadow-lg transition-all"
                    >
                        Return to Mock Drives
                    </button>
                </div>
            </StudentModeLayout>
        );
    }

    if (!briefing) {
        return null;
    }

    return (
        <StudentModeLayout>
            <div className="mx-auto max-w-5xl px-6 py-8">
                {/* Header */}
                <div className="mb-8">
                    <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-indigo-600">
                        <span>Mock Drive Assessment</span>
                        <span>•</span>
                        <span>Briefing</span>
                    </div>
                    <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-900">
                        {briefing.company_name}
                    </h1>
                    <p className="text-lg font-medium text-slate-700">
                        {briefing.target_role}
                    </p>
                    {briefing.description && (
                        <p className="mt-3 text-sm text-slate-600">
                            {briefing.description}
                        </p>
                    )}
                </div>

                {/* Error Message */}
                {error && (
                    <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                {/* Assessment Overview */}
                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-xl font-bold text-slate-900">
                        Assessment Overview
                    </h2>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Total Rounds
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {briefing.total_rounds}
                            </p>
                        </div>
                        {briefing.total_duration_minutes && (
                            <div className="rounded-xl bg-slate-50 p-4">
                                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                    Total Duration
                                </p>
                                <p className="mt-1 text-2xl font-bold text-slate-900">
                                    {formatDuration(briefing.total_duration_minutes)}
                                </p>
                            </div>
                        )}
                        <div className="rounded-xl bg-slate-50 p-4">
                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                Minimum CGPA
                            </p>
                            <p className="mt-1 text-2xl font-bold text-slate-900">
                                {briefing.minimum_cgpa}
                            </p>
                        </div>
                    </div>
                </div>

                {/* Round Breakdown */}
                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <h2 className="mb-4 text-xl font-bold text-slate-900">
                        Assessment Rounds
                    </h2>
                    <p className="mb-6 text-sm text-slate-600">
                        You will complete {briefing.total_rounds} round{briefing.total_rounds > 1 ? 's' : ''} in the following order:
                    </p>
                    <div className="space-y-4">
                        {briefing.rounds.map((round) => (
                            <div
                                key={round.round_key}
                                className="rounded-xl border border-slate-200 bg-slate-50 p-5"
                            >
                                <div className="mb-3 flex items-start justify-between">
                                    <div>
                                        <span className="inline-block rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold text-white">
                                            Round {round.round_number}
                                        </span>
                                        <h3 className="mt-2 text-lg font-bold text-slate-900">
                                            {round.round_name}
                                        </h3>
                                    </div>
                                    {round.duration_minutes && (
                                        <div className="text-right">
                                            <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                Duration
                                            </p>
                                            <p className="text-sm font-bold text-slate-900">
                                                {formatDuration(round.duration_minutes)}
                                            </p>
                                        </div>
                                    )}
                                </div>
                                {round.question_count && (
                                    <p className="mb-2 text-sm text-slate-700">
                                        <span className="font-semibold">Questions:</span> {round.question_count}
                                    </p>
                                )}
                                {round.instructions && (
                                    <p className="text-sm text-slate-600">
                                        {round.instructions}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Important Rules */}
                <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
                    <h2 className="mb-4 text-xl font-bold text-amber-900">
                        Important Guidelines
                    </h2>
                    <ul className="space-y-2 text-sm text-amber-800">
                        <li className="flex gap-2">
                            <span className="font-bold">•</span>
                            <span>Complete all rounds in the specified order.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="font-bold">•</span>
                            <span>Once you submit a round, you cannot return to it.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="font-bold">•</span>
                            <span>Results will be available after all rounds are completed.</span>
                        </li>
                        <li className="flex gap-2">
                            <span className="font-bold">•</span>
                            <span>Do not refresh or close your browser during the assessment.</span>
                        </li>
                        {briefing.proctoring_enabled && (
                            <li className="flex gap-2">
                                <span className="font-bold">•</span>
                                <span>Camera and microphone monitoring may be enabled.</span>
                            </li>
                        )}
                    </ul>
                </div>

                {/* Confirmation */}
                <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                    <label className="flex cursor-pointer items-start gap-3">
                        <input
                            type="checkbox"
                            checked={confirmed}
                            onChange={(e) => setConfirmed(e.target.checked)}
                            className="mt-1 h-5 w-5 rounded border-slate-300 text-indigo-600 focus:ring-2 focus:ring-indigo-500"
                        />
                        <span className="text-sm text-slate-700">
                            I have read and understood the assessment instructions and guidelines. I am ready to begin the assessment.
                        </span>
                    </label>
                </div>

                {/* Actions */}
                <div className="flex gap-4">
                    <button
                        type="button"
                        onClick={handleStartAssessment}
                        disabled={!confirmed || starting}
                        className="flex-1 rounded-xl bg-indigo-600 px-6 py-3 text-base font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {starting ? 'Starting Assessment...' : 'Start Assessment'}
                    </button>
                    <button
                        type="button"
                        onClick={handleReturnToDashboard}
                        disabled={starting}
                        className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        Return to Dashboard
                    </button>
                </div>
            </div>
        </StudentModeLayout>
    );
}
