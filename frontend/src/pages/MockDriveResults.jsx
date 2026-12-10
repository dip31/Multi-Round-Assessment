import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import api from '../services/api';

export default function MockDriveResults() {
    const navigate = useNavigate();
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filter, setFilter] = useState('all'); // all, passed, failed

    useEffect(() => {
        let cancelled = false;
        api.get('/mock-drives/results')
            .then((response) => {
                if (!cancelled) setResults(Array.isArray(response.data) ? response.data : []);
            })
            .catch((requestError) => {
                if (!cancelled) {
                    console.error('Failed to load results:', requestError);
                    setError(
                        requestError.response?.data?.detail ||
                        'Unable to load your results right now.'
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

    const getResultColor = (status) => {
        if (status?.toLowerCase().includes('pass') || status?.toLowerCase().includes('selected')) {
            return 'emerald';
        }
        if (status?.toLowerCase().includes('fail') || status?.toLowerCase().includes('reject')) {
            return 'red';
        }
        return 'slate';
    };

    const getScoreColor = (score) => {
        if (score >= 80) return 'text-emerald-600';
        if (score >= 60) return 'text-blue-600';
        if (score >= 40) return 'text-amber-600';
        return 'text-red-600';
    };

    const filteredResults = results.filter(result => {
        if (filter === 'all') return true;
        if (filter === 'passed') return result.status?.toLowerCase().includes('pass') || result.status?.toLowerCase().includes('selected');
        if (filter === 'failed') return result.status?.toLowerCase().includes('fail') || result.status?.toLowerCase().includes('reject');
        return true;
    });

    return (
        <StudentModeLayout>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="mx-auto max-w-7xl px-6 py-8">
                    
                    {/* Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-violet-50/50 to-purple-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex items-center justify-between gap-4 mb-3">
                                <div className="flex items-center gap-3">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-500/30">
                                        <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                        </svg>
                                    </div>
                                    <div>
                                        <h1 className="text-4xl font-black text-slate-900 tracking-tight">Mock Drive Results</h1>
                                        <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-violet-100 text-violet-700 border border-violet-200">
                                            <span className="w-2 h-2 rounded-full bg-violet-600"></span>
                                            {results.length} Results
                                        </div>
                                    </div>
                                </div>

                                {/* Filter Buttons */}
                                <div className="flex gap-2">
                                    <button
                                        onClick={() => setFilter('all')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            filter === 'all'
                                                ? 'bg-violet-600 text-white shadow-lg'
                                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        All
                                    </button>
                                    <button
                                        onClick={() => setFilter('passed')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            filter === 'passed'
                                                ? 'bg-emerald-600 text-white shadow-lg'
                                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        Passed
                                    </button>
                                    <button
                                        onClick={() => setFilter('failed')}
                                        className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                            filter === 'failed'
                                                ? 'bg-red-600 text-white shadow-lg'
                                                : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
                                        }`}
                                    >
                                        Failed
                                    </button>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                Review your comprehensive mock drive results, scores, and performance feedback.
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
                                    <p className="font-black text-lg text-slate-900 mb-1">Error Loading Results</p>
                                    <p className="text-sm text-slate-700">{error}</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {loading && (
                        <div className="flex items-center justify-center py-20">
                            <div className="text-center">
                                <div className="relative w-20 h-20 mx-auto mb-6">
                                    <div className="absolute inset-0 border-4 border-violet-200 rounded-full"></div>
                                    <div className="absolute inset-0 border-4 border-violet-600 border-t-transparent rounded-full animate-spin"></div>
                                </div>
                                <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Results</h3>
                                <p className="text-slate-500 text-sm">Fetching your performance data...</p>
                            </div>
                        </div>
                    )}

                    {!loading && !error && filteredResults.length === 0 && (
                        <div className="rounded-3xl border-2 border-slate-200 bg-white p-12 text-center shadow-xl">
                            <div className="w-20 h-20 mx-auto mb-6 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center">
                                <svg className="w-10 h-10 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                                </svg>
                            </div>
                            <p className="text-xl font-black text-slate-900 mb-2">
                                {filter === 'all' ? 'No Results Yet' : `No ${filter.charAt(0).toUpperCase() + filter.slice(1)} Results`}
                            </p>
                            <p className="text-slate-500 text-sm max-w-md mx-auto mb-6">
                                {filter === 'all' 
                                    ? "You haven't completed any mock drives yet. Start a mock drive to see your results here."
                                    : `You don't have any ${filter} results. ${filter === 'passed' ? 'Keep practicing to improve!' : 'Try different mock drives to find your strengths.'}`
                                }
                            </p>
                            <button
                                onClick={() => navigate('/mock-drive/available')}
                                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-bold text-sm shadow-lg shadow-violet-500/30 transition-all"
                            >
                                Start a Mock Drive
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </button>
                        </div>
                    )}

                    {!loading && !error && filteredResults.length > 0 && (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {filteredResults.map((result) => {
                                const colorTheme = getResultColor(result.status);
                                return (
                                    <div
                                        key={result.id}
                                        className="group relative overflow-hidden rounded-3xl border-2 border-slate-200 bg-white p-8 shadow-xl hover:shadow-2xl hover:border-violet-300 transition-all duration-300"
                                    >
                                        {/* Status Badge */}
                                        <div className={`absolute top-6 right-6 px-3 py-1 rounded-full text-xs font-bold border bg-${colorTheme}-100 text-${colorTheme}-700 border-${colorTheme}-200`}>
                                            {result.status || 'Completed'}
                                        </div>

                                        {/* Company Info */}
                                        <div className="mb-6">
                                            <h3 className="text-2xl font-black text-slate-900 mb-2">{result.company_name}</h3>
                                            <p className="text-sm text-slate-600">
                                                Completed on {new Date(result.completed_at || Date.now()).toLocaleDateString('en-US', { 
                                                    year: 'numeric', 
                                                    month: 'long', 
                                                    day: 'numeric' 
                                                })}
                                            </p>
                                        </div>

                                        {/* Score Display */}
                                        <div className="mb-6 p-6 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100 border border-slate-200">
                                            <div className="flex items-center justify-between">
                                                <div>
                                                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Overall Score</p>
                                                    <div className={`text-5xl font-black ${getScoreColor(result.overall_score || 0)}`}>
                                                        {result.overall_score || 0}%
                                                    </div>
                                                </div>
                                                <div className="w-20 h-20 rounded-full bg-white border-4 border-slate-200 flex items-center justify-center">
                                                    <svg className={`w-10 h-10 text-${colorTheme}-600`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                                        {colorTheme === 'emerald' ? (
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                                        ) : (
                                                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                                                        )}
                                                    </svg>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Round Scores */}
                                        {result.round_scores && (
                                            <div className="mb-6 space-y-2">
                                                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Round-wise Performance</p>
                                                {Object.entries(result.round_scores).map(([round, score]) => (
                                                    <div key={round} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
                                                        <span className="text-sm font-semibold text-slate-700 capitalize">{round.replace('_', ' ')}</span>
                                                        <span className={`text-lg font-black ${getScoreColor(score)}`}>{score}%</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Feedback */}
                                        {result.feedback && (
                                            <div className="mb-6 p-4 rounded-xl bg-blue-50 border border-blue-200">
                                                <p className="text-xs font-bold text-blue-700 uppercase tracking-wider mb-2">Feedback</p>
                                                <p className="text-sm text-blue-900 leading-relaxed">{result.feedback}</p>
                                            </div>
                                        )}

                                        {/* CTA Button */}
                                        <button
                                            onClick={() => navigate(`/mock-drive/results/${result.id}`)}
                                            className="w-full py-3 px-6 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white font-bold text-sm shadow-lg shadow-violet-500/30 hover:shadow-xl hover:shadow-violet-500/40 transition-all duration-300 flex items-center justify-center gap-2"
                                        >
                                            View Detailed Report
                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                            </svg>
                                        </button>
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
