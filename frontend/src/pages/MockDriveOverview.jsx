import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

function formatRounds(drive) {
    const rounds = drive.selected_rounds;
    if (Array.isArray(rounds)) return rounds.filter(Boolean);
    if (rounds && typeof rounds === 'object') {
        return Object.entries(rounds)
            .filter(([, enabled]) => enabled)
            .map(([round]) => round);
    }
    return [];
}

function formatRoundName(round) {
    return round.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
}

export default function MockDriveOverview() {
    const navigate = useNavigate();
    const [drives, setDrives] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [startingId, setStartingId] = useState(null);

    useEffect(() => {
        let cancelled = false;
        api.get('/mock-drives/available')
            .then((response) => {
                if (!cancelled) setDrives(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    console.error('Failed to load available mock drives:', requestError);
                    setError(
                        requestError.response?.data?.detail ||
                        'Unable to load published mock drives right now.'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoading(false);
            });
        return () => {
            cancelled = true;
        };
    }, []);

    const startDrive = async (drive) => {
        // Navigate to briefing instead of starting directly
        navigate(`/mock-drive/${drive.id}/briefing`);
    };

    return (
        <StudentModeLayout>
            <div className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-8">
                    <h1 className="mb-2 text-3xl font-black tracking-tight text-slate-900">
                        Available Mock Drives
                    </h1>
                    <p className="text-sm text-slate-600">
                        Published company-specific assessments you are eligible to attempt.
                    </p>
                </div>

                {error && (
                    <div className="mb-6 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
                        {error}
                    </div>
                )}

                {loading && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
                        Loading available mock drives…
                    </div>
                )}

                {!loading && !drives.length && !error && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-slate-600">
                        No published mock drives are currently available for your profile.
                    </div>
                )}

                {!loading && drives.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {drives.map((drive) => {
                            const rounds = formatRounds(drive);
                            return (
                                <article
                                    key={drive.id}
                                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                                >
                                    <div className="mb-4 flex items-start justify-between gap-3">
                                        <div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                                Published Mock Drive
                                            </p>
                                            <h2 className="mt-2 text-xl font-bold text-slate-900">
                                                {drive.company_name}
                                            </h2>
                                        </div>
                                        <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">
                                            Eligible
                                        </span>
                                    </div>
                                    <p className="mb-4 text-sm font-medium text-slate-700">
                                        {drive.target_role}
                                    </p>
                                    {drive.description && (
                                        <p className="mb-4 text-sm text-slate-600">{drive.description}</p>
                                    )}
                                    <div className="mb-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                        <div>Minimum CGPA: <strong>{drive.minimum_cgpa}</strong></div>
                                        <div className="mt-1">
                                            Rounds: <strong>{rounds.length ? rounds.map(formatRoundName).join(', ') : 'Configured assessment'}</strong>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => startDrive(drive)}
                                        disabled={startingId === drive.id}
                                        className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {startingId === drive.id ? 'Starting…' : 'Start Mock Drive'}
                                    </button>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
        </StudentModeLayout>
    );
}
