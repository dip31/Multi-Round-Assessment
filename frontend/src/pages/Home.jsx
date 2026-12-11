import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import StudentModeLayout from '../components/StudentModeLayout';
import { getProfile } from '../services/profileService';
import { getResumes } from '../services/resumeService';
import { getAnalytics } from '../services/reportService';

export default function Home() {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [profileData, setProfileData] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [resumes, setResumes] = useState([]);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [profRes, analyticsRes, resumesRes] = await Promise.allSettled([
                    getProfile(),
                    getAnalytics(),
                    getResumes(),
                ]);

                if (profRes.status === 'fulfilled') setProfileData(profRes.value);
                if (analyticsRes.status === 'fulfilled') setAnalytics(analyticsRes.value);
                if (resumesRes.status === 'fulfilled') setResumes(Array.isArray(resumesRes.value) ? resumesRes.value : []);
            } catch (err) {
                console.error('Failed to load home data:', err);
            } finally {
                setLoading(false);
            }
        };

        loadData();
    }, []);

    const studentProfile = profileData?.student_profile || {};
    const displayName = studentProfile.full_name || profileData?.name || 'Student';
    const cgpa = studentProfile.cgpa ?? 0.0;
    
    // Fix overall score display - handle cases where it's already multiplied by 100
    let overallScore = analytics?.overall_score ?? 0;
    // If the score is greater than 100, it's likely already been multiplied, so divide by 100
    if (overallScore > 100) {
        overallScore = overallScore / 100;
    }
    // Ensure it's between 0 and 100
    overallScore = Math.min(100, Math.max(0, overallScore));
    
    const percentile = analytics?.percentile;

    const getGreeting = () => {
        const hour = new Date().getHours();
        if (hour < 12) return 'Good morning';
        if (hour < 18) return 'Good afternoon';
        return 'Good evening';
    };

    if (loading) {
        return (
            <StudentModeLayout>
                <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 flex items-center justify-center">
                    <div className="text-center">
                        <div className="relative w-20 h-20 mx-auto mb-6">
                            <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <h3 className="text-lg font-bold text-slate-900 mb-2">Loading Workspace</h3>
                        <p className="text-slate-500 text-sm">Setting up your dashboard...</p>
                    </div>
                </div>
            </StudentModeLayout>
        );
    }

    const metrics = [
        { label: 'Overall score', value: `${Math.round(overallScore)}%`, note: 'Latest platform score', tone: 'indigo' },
        { label: 'Percentile', value: percentile !== null && percentile !== undefined ? `${percentile}th` : 'N/A', note: 'Compared with peers', tone: 'violet' },
        { label: 'Academic record', value: Number(cgpa).toFixed(2), note: 'Current CGPA', tone: 'emerald' },
        { label: 'Resume library', value: resumes.length, note: `CV${resumes.length === 1 ? '' : 's'} available`, tone: 'sky' },
    ];

    const journeys = [
        { title: 'Practice room', description: 'Build momentum with MCQs, coding, technical questions, and interviews.', action: 'Open practice', href: '/practice', tone: 'indigo', icon: '↗' },
        { title: 'Portfolio studio', description: 'Keep your profile, resumes, projects, and skills ready for review.', action: 'Open portfolio', href: '/portfolio', tone: 'emerald', icon: '↗' },
        { title: 'Mock drives', description: 'Prepare for structured recruitment flows and assessment rounds.', action: 'View drives', href: '/mock-drive', tone: 'violet', icon: '↗' },
    ];

    return (
        <StudentModeLayout>
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
                <div className="max-w-7xl mx-auto px-6 py-8">
                    
                    {/* Light Gradient Hero Header */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-white via-indigo-50/50 to-violet-50/30 border-2 border-slate-200 p-8 shadow-xl">
                        <div className="relative z-10">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-6">
                                <div className="flex items-center gap-4">
                                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-2xl shadow-lg shadow-indigo-500/30">
                                        {displayName.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                        <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-1">Candidate Workspace</p>
                                        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
                                            {getGreeting()}, <span className="text-indigo-600">{displayName}</span>
                                        </h1>
                                    </div>
                                </div>
                                <button 
                                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border-2 border-slate-200 text-sm font-bold text-slate-700 shadow-md transition-all hover:shadow-lg" 
                                    type="button" 
                                    onClick={() => navigate('/profile')}
                                >
                                    <span>View Profile</span>
                                    <span aria-hidden="true">→</span>
                                </button>
                            </div>
                            <p className="text-slate-700 text-base max-w-3xl leading-relaxed font-medium">
                                One place to sharpen your skills, prove your progress, and get ready for the next opportunity.
                            </p>
                        </div>
                    </div>

                    {/* Your Next Move Section - Light Theme */}
                    <div className="mb-10 relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-8 shadow-2xl">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                            <div className="max-w-2xl">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/20 backdrop-blur-sm text-white border border-white/30 mb-4">
                                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                                    Your Next Move
                                </div>
                                <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight mb-3">
                                    Turn preparation into proof.
                                </h2>
                                <p className="text-white/90 text-base leading-relaxed mb-6">
                                    Use your practice, portfolio, and mock-drive spaces to keep every placement signal moving forward.
                                </p>
                                <button 
                                    type="button" 
                                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 font-bold text-sm shadow-lg transition-all hover:shadow-xl" 
                                    onClick={() => navigate('/practice')}
                                >
                                    Continue Practicing
                                    <span aria-hidden="true">↗</span>
                                </button>
                            </div>
                            <div className="hidden md:flex items-center justify-center">
                                <div className="w-24 h-24 rounded-2xl border-2 border-white/30 flex items-center justify-center backdrop-blur-sm bg-white/10">
                                    <span className="text-5xl font-black text-white">N</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Metrics Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
                        {metrics.map((metric) => (
                            <div 
                                key={metric.label}
                                className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-all"
                            >
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{metric.label}</span>
                                    <span className={`w-2 h-2 rounded-full ${
                                        metric.tone === 'indigo' ? 'bg-indigo-600' :
                                        metric.tone === 'violet' ? 'bg-violet-600' :
                                        metric.tone === 'emerald' ? 'bg-emerald-600' :
                                        'bg-sky-600'
                                    }`}></span>
                                </div>
                                <strong className="text-3xl font-black text-slate-900 block">{metric.value}</strong>
                                <small className="text-xs text-slate-500 mt-1 block">{metric.note}</small>
                            </div>
                        ))}
                    </div>

                    {/* Section Header */}
                    <div className="flex items-end justify-between mb-6">
                        <div>
                            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2">Your Preparation Path</p>
                            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Choose where to focus next</h2>
                        </div>
                        <button 
                            type="button" 
                            className="hidden sm:inline-flex items-center gap-2 text-sm font-bold text-slate-600 hover:text-slate-900 transition-colors" 
                            onClick={() => navigate('/analytics')}
                        >
                            View Analytics
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>

                    {/* Journey Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                        {journeys.map((journey, index) => (
                            <article 
                                key={journey.title}
                                className="bg-white border-2 border-slate-200 hover:border-indigo-300 rounded-3xl p-8 shadow-xl hover:shadow-2xl transition-all hover:-translate-y-1 relative"
                            >
                                <div className="absolute top-6 right-6 text-xs font-black text-slate-200">
                                    0{index + 1}
                                </div>
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 shadow-lg ${
                                    journey.tone === 'indigo' ? 'bg-gradient-to-br from-indigo-500 to-indigo-600 shadow-indigo-500/30' :
                                    journey.tone === 'emerald' ? 'bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-emerald-500/30' :
                                    'bg-gradient-to-br from-violet-500 to-violet-600 shadow-violet-500/30'
                                }`}>
                                    <span className="text-2xl text-white">{journey.icon}</span>
                                </div>
                                <h3 className="text-xl font-black text-slate-900 mb-3">{journey.title}</h3>
                                <p className="text-sm text-slate-600 leading-relaxed mb-6">{journey.description}</p>
                                <button 
                                    type="button" 
                                    onClick={() => navigate(journey.href)}
                                    className={`inline-flex items-center gap-2 text-sm font-bold transition-colors ${
                                        journey.tone === 'indigo' ? 'text-indigo-600 hover:text-indigo-700' :
                                        journey.tone === 'emerald' ? 'text-emerald-600 hover:text-emerald-700' :
                                        'text-violet-600 hover:text-violet-700'
                                    }`}
                                >
                                    {journey.action}
                                    <span aria-hidden="true">→</span>
                                </button>
                            </article>
                        ))}
                    </div>

                    {/* Footer Note */}
                    <div className="rounded-2xl bg-gradient-to-br from-indigo-50 to-indigo-100/50 border-2 border-indigo-200 p-6 flex flex-col md:flex-row md:items-center gap-4 shadow-lg">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center flex-shrink-0 shadow-md">
                            <span className="text-xl">✦</span>
                        </div>
                        <div className="flex-1">
                            <strong className="text-sm font-black text-slate-900 block mb-1">Keep your profile current</strong>
                            <p className="text-xs text-slate-700 leading-relaxed">Your latest resume and academic details help NIPUNIQ present a clearer picture of your readiness.</p>
                        </div>
                        <button 
                            type="button" 
                            onClick={() => navigate('/portfolio/profile')}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white font-bold text-sm shadow-lg transition-all whitespace-nowrap"
                        >
                            Review Profile
                            <span aria-hidden="true">→</span>
                        </button>
                    </div>
                </div>
            </div>
        </StudentModeLayout>
    );
}
