import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';

const getRoundRoute = (roundKey) => {
    const routes = {
        aptitude: '/aptitude',
        coding: '/coding',
        technical_interview: '/interview/retell',
        hr_interview: '/interview/retell',
    };
    return routes[roundKey] || '/dashboard';
};

/**
 * MockDriveOrchestrator - Master component managing the entire mock drive lifecycle
 * 
 * States:
 * - loading: Fetching current state
 * - briefing: Show briefing (handled by separate component)
 * - round_active: Student is in a round (redirect to round component)
 * - inter_round: Between rounds (handled by separate component)
 * - completed: All rounds done (redirect to completion)
 */
export default function MockDriveOrchestrator() {
    const { driveId } = useParams();
    const navigate = useNavigate();
    const [, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const checkStatus = async () => {
            try {
                const response = await api.get(`/mock-drives/${driveId}/status`);
                if (cancelled) return;

                const status = response.data;

                // Handle different states
                if (status.status === 'not_started' || status.status === 'briefing') {
                    // No session yet - go to briefing
                    navigate(`/mock-drive/${driveId}/briefing`, { replace: true });
                } else if (status.status === 'completed') {
                    // All done - go to completion
                    navigate(`/mock-drive/${driveId}/completion`, { replace: true });
                } else if (status.status === 'in_progress') {
                    // Active session - determine if we're in a round or between rounds
                    if (status.active_round) {
                        // There's an ACTIVE round - go directly to it
                        const roundRoute = getRoundRoute(status.active_round);
                        console.log('[MOCK_DRIVE_ORCHESTRATOR] Active round found, navigating to:', roundRoute);
                        navigate(roundRoute, { replace: true });
                    } else if (status.current_round) {
                        // There's a next round but it's not active yet - start it
                        console.log('[MOCK_DRIVE_ORCHESTRATOR] Next round pending, starting:', status.current_round);
                        try {
                            const startResponse = await api.post(`/mock-drives/${driveId}/start-round`, {
                                round_key: status.current_round,
                                confirmed: true,
                            });
                            // Store pool_id for interview rounds
                            if (startResponse.data.pool_id) {
                                localStorage.setItem('mock_drive_pool_id', startResponse.data.pool_id);
                                console.log('[MOCK_DRIVE_ORCHESTRATOR] Stored pool_id:', startResponse.data.pool_id);
                            }
                            // After starting, redirect to orchestrator to pick up the active round
                            navigate(`/mock-drive/${driveId}/orchestrator`, { replace: true });
                        } catch (e) {
                            console.error('Failed to start next round:', e);
                            // Fallback to inter-round
                            navigate(`/mock-drive/${driveId}/inter-round`, { replace: true });
                        }
                    } else {
                        // No current round but session in progress - check for inter-round
                        if (status.completed_rounds && status.completed_rounds.length > 0) {
                            navigate(`/mock-drive/${driveId}/inter-round`, { replace: true });
                        } else {
                            // Edge case - go to briefing
                            navigate(`/mock-drive/${driveId}/briefing`, { replace: true });
                        }
                    }
                } else {
                    setError('Unknown drive status. Please contact support.');
                }
            } catch (err) {
                if (cancelled) return;
                console.error('Failed to check mock drive status:', err);
                setError(
                    err.response?.data?.detail ||
                    'Unable to determine assessment status. Please try again.'
                );
                setLoading(false);
            }
        };

        checkStatus();

        return () => {
            cancelled = true;
        };
    }, [driveId, navigate]);

    if (error) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
                <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-lg">
                    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-100">
                        <svg className="h-6 w-6 text-rose-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h2 className="mb-2 text-xl font-bold text-slate-900">Error</h2>
                    <p className="mb-4 text-sm text-slate-600">{error}</p>
                    <button
                        type="button"
                        onClick={() => navigate('/mock-drive')}
                        className="w-full rounded-lg bg-slate-600 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                    >
                        Return to Dashboard
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
            <div className="text-center">
                <div className="mb-4 inline-block h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-indigo-600"></div>
                <p className="text-sm text-slate-600">Loading assessment...</p>
            </div>
        </div>
    );
}
