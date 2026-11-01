import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

function formatRoundName(round) {
    return round.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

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
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
                        Loading assessment briefing...
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    if (error && !briefing) {
        return (
            <StudentModeLayout>
                <div className="mx-auto max-w-5xl px-6 py-8">
                    <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-700">
                        <p className="font-semibold">Error</p>
                        <p className="mt-1 text-sm">{error}</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleReturnToDashboard}
                        className="mt-4 rounded-lg bg-slate-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                        Return to Dashboard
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
                        {briefing.rounds.map((round, idx) => (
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
