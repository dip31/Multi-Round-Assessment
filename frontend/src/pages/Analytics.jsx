import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import { getStudentAnalytics, getAnalytics } from '../services/reportService';
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    BarChart,
    Bar,
    Cell,
} from 'recharts';

export default function Analytics() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [data, setData] = useState(null);

    useEffect(() => {
        const fetchAnalytics = async () => {
            try {
                const res = await getStudentAnalytics();
                setData(res);
            } catch (err) {
                console.warn('Student analytics error, attempting fallback:', err);
                try {
                    const fallback = await getAnalytics();
                    setData(fallback);
                } catch (fallbackErr) {
                    if (fallbackErr?.response?.status === 401) {
                        navigate('/login');
                        return;
                    }
                    setError(fallbackErr?.response?.data?.detail || 'Failed to load analytics');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchAnalytics();
    }, [navigate]);

    if (loading) {
        return (
            <StudentModeLayout>
                <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-indigo-50/30">
                    <div className="text-center">
                        <div className="relative w-20 h-20 mx-auto mb-6">
                            <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Analytics</h3>
                        <p className="text-slate-500 text-sm">Gathering your performance insights...</p>
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    if (error) {
        return (
            <StudentModeLayout>
                <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-50 to-indigo-50/30">
                    <div className="bg-white border-2 border-slate-200 rounded-3xl p-10 max-w-md w-full text-center shadow-2xl">
                        <div className="w-16 h-16 bg-gradient-to-br from-red-500 to-rose-600 text-white rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg">
                            <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h2 className="text-2xl font-black text-slate-900 mb-3">Unable to Load Analytics</h2>
                        <p className="text-slate-600 text-sm mb-8 leading-relaxed">{error}</p>
                        <button
                            onClick={() => window.location.reload()}
                            className="w-full bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold py-3.5 rounded-xl text-sm uppercase tracking-wider transition-all shadow-lg hover:shadow-xl cursor-pointer"
                        >
                            Try Again
                        </button>
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    const overview = data?.overview || {};
    const summary = data?.summary || {};
    const trend = Array.isArray(data?.trend) ? data.trend : [];
    const subjects = Array.isArray(data?.subjects) ? data.subjects : [];
    const rounds = Array.isArray(data?.rounds) ? data.rounds : [];
    const difficulty = Array.isArray(data?.difficulty) ? data.difficulty : [];
    const coding = data?.coding || {};
    const interviews = data?.interviews || {};
    const strengths = Array.isArray(data?.strengths) ? data.strengths : [];
    const focusAreas = Array.isArray(data?.focus_areas) ? data.focus_areas : [];
    const recommendation = data?.recommendation;
    const consistency = data?.consistency || {};

    return (
        <StudentModeLayout>
            <main className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
                
                {/* Light Gradient Hero Header */}
                <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-indigo-50/50 to-violet-50/30 border-2 border-slate-200 p-8 shadow-xl">
                    <div className="relative z-10">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                            <div className="flex items-center gap-3">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                    <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                                    </svg>
                                </div>
                                <div>
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200 mb-2">
                                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                                        Live Data
                                    </div>
                                    <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                                        Performance Analytics
                                    </h1>
                                </div>
                            </div>
                            <button
                                onClick={() => navigate('/home')}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-sm font-bold text-slate-700 shadow-md transition-all hover:shadow-lg"
                            >
                                ← Back to Home
                            </button>
                        </div>
                        <p className="text-slate-700 text-base max-w-3xl leading-relaxed font-medium">
                            Comprehensive readiness evaluation across Aptitude, Technical, Coding, and Interview dimensions
                        </p>
                    </div>
                </div>

                {/* 1. OVERALL READINESS SCORECARD */}
                <section className="bg-white rounded-3xl p-8 border-2 border-slate-200 shadow-2xl">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8 items-center">
                        <div className="md:col-span-1 p-8 rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 text-white text-center shadow-2xl relative overflow-hidden">
                            <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                            <div className="relative z-10">
                                <span className="text-xs font-bold uppercase tracking-wider text-white/90 block mb-2">
                                    Overall Placement Readiness
                                </span>
                                <div className="text-6xl font-black my-3 tracking-tight drop-shadow-lg">
                                    {overview.overall_readiness !== undefined ? `${overview.overall_readiness}%` : '0%'}
                                </div>
                                <span className="inline-block px-4 py-1.5 rounded-full text-xs font-bold bg-white/25 backdrop-blur-sm mt-2 border border-white/30">
                                    {overview.readiness_tier || 'Foundational'}
                                </span>
                            </div>
                        </div>

                        <div className="md:col-span-3 grid grid-cols-2 sm:grid-cols-4 gap-4">
                            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                                    Questions Attempted
                                </span>
                                <span className="text-3xl font-black text-slate-900 block">
                                    {summary.questions_attempted || 0}
                                </span>
                                <span className="text-xs text-slate-500 block mt-1">Across all rounds</span>
                            </div>
                            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                                    Overall Accuracy
                                </span>
                                <span className="text-3xl font-black text-emerald-600 block">
                                    {summary.overall_accuracy !== undefined ? `${summary.overall_accuracy}%` : '0%'}
                                </span>
                                <span className="text-xs text-slate-500 block mt-1">MCQ + Technical</span>
                            </div>
                            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                                    Coding Challenges
                                </span>
                                <span className="text-3xl font-black text-indigo-600 block">
                                    {coding.problems_solved || 0}
                                </span>
                                <span className="text-xs text-slate-500 block mt-1">
                                    Best: {coding.best_score || 0}%
                                </span>
                            </div>
                            <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                                    Interview Average
                                </span>
                                <span className="text-3xl font-black text-violet-600 block">
                                    {interviews.avg_score !== undefined ? `${interviews.avg_score}%` : 'N/A'}
                                </span>
                                <span className="text-xs text-slate-500 block mt-1">AI mock rounds</span>
                            </div>
                        </div>
                    </div>
                </section>

                {/* 2. CHRONOLOGICAL PERFORMANCE TREND */}
                <section className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
                        <div>
                            <h2 className="text-lg font-black text-slate-900 tracking-tight">
                                Chronological Progression Trend
                            </h2>
                            <p className="text-sm text-slate-600 mt-1">Session-by-session performance trajectory</p>
                        </div>
                        <span className="text-xs text-slate-500 font-bold px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
                            {trend.length} Sessions
                        </span>
                    </div>

                    {trend.length > 0 ? (
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={trend} margin={{ top: 10, right: 20, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                    <XAxis dataKey="date" stroke="#64748b" fontSize={11} />
                                    <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#ffffff',
                                            borderRadius: '12px',
                                            border: '1px solid #e2e8f0',
                                            fontSize: '12px',
                                            fontWeight: 'bold',
                                        }}
                                    />
                                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                                    <Line
                                        type="monotone"
                                        dataKey="score"
                                        name="Score %"
                                        stroke="#4f46e5"
                                        strokeWidth={3}
                                        dot={{ r: 4, fill: '#4f46e5' }}
                                        activeDot={{ r: 6 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    ) : (
                        <div className="py-12 text-center text-xs text-slate-400 italic">
                            No historical sessions completed yet. Practice rounds will populate your progression chart.
                        </div>
                    )}
                </section>

                {/* 2.5 PRACTICE HISTORY LIST */}
                <section className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl mt-6">
                    <div className="mb-6">
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">
                            Recent Practice History
                        </h2>
                        <p className="text-sm text-slate-600 mt-1">Detailed review of your past attempts</p>
                    </div>
                    
                    {trend.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 uppercase tracking-wider bg-slate-50">
                                        <th className="p-4 rounded-tl-xl">Date</th>
                                        <th className="p-4">Assessment Type</th>
                                        <th className="p-4">Score</th>
                                        <th className="p-4 rounded-tr-xl">Action</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {[...trend].reverse().map((item, idx) => (
                                        <tr key={`${item.id}-${idx}`} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                                            <td className="p-4 text-sm font-medium text-slate-900">{item.date}</td>
                                            <td className="p-4 text-sm text-slate-600">{item.round_name}</td>
                                            <td className="p-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${item.score == null ? 'bg-slate-100 text-slate-600' : item.score >= 75 ? 'bg-emerald-100 text-emerald-800' : item.score >= 50 ? 'bg-indigo-100 text-indigo-800' : 'bg-amber-100 text-amber-800'}`}>
                                                    {item.score == null ? 'Not scored' : `${item.score}%`}
                                                </span>
                                            </td>
                                            <td className="p-4">
                                                {item.session_id && (
                                                    <Link 
                                                        to={`/practice/result/${item.session_id}/${item.id}`}
                                                        className="text-indigo-600 hover:text-indigo-900 text-sm font-medium"
                                                    >
                                                        View Details →
                                                    </Link>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <div className="py-8 text-center text-xs text-slate-400 italic">
                            No historical sessions available.
                        </div>
                    )}
                </section>

                {/* 3. TECHNICAL SUBJECT PERFORMANCE (OS, CN, OOPS, DBMS, DSA) */}
                <section className="bg-white rounded-3xl p-6 sm:p-8 border-2 border-slate-200 shadow-xl">
                    <div className="mb-6">
                        <h2 className="text-lg font-black text-slate-900 tracking-tight">
                            Core Technical Subjects Breakdown
                        </h2>
                        <p className="text-sm text-slate-600 mt-1">
                            Evaluated against standard Computer Science placement subjects: OS, CN, OOPS, DBMS, and DSA
                        </p>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-center">
                        <div className="lg:col-span-2 h-64">
                            {subjects.length > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={subjects} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                        <XAxis dataKey="subject" stroke="#64748b" fontSize={10} />
                                        <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} unit="%" />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#ffffff',
                                                borderRadius: '12px',
                                                border: '1px solid #e2e8f0',
                                                fontSize: '11px',
                                            }}
                                        />
                                        <Bar dataKey="score" name="Accuracy %" radius={[6, 6, 0, 0]}>
                                            {subjects.map((entry, index) => (
                                                <Cell
                                                    key={`cell-${index}`}
                                                    fill={entry.score >= 75 ? '#10b981' : entry.score >= 50 ? '#6366f1' : '#f59e0b'}
                                                />
                                            ))}
                                        </Bar>
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="h-full flex items-center justify-center text-xs text-slate-400 italic">
                                    No technical subject questions attempted yet.
                                </div>
                            )}
                        </div>

                        <div className="space-y-2">
                            {subjects.map((s) => (
                                <div
                                    key={s.subject}
                                    className="p-3 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs"
                                >
                                    <div>
                                        <h4 className="font-bold text-slate-900">{s.subject}</h4>
                                        <span className="text-[10px] text-slate-500">
                                            {s.correct || 0} / {s.attempted || 0} Correct
                                        </span>
                                    </div>
                                    <span
                                        className={`font-black text-sm ${
                                            (s.score || 0) >= 75
                                                ? 'text-emerald-600'
                                                : (s.score || 0) >= 50
                                                ? 'text-indigo-600'
                                                : 'text-amber-600'
                                        }`}
                                    >
                                        {s.score !== null ? `${s.score}%` : 'N/A'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                {/* 4. PRACTICE ROUNDS & COMBINED ROUND SPLIT */}
                <section className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200 shadow-xs">
                    <div className="mb-6">
                        <h2 className="text-base font-bold text-slate-900 tracking-tight">
                            Practice Rounds & Assessment Breakdown
                        </h2>
                        <p className="text-xs text-slate-500">
                            Including MCQ Round, Technical Round, Combined Round (with 50/50 split), Coding, and Interview
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
                        {rounds.map((r, idx) => (
                            <div key={idx} className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between">
                                <div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                                        {r.label}
                                    </span>
                                    <span className="text-2xl font-black text-slate-900 block my-1">
                                        {r.best_score !== null && r.best_score !== undefined ? `${r.best_score}%` : '—'}
                                    </span>
                                    {r.sub_breakdown && (
                                        <div className="mt-2 pt-2 border-t border-slate-200 text-[10px] space-y-0.5 text-slate-600">
                                            <div className="flex justify-between">
                                                <span>Aptitude (50%):</span>
                                                <strong className="text-slate-900">{r.sub_breakdown.aptitude_score || 0}%</strong>
                                            </div>
                                            <div className="flex justify-between">
                                                <span>Technical (50%):</span>
                                                <strong className="text-slate-900">{r.sub_breakdown.technical_score || 0}%</strong>
                                            </div>
                                        </div>
                                    )}
                                </div>
                                <div className="mt-3 text-[10px] text-slate-500 flex justify-between">
                                    <span>Attempts: {r.attempts || 0}</span>
                                    <span>Avg: {r.avg_score || 0}%</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* 5. STRENGTHS, FOCUS AREAS & NEXT PRACTICE */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Strengths */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-5 h-5 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Key Strengths
                            </h3>
                        </div>
                        {strengths.length > 0 ? (
                            <div className="space-y-2">
                                {strengths.map((str, idx) => (
                                    <div
                                        key={idx}
                                        className="p-3 rounded-2xl bg-emerald-50/70 border border-emerald-100 flex items-center justify-between text-xs"
                                    >
                                        <span className="font-bold text-emerald-950">{str.name}</span>
                                        <span className="font-black text-emerald-700">{str.score}%</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic p-3">Complete more practice rounds to identify dominant skills.</p>
                        )}
                    </div>

                    {/* Focus Areas */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                        <div className="flex items-center gap-2 mb-4">
                            <svg className="w-5 h-5 text-amber-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Focus Areas / Weaknesses
                            </h3>
                        </div>
                        {focusAreas.length > 0 ? (
                            <div className="space-y-2">
                                {focusAreas.map((foc, idx) => (
                                    <div
                                        key={idx}
                                        className="p-3 rounded-2xl bg-amber-50/70 border border-amber-200/70 flex items-center justify-between text-xs"
                                    >
                                        <span className="font-bold text-amber-950">{foc.name}</span>
                                        <span className="font-black text-amber-700">{foc.score}%</span>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic p-3">No low-performing domains detected. Great consistency!</p>
                        )}
                    </div>

                    {/* Deterministic Next Practice Recommendation */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs flex flex-col justify-between">
                        <div>
                            <div className="flex items-center gap-2 mb-4">
                                <svg className="w-5 h-5 text-indigo-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 9l3 3m0 0l-3 3m3-3H8m13 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                    Recommended Next Practice
                                </h3>
                            </div>
                            <div className="p-4 rounded-2xl bg-indigo-50/70 border border-indigo-100 text-xs">
                                <span className="text-[10px] font-bold text-indigo-700 uppercase tracking-wider block mb-1">
                                    Algorithm Suggested Round
                                </span>
                                <h4 className="text-sm font-black text-indigo-950">
                                    {recommendation?.title || 'Technical Round — Operating Systems'}
                                </h4>
                                <p className="text-indigo-800/80 text-[11px] mt-1 leading-relaxed">
                                    {recommendation?.reason ||
                                        'Reinforce foundational technical concepts to boost your overall placement readiness.'}
                                </p>
                            </div>
                        </div>

                        <button
                            onClick={() => navigate('/dashboard')}
                            className="w-full mt-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
                        >
                            Launch Recommended Practice →
                        </button>
                    </div>
                </div>

                {/* 6. CONSISTENCY & DIFFICULTY ANALYTICS */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {/* Consistency Summary */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                            Score Consistency & Distribution
                        </h3>
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 block mb-1">Best Score</span>
                                <strong className="text-lg font-black text-emerald-600">
                                    {consistency.best_score ? `${consistency.best_score}%` : 'N/A'}
                                </strong>
                            </div>
                            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 block mb-1">Average Score</span>
                                <strong className="text-lg font-black text-slate-900">
                                    {consistency.avg_score ? `${consistency.avg_score}%` : 'N/A'}
                                </strong>
                            </div>
                            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 block mb-1">Lowest Score</span>
                                <strong className="text-lg font-black text-amber-600">
                                    {consistency.lowest_score ? `${consistency.lowest_score}%` : 'N/A'}
                                </strong>
                            </div>
                            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200">
                                <span className="text-slate-500 block mb-1">Latest Score</span>
                                <strong className="text-lg font-black text-indigo-600">
                                    {consistency.latest_score ? `${consistency.latest_score}%` : 'N/A'}
                                </strong>
                            </div>
                        </div>
                    </div>

                    {/* Difficulty Distribution */}
                    <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                            Difficulty Tier Performance
                        </h3>
                        <div className="space-y-3">
                            {difficulty.map((d) => (
                                <div key={d.level} className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <span className="font-bold text-slate-800 capitalize">{d.level} Questions</span>
                                        <span className="font-black text-indigo-600">
                                            {d.accuracy !== null ? `${d.accuracy}%` : 'N/A'}
                                        </span>
                                    </div>
                                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                                        <div
                                            className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                                            style={{ width: `${d.accuracy || 0}%` }}
                                        ></div>
                                    </div>
                                    <div className="flex justify-between text-[10px] text-slate-500 mt-1">
                                        <span>Attempted: {d.attempted}</span>
                                        <span>Correct: {d.correct}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
                </div>
            </main>
        </StudentModeLayout>
    );
}
