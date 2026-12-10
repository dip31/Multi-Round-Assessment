import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import { startPractice } from '../services/sessionService';

export default function PracticeOverview() {
    const navigate = useNavigate();
    const location = useLocation();
    const [starting, setStarting] = useState(null);

    // Detect which practice type is selected from URL
    const getSelectedPracticeType = () => {
        const path = location.pathname;
        if (path === '/practice/mcq') return 'mcq';
        if (path === '/practice/technical-mcq') return 'technical';
        if (path === '/practice/combined-mcq') return 'combined';
        if (path === '/practice/coding') return 'coding';
        if (path === '/practice/interview') return 'interview';
        return null; // Overview mode
    };

    const selectedType = getSelectedPracticeType();

    const handleStartPractice = async (practiceType, subject = null) => {
        setStarting(practiceType);
        try {
            const config = { practice_type: practiceType, subject: subject };
            localStorage.setItem('edi5_practice_config', JSON.stringify(config));

            let roundType = "aptitude";
            if (practiceType === 'coding') roundType = "coding";
            if (practiceType === 'interview') roundType = "interview";

            await startPractice(roundType, practiceType);

            // Navigate to appropriate assessment page
            if (practiceType === 'mcq' || practiceType === 'technical' || practiceType === 'combined') {
                navigate('/aptitude');
            } else if (practiceType === 'coding') {
                navigate('/coding');
            } else if (practiceType === 'interview') {
                navigate('/resume-upload');
            }
        } catch (error) {
            console.error('Failed to start practice:', error);
            if (error.response && error.response.status === 409) {
                alert(error.response.data.detail || 'An active practice session is already in progress. Please complete it before starting a new one.');
            } else {
                alert('Failed to start practice session. Please try again.');
            }
        } finally {
            setStarting(null);
        }
    };

    return (
        <StudentModeLayout>
            <div className="practice-workspace min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="max-w-7xl mx-auto px-6 py-8">
                    
                    {/* Light Gradient Hero Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-indigo-50/50 to-violet-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-3">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/30">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                                    </svg>
                                </div>
                                <div>
                                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Practice Mode</h1>
                                    <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 border border-indigo-200">
                                        <span className="w-2 h-2 rounded-full bg-indigo-600 animate-pulse"></span>
                                        Independent Sessions
                                    </div>
                                </div>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl mt-4 leading-relaxed font-medium">
                                {selectedType
                                    ? `Practice ${
                                        selectedType === 'mcq'
                                            ? 'MCQ'
                                            : selectedType === 'technical'
                                            ? 'Technical MCQ'
                                            : selectedType === 'combined'
                                            ? 'Combined MCQ'
                                            : selectedType === 'coding'
                                            ? 'Coding Challenges'
                                            : 'Interview'
                                    } independently. Each practice session is separate and repeatable.`
                                    : 'Practice independently across different assessment types. Each practice session is separate and repeatable.'}
                            </p>
                        </div>
                    </div>

                {/* Assigned Assessments Banner */}
                <div className="mb-6">
                    <div 
                        onClick={() => navigate('/practice/assigned')}
                        className="cursor-pointer bg-gradient-to-r from-indigo-600 to-violet-600 border-2 border-indigo-700 rounded-3xl p-6 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 group"
                    >
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
                                    <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <div>
                                    <h2 className="text-2xl font-black text-white tracking-tight">Faculty Assigned Assessments</h2>
                                    <p className="text-indigo-100 text-sm mt-1 font-medium">
                                        View and complete practice assessments assigned by your instructors
                                    </p>
                                </div>
                            </div>
                            <div className="hidden sm:flex items-center gap-3">
                                <span className="px-4 py-2 rounded-xl bg-white/20 backdrop-blur-sm text-white font-bold text-sm border border-white/30">
                                    View Assignments
                                </span>
                                <svg className="w-6 h-6 text-white group-hover:translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                                </svg>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Independent Practice Section Header */}
                <div className="mb-6">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-2">Independent Practice Sessions</h2>
                    <p className="text-sm text-slate-600">
                        Self-paced practice rounds that you can repeat as many times as you want
                    </p>
                </div>

                {/* Show only selected practice type, or all if on overview */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* MCQ Card */}
                    {(!selectedType || selectedType === 'mcq') && (
                        <div className="bg-white border-2 border-slate-200 hover:border-indigo-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1">
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                                    </svg>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                                    Aptitude
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-3">MCQ Round</h3>
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                Quantitative, logical, verbal, and reasoning-based questions
                            </p>
                            <button
                                onClick={() => handleStartPractice('mcq')}
                                disabled={starting === 'mcq'}
                                className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white transition-all shadow-lg shadow-indigo-500/30 hover:shadow-xl hover:shadow-indigo-500/40 disabled:opacity-50"
                            >
                                {starting === 'mcq' ? 'Starting...' : 'Start MCQ Practice →'}
                            </button>
                        </div>
                    )}

                    {/* Technical MCQ Card */}
                    {(!selectedType || selectedType === 'technical') && (
                        <div className="bg-white border-2 border-slate-200 hover:border-blue-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1">
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
                                    </svg>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-blue-100 text-blue-700 border border-blue-200">
                                    Technical
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-3">Technical MCQ</h3>
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                OS, CN, OOPS, DBMS, and Data Structures questions
                            </p>
                            <button
                                onClick={() => handleStartPractice('technical', 'all')}
                                disabled={starting === 'technical'}
                                className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white transition-all shadow-lg shadow-blue-500/30 hover:shadow-xl hover:shadow-blue-500/40 disabled:opacity-50"
                            >
                                {starting === 'technical' ? 'Starting...' : 'Start Technical Practice →'}
                            </button>
                        </div>
                    )}

                    {/* Combined MCQ Card */}
                    {(!selectedType || selectedType === 'combined') && (
                        <div className="bg-white border-2 border-slate-200 hover:border-purple-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1">
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-purple-500 to-purple-600 flex items-center justify-center text-white shadow-lg shadow-purple-500/30">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                                    </svg>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-purple-100 text-purple-700 border border-purple-200">
                                    Combined
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-3">Combined MCQ</h3>
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                50% Aptitude + 50% Technical questions
                            </p>
                            <button
                                onClick={() => handleStartPractice('combined')}
                                disabled={starting === 'combined'}
                                className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-700 hover:to-purple-800 text-white transition-all shadow-lg shadow-purple-500/30 hover:shadow-xl hover:shadow-purple-500/40 disabled:opacity-50"
                            >
                                {starting === 'combined' ? 'Starting...' : 'Start Combined Practice →'}
                            </button>
                        </div>
                    )}

                    {/* Coding Card */}
                    {(!selectedType || selectedType === 'coding') && (
                        <div className="bg-white border-2 border-slate-200 hover:border-emerald-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1">
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-600 flex items-center justify-center text-white shadow-lg shadow-emerald-500/30">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 9l3 3-3 3m5 0h3M5 20h14a2 2 0 002-2V6a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                                    </svg>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700 border border-emerald-200">
                                    Coding
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-3">Coding Challenge</h3>
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                Solve algorithmic problems with full proctoring
                            </p>
                            <button
                                onClick={() => handleStartPractice('coding')}
                                disabled={starting === 'coding'}
                                className="w-full py-3 px-4 rounded-xl text-sm font-bold bg-gradient-to-r from-emerald-600 to-emerald-700 hover:from-emerald-700 hover:to-emerald-800 text-white transition-all shadow-lg shadow-emerald-500/30 hover:shadow-xl hover:shadow-emerald-500/40 disabled:opacity-50"
                            >
                                {starting === 'coding' ? 'Starting...' : 'Start Coding Practice →'}
                            </button>
                        </div>
                    )}

                    {/* Interview Card */}
                    {(!selectedType || selectedType === 'interview') && (
                        <div className="bg-white border-2 border-slate-200 hover:border-amber-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 md:col-span-2">
                            <div className="flex items-center justify-between mb-5">
                                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/30">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                    </svg>
                                </div>
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-100 text-amber-700 border border-amber-200">
                                    Interview
                                </span>
                            </div>
                            <h3 className="text-xl font-black text-slate-900 mb-3">Interview Practice</h3>
                            <p className="text-sm text-slate-600 mb-6 leading-relaxed">
                                Practice technical, HR, or communication interviews with AI
                            </p>
                            <button
                                onClick={() => handleStartPractice('interview')}
                                disabled={starting === 'interview'}
                                className="w-full max-w-xs py-3 px-4 rounded-xl text-sm font-bold bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-700 hover:to-amber-800 text-white transition-all shadow-lg shadow-amber-500/30 hover:shadow-xl hover:shadow-amber-500/40 disabled:opacity-50"
                            >
                                {starting === 'interview' ? 'Starting...' : 'Start Interview Practice →'}
                            </button>
                        </div>
                    )}
                </div>
            </div>
            </div>
        </StudentModeLayout>
    );
}
