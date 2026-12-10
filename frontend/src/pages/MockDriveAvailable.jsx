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

export default function MockDriveAvailable() {
    const navigate = useNavigate();
    const [drives, setDrives] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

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
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/30">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Available Mock Drives</h1>
                                    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-700 border border-emerald-200">
                                        <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse"></span>
                                        {drives.length} Open Drives
                                    </div>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                Browse and register for company-specific mock drives. Each drive simulates a real placement process with multiple rounds.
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
                        <div className="flex items-center justify-center py-20">
                            <div className="text-center">
                                <div className="relative w-20 h-20 mx-auto mb-6">
                                    <div className="absolute inset-0 border-4 border-emerald-200 rounded-full"></div>
                                    <div className="absolute inset-0 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Available Drives</h3>
                                <p className="text-slate-500 text-sm">Fetching mock drive opportunities...</p>
                            </div>
                        </div>
                    )}

                    {!loading && !error && drives.length === 0 && (
                        <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                                <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                                </svg>
                            </div>
                            <p className="text-xl font-black text-slate-900 mb-2">No Mock Drives Available</p>
                            <p className="text-slate-500 text-sm max-w-md mx-auto">
                                There are currently no published mock drives. Check back later or contact your TPO.
                            </p>
                        </div>
                    )}

                    {!loading && !error && drives.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {drives.map((drive) => {
                                const rounds = formatRounds(drive);
                                return (
                                    <div
                                        key={drive.id}
                                        className="group relative overflow-hidden rounded-3xl border-2 border-slate-200 bg-white p-8 shadow-xl hover:shadow-2xl hover:border-indigo-300 transition-all duration-300"
                                    >
                                        {/* Company Banner */}
                                        <div className="absolute top-0 right-0 w-32 h-32 opacity-5">
                                            <div className="w-full h-full bg-gradient-to-br from-indigo-500 to-violet-500 rounded-bl-[100px]"></div>
                                        </div>

                                        <div className="relative">
                                            {/* Company Name */}
                                            <div className="flex items-start justify-between mb-6">
                                                <div>
                                                    <h2 className="text-2xl font-black text-slate-900 mb-2">{drive.company_name}</h2>
                                                    <div className="flex flex-wrap gap-2">
                                                        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                                                            {rounds.length} Rounds
                                                        </span>
                                                        {drive.status === 'published' && (
                                                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                                                                Active
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Description */}
                                            {drive.description && (
                                                <p className="text-sm text-slate-600 mb-6 leading-relaxed line-clamp-2">
                                                    {drive.description}
                                                </p>
                                            )}

                                            {/* Rounds Preview */}
                                            <div className="mb-6">
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Assessment Rounds</p>
                                                <div className="flex flex-wrap gap-2">
                                                    {rounds.map((round, idx) => (
                                                        <div
                                                            key={idx}
                                                            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700"
                                                        >
                                                            <span className="w-5 h-5 rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center text-[10px] font-black">
                                                                {idx + 1}
                                                            </span>
                                                            {formatRoundName(round)}
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* CTA Button */}
                                            <button
                                                onClick={() => startDrive(drive)}
                                                className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white font-bold text-sm shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 transition-all duration-300 flex items-center justify-center gap-2"
                                            >
                                                Start Mock Drive
                                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                                </svg>
                                            </button>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </StudentModeLayout>
    );
}
