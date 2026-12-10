import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

export default function MockDriveInterviews() {
    const navigate = useNavigate();
    const [interviews, setInterviews] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        api.get('/mock-drives/interviews')
            .then((response) => {
                if (!cancelled) setInterviews(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    console.error('Failed to load interviews:', requestError);
                    setError(
                        requestError.response?.data?.detail ||
                        'Unable to load your interview history right now.'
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

    const getStatusColor = (status) => {
        switch (status?.toLowerCase()) {
            case 'scheduled':
                return 'bg-blue-100 text-blue-700 border-blue-200';
            case 'completed':
                return 'bg-emerald-100 text-emerald-700 border-emerald-200';
            case 'in_progress':
                return 'bg-amber-100 text-amber-700 border-amber-200';
            case 'cancelled':
                return 'bg-red-100 text-red-700 border-red-200';
            default:
                return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const formatStatus = (status) => {
        return status?.replaceAll('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase()) || 'Unknown';
    };

    return (
        <StudentModeLayout>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="mx-auto max-w-7xl px-6 py-8">
                    
                    {/* Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-cyan-50/50 to-blue-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-600 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/30">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Mock Drive Interviews</h1>
                                    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-cyan-100 text-cyan-700 border border-cyan-200">
                                        <span className="w-2 h-2 rounded-full bg-cyan-600"></span>
                                        {interviews.length} Interviews
                                    </div>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                Track your scheduled and completed mock drive interviews. Practice makes perfect!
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
                                    <p className="font-black text-lg text-slate-900 mb-1">Error Loading Interviews</p>
                                    <p className="text-sm text-slate-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="flex items-center justify-center py-20">
                            <div className="text-center">
                                <div className="relative w-20 h-20 mx-auto mb-6">
                                    <div className="absolute inset-0 border-4 border-cyan-200 rounded-full"></div>
                                    <div className="absolute inset-0 border-4 border-cyan-600 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Interviews</h3>
                                <p className="text-slate-500 text-sm">Fetching your interview schedule...</p>
                            </div>
                        </div>
                    )}

                    {!loading && !error && interviews.length === 0 && (
                        <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                                <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                                </svg>
                            </div>
                            <p className="text-xl font-black text-slate-900 mb-2">No Interviews Yet</p>
                            <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
                                You don't have any scheduled or completed interviews. Complete assessment rounds to unlock interview opportunities.
                            </p>
                            <button
                                onClick={() => navigate('/mock-drive/available')}
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-bold text-sm shadow-lg shadow-cyan-500/30 transition-all"
                            >
                                Browse Mock Drives
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {!loading && !error && interviews.length > 0 && (
                        <div className="space-y-4">
                            {interviews.map((interview) => (
                                <div
                                    key={interview.id}
                                    className="group relative overflow-hidden rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-xl hover:shadow-2xl hover:border-cyan-300 transition-all duration-300"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="flex-1">
                                            <div className="flex items-center gap-3 mb-3">
                                                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-100 to-blue-100 flex items-center justify-center">
                                                    <svg className="w-6 h-6 text-cyan-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                                    </svg>
                                                </div>
                                                <div>
                                                    <h3 className="text-xl font-black text-slate-900">{interview.company_name || 'Mock Interview'}</h3>
                                                    <p className="text-xs text-slate-500">{interview.interview_type || 'Technical Interview'}</p>
                                                </div>
                                            </div>

                                            <div className="flex flex-wrap gap-2 mb-4">
                                                <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(interview.status)}`}>
                                                    {formatStatus(interview.status)}
                                                </span>
                                                {interview.scheduled_at && (
                                                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200">
                                                        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        </svg>
                                                        {new Date(interview.scheduled_at).toLocaleString()}
                                                    </span>
                                                )}
                                            </div>

                                            {interview.interviewer && (
                                                <p className="text-sm text-slate-600 mb-2">
                                                    Interviewer: <span className="font-semibold">{interview.interviewer}</span>
                                                </p>
                                            )}

                                            {interview.score !== undefined && (
                                                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
                                                    <span className="text-xs font-semibold text-emerald-700">Score:</span>
                                                    <span className="text-lg font-black text-emerald-600">{interview.score}%</span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            {interview.status === 'scheduled' && (
                                                <button
                                                    onClick={() => navigate(`/interview/${interview.id}`)}
                                                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-700 hover:to-blue-700 text-white font-semibold text-sm shadow-lg shadow-cyan-500/30 transition-all whitespace-nowrap"
                                                >
                                                    Join Interview
                                                </button>
                                            )}
                                            {interview.status === 'completed' && (
                                                <button
                                                    onClick={() => navigate(`/interview/report/${interview.id}`)}
                                                    className="px-4 py-2 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-700 font-semibold text-sm border border-cyan-200 transition-all whitespace-nowrap"
                                                >
                                                    View Report
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </StudentModeLayout>
    );
}
