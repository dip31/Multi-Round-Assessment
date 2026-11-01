import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

export default function MockDriveCompletion() {
    const { driveId } = useParams();
    const navigate = useNavigate();
    const [driveInfo, setDriveInfo] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;

        // Get the drive status to confirm completion
        api.get(`/mock-drives/${driveId}/status`)
            .then((response) => {
                if (!cancelled) {
                    setDriveInfo(response.data);
                    
                    // If not actually completed, redirect back to orchestrator
                    if (response.data.status !== 'completed') {
                        navigate(`/mock-drive/${driveId}/orchestrator`, { replace: true });
                    }
                }
            })
            .catch((err) => {
                if (!cancelled) {
                    console.error('Failed to load drive info:', err);
                    // On error, still show completion screen with minimal info
                    setDriveInfo({
                        mock_drive_id: parseInt(driveId),
                        company_name: 'Mock Drive',
                        status: 'completed',
                    });
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [driveId, navigate]);

    const handleReturnToDashboard = () => {
        navigate('/mock-drive');
    };

    const handleViewResults = () => {
        // Navigate to results page if available
        navigate(`/mock-drive/${driveId}/result`);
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

    return (
        <StudentModeLayout>
            <div className="mx-auto max-w-4xl px-6 py-8">
                <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
                    {/* Success Icon */}
                    <div className="mb-6 flex justify-center">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
                            <svg className="h-10 w-10 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                    </div>

                    {/* Completion Message */}
                    <div className="mb-8 text-center">
                        <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-900">
                            Assessment Completed!
                        </h1>
                        {driveInfo && (
                            <>
                                <p className="mb-1 text-lg font-medium text-slate-700">
                                    {driveInfo.company_name}
                                </p>
                                {driveInfo.target_role && (
                                    <p className="text-sm text-slate-600">
                                        {driveInfo.target_role}
                                    </p>
                                )}
                            </>
                        )}
                    </div>

                    {/* Success Message */}
                    <div className="mb-8 rounded-xl border border-emerald-200 bg-emerald-50 p-6">
                        <p className="text-center text-sm text-emerald-800">
                            You have successfully completed all assessment rounds. Your responses have been submitted and will be evaluated by the placement team.
                        </p>
                    </div>

                    {/* Next Steps */}
                    <div className="mb-8 rounded-xl bg-slate-50 p-6">
                        <h2 className="mb-3 text-lg font-bold text-slate-900">
                            What Happens Next?
                        </h2>
                        <ul className="space-y-2 text-sm text-slate-700">
                            <li className="flex gap-2">
                                <span className="font-bold text-indigo-600">1.</span>
                                <span>Your assessment will be evaluated by the placement team.</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="font-bold text-indigo-600">2.</span>
                                <span>Results will be published on your dashboard once evaluation is complete.</span>
                            </li>
                            <li className="flex gap-2">
                                <span className="font-bold text-indigo-600">3.</span>
                                <span>You will be notified about the next steps in the recruitment process.</span>
                            </li>
                        </ul>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <button
                            type="button"
                            onClick={handleReturnToDashboard}
                            className="flex-1 rounded-xl bg-indigo-600 px-6 py-3 text-base font-bold text-white transition hover:bg-indigo-700"
                        >
                            Return to Dashboard
                        </button>
                        {driveInfo && driveInfo.completed_rounds && driveInfo.completed_rounds.length > 0 && (
                            <button
                                type="button"
                                onClick={handleViewResults}
                                className="flex-1 rounded-xl border border-slate-300 bg-white px-6 py-3 text-base font-medium text-slate-700 transition hover:bg-slate-50"
                            >
                                View Detailed Results
                            </button>
                        )}
                    </div>
                </div>

                {/* Additional Info */}
                <div className="mt-6 text-center text-xs text-slate-500">
                    <p>If you have any questions or concerns, please contact your placement office.</p>
                </div>
            </div>
        </StudentModeLayout>
    );
}
