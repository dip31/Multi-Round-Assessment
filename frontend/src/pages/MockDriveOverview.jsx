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
    const [startingId] = useState(null);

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
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="mx-auto max-w-7xl px-6 py-8">
                    
                    {/* Light Gradient Hero Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-indigo-50/50 to-violet-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Available Mock Drives</h1>
                                    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200">
                                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                                        Company-Specific Assessments
                                    </div>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                Published company-specific assessments you are eligible to attempt. Each mock drive simulates a real placement process.
                            </p>
                        </div>
                    </div>

                {error && (
                    <div className="mb-6 rounded-3xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-rose-50 p-8 shadow-xl">
                        <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center flex-shrink-0 shadow-lg">
                                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                                </svg>
                            </div>
                            <div className="flex-1">
                                <p className="font-black text-lg text-slate-900 mb-1">Error Loading Mock Drives</p>
                                <p className="text-sm text-slate-700">{error}</p>
                            </div>
                        </div>
                    </div>
                )}

                {loading && (
                    <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                        <div className="relative w-16 h-16 mx-auto mb-5">
                            <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <p className="text-slate-600 font-semibold">Loading available mock drives...</p>
                    </div>
                )}

                {!loading && !drives.length && !error && (
                    <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300 flex items-center justify-center mx-auto mb-5">
                            <svg className="w-9 h-9 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                            </svg>
                        </div>
                        <h3 className="text-xl font-black text-slate-900 mb-2">No Mock Drives Available</h3>
                        <p className="text-slate-600 text-sm max-w-md mx-auto">
                            No published mock drives are currently available for your profile. Check back later or contact your placement coordinator.
                        </p>
                    </div>
                )}

                {!loading && drives.length > 0 && (
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                        {drives.map((drive) => {
                            const rounds = formatRounds(drive);
                            return (
                                <article
                                    key={drive.id}
                                    className="bg-white border-2 border-slate-200 hover:border-indigo-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1"
                                >
                                    <div className="mb-5 flex items-start justify-between gap-3">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-2 mb-3">
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                                                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                                                    </svg>
                                                </div>
                                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                                    Eligible
                                                </span>
                                            </div>
                                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">
                                                Mock Drive
                                            </p>
                                            <h2 className="text-xl font-black text-slate-900 mb-2">
                                                {drive.company_name}
                                            </h2>
                                        </div>
                                    </div>
                                    <p className="mb-3 text-sm font-bold text-slate-700">
                                        {drive.target_role}
                                    </p>
                                    {drive.description && (
                                        <p className="mb-4 text-sm text-slate-600 leading-relaxed">{drive.description}</p>
                                    )}
                                    <div className="mb-6 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 p-4 text-xs text-slate-700 border-2 border-slate-200/70">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="font-semibold text-slate-500">Min. CGPA:</span>
                                            <strong className="text-slate-900 font-black">{drive.minimum_cgpa}</strong>
                                        </div>
                                        <div className="flex items-start gap-2">
                                            <span className="font-semibold text-slate-500 flex-shrink-0">Rounds:</span>
                                            <strong className="text-slate-900 font-bold leading-relaxed">
                                                {rounds.length ? rounds.map(formatRoundName).join(', ') : 'Configured assessment'}
                                            </strong>
                                        </div>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => startDrive(drive)}
                                        disabled={startingId === drive.id}
                                        className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 transition-all disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {startingId === drive.id ? 'Starting…' : 'Start Mock Drive →'}
                                    </button>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
            </div>
        </StudentModeLayout>
    );
}
