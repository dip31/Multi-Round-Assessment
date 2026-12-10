import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

export default function MockDriveAssessments() {
    const navigate = useNavigate();
    const [assessments, setAssessments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;
        // This would fetch assessment history for mock drives
        api.get('/mock-drives/assessments')
            .then((response) => {
                if (!cancelled) setAssessments(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    console.error('Failed to load assessments:', requestError);
                    setError(
                        requestError.response?.data?.detail ||
                        'Unable to load your assessment history right now.'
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

    const getRoundTypeIcon = (roundType) => {
        switch (roundType?.toLowerCase()) {
            case 'aptitude':
            case 'mcq':
                return (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                );
            case 'coding':
                return (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                    </svg>
                );
            case 'interview':
                return (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M17 8h2a2 2 0 012 2v6a2 2 0 01-2 2h-2v4l-4-4H9a1.994 1.994 0 01-1.414-.586m0 0L11 14h4a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2v4l.586-.586z" />
                    </svg>
                );
            default:
                return (
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                );
        }
    };

    const getScoreColor = (score) => {
        if (score >= 80) return 'text-emerald-600';
        if (score >= 60) return 'text-blue-600';
        if (score >= 40) return 'text-amber-600';
        return 'text-red-600';
    };

    return (
        <StudentModeLayout>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="mx-auto max-w-7xl px-6 py-8">
                    
                    {/* Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-purple-50/50 to-indigo-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Mock Drive Assessments</h1>
                                    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-purple-100 text-purple-700 border border-purple-200">
                                        <span className="w-2 h-2 rounded-full bg-purple-600"></span>
                                        {assessments.length} Completed
                                    </div>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                Review your completed mock drive assessments and performance metrics across different rounds.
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
                                    <p className="font-black text-lg text-slate-900 mb-1">Error Loading Assessments</p>
                                    <p className="text-sm text-slate-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="flex items-center justify-center py-20">
                            <div className="text-center">
                                <div className="relative w-20 h-20 mx-auto mb-6">
                                    <div className="absolute inset-0 border-4 border-purple-200 rounded-full"></div>
                                    <div className="absolute inset-0 border-4 border-purple-600 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Assessments</h3>
                                <p className="text-slate-500 text-sm">Fetching your assessment history...</p>
                            </div>
                        </div>
                    )}

                    {!loading && !error && assessments.length === 0 && (
                        <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                                <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                </svg>
                            </div>
                            <p className="text-xl font-black text-slate-900 mb-2">No Assessments Completed</p>
                            <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
                                You haven't completed any mock drive assessments yet. Start a mock drive to begin.
                            </p>
                            <button
                                onClick={() => navigate('/mock-drive/available')}
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm shadow-lg shadow-purple-500/30 transition-all"
                            >
                                Start a Mock Drive
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {!loading && !error && assessments.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {assessments.map((assessment) => (
                                <div
                                    key={assessment.id}
                                    className="group relative overflow-hidden rounded-3xl border-2 border-slate-200 bg-white p-6 shadow-xl hover:shadow-2xl hover:border-purple-300 transition-all duration-300"
                                >
                                    <div className="flex items-start gap-4 mb-4">
                                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-purple-100 to-indigo-100 flex items-center justify-center text-purple-600">
                                            {getRoundTypeIcon(assessment.round_type)}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="text-lg font-black text-slate-900 mb-1">{assessment.company_name}</h3>
                                            <p className="text-sm text-slate-600">{assessment.round_type || 'Assessment'} Round</p>
                                        </div>
                                        {assessment.score !== undefined && (
                                            <div className="text-right">
                                                <div className={`text-3xl font-black ${getScoreColor(assessment.score)}`}>
                                                    {assessment.score}%
                                                </div>
                                                <p className="text-xs text-slate-500">Score</p>
                                            </div>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-3 mb-4">
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                            <p className="text-xs text-slate-500 mb-1">Completed</p>
                                            <p className="text-sm font-bold text-slate-900">
                                                {new Date(assessment.completed_at || Date.now()).toLocaleDateString()}
                                            </p>
                                        </div>
                                        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                                            <p className="text-xs text-slate-500 mb-1">Duration</p>
                                            <p className="text-sm font-bold text-slate-900">{assessment.duration || 'N/A'}</p>
                                        </div>
                                    </div>

                                    <button
                                        onClick={() => navigate(`/mock-drive/results/${assessment.id}`)}
                                        className="w-full py-2.5 px-4 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 font-semibold text-sm border border-purple-200 transition-all flex items-center justify-center gap-2"
                                    >
                                        View Full Report
                                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                        </svg>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </StudentModeLayout>
    );
}
