import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { useSession } from '../hooks/useSession';
import { useState, useEffect } from 'react';

export default function Instructions() {
    const navigate = useNavigate();
    const { startSession } = useSession();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [userName, setUserName] = useState('User');

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            try {
                const user = JSON.parse(storedUser);
                setUserName(user.full_name || user.name || 'User');
        } catch {
                setUserName('User');
            }
        }
    }, []);

    const handleStartAssessment = async () => {
        setLoading(true);
        setError('');
        try {
            await startSession();
            navigate('/aptitude');
        } catch (err) {
            if (err.response?.status === 409) {
                // If they have an active session, just let them back in
                navigate('/aptitude');
            } else {
                setError('Failed to initialize the assessment. Please check your connection and try again.');
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="assessment-entry min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30 text-on-surface font-body selection:bg-primary/30 antialiased">
            <Navbar 
                rightContent={
                    <button onClick={() => navigate('/profile')} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-r from-primary to-secondary flex items-center justify-center text-white font-bold text-sm shadow-lg">
                            {userName?.charAt(0) || 'U'}
                        </div>
                    </button>
                }
            />
            
            <main className="assessment-entry-main mx-auto max-w-5xl px-6 py-12 mt-12">
                <div className="assessment-entry-intro mb-8 text-center">
                    <div className="inline-block px-4 py-1.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-wider mb-4 border border-indigo-200">
                        Before you begin
                    </div>
                    <h1 className="text-4xl font-black tracking-tight text-slate-900 mb-3">Assessment Instructions</h1>
                    <p className="text-base text-slate-600 max-w-2xl mx-auto">
                        A focused technical aptitude evaluation powered by adaptive AI
                    </p>
                </div>
                <div className="bg-white border-2 border-slate-200 rounded-3xl overflow-hidden shadow-2xl">
                    
                    {/* Header */}
                    <div className="border-b-2 border-slate-200 bg-gradient-to-r from-indigo-600 to-violet-600 px-8 py-10 relative overflow-hidden">
                        <div className="absolute inset-0 bg-gradient-to-t from-black/10 to-transparent"></div>
                        <div className="relative z-10">
                            <h2 className="text-2xl font-black tracking-tight text-white mb-2">
                                Read Carefully Before Starting
                            </h2>
                            <p className="text-base text-white/90">
                                Understanding these guidelines ensures optimal performance
                            </p>
                        </div>
                    </div>

                    {/* Content */}
                    <div className="px-8 py-10">
                        <div className="space-y-10"
>
                            
                            {/* Section 1: format */}
                            <section>
                                <h2 className="mb-5 flex items-center text-xl font-headline font-bold text-on-surface">
                                    <span className="mr-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-600 text-white shadow-lg text-xl">
                                        ⏱️
                                    </span>
                                    Test Format
                                </h2>
                                <ul className="ml-16 list-outside list-disc space-y-3 text-sm text-slate-700 marker:text-indigo-400 leading-relaxed">
                                    <li>The assessment consists of exactly <strong className="text-slate-900">10 algorithmic and logical reasoning questions</strong>.</li>
                                    <li>The total accumulated time limit for the entire section is <strong className="text-slate-900">30 minutes</strong>.</li>
                                    <li>There is <strong className="text-emerald-700">NO negative marking</strong> for incorrect answers. Attempt all questions.</li>
                                </ul>
                            </section>

                            {/* Section 2: Adaptive Engine */}
                            <section>
                                <h2 className="mb-5 flex items-center text-xl font-headline font-bold text-on-surface">
                                    <span className="mr-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-lg text-xl">
                                        🧠
                                    </span>
                                    Adaptive AI Engine
                                </h2>
                                <ul className="ml-16 list-outside list-disc space-y-3 text-sm text-slate-700 marker:text-violet-400 leading-relaxed">
                                    <li>This test is powered by a <strong className="text-slate-900">Reinforcement Learning engine</strong>.</li>
                                    <li>Your subsequent question difficulty will algorithmically adjust based on your current accuracy and speed streaks.</li>
                                    <li><strong className="text-slate-900">Sequential Lock:</strong> You cannot skip a question and return to it later. Once an answer is submitted, the AI generates the next state and you cannot go backward.</li>
                                </ul>
                            </section>

                            {/* Section 3: Proctoring Rules */}
                            <section>
                                <h2 className="mb-5 flex items-center text-xl font-headline font-bold text-on-surface">
                                    <span className="mr-4 flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-lg text-xl">
                                        🛡️
                                    </span>
                                    Proctoring Environment
                                </h2>
                                <div className="ml-16 rounded-2xl border-2 border-red-200 bg-gradient-to-br from-red-50 to-rose-50 p-6 shadow-lg">
                                    <p className="mb-4 text-base font-bold text-slate-900">
                                        Strict anti-cheat protocols are active:
                                    </p>
                                    <ul className="list-inside list-disc space-y-3 text-sm text-slate-700 marker:text-red-500 leading-relaxed">
                                        <li>You must grant <strong className="text-slate-900">Camera permissions</strong> to begin the exam.</li>
                                        <li>The platform will enforce a <strong className="text-slate-900">Full-Screen lock</strong>. Escaping full-screen is a recorded violation.</li>
                                        <li><strong className="text-slate-900">Tab-switching is monitored</strong>. Leaving the test window will immediately flag your attempt.</li>
                                        <li>Refreshing the page will result in a hard penalty flag.</li>
                                    </ul>
                                </div>
                            </section>

                        </div>

                        {/* Error state */}
                        {error && (
                            <div className="mt-8 rounded-2xl border-2 border-red-200 bg-red-50 p-5 text-sm text-red-700 font-semibold">
                                {error}
                            </div>
                        )}

                        {/* Action Builder */}
                        <div className="mt-12 border-t-2 border-slate-200 pt-8 flex items-center justify-between">
                            <button
                                onClick={() => navigate('/home')}
                                className="rounded-xl px-6 py-3 text-sm font-bold text-slate-600 transition hover:text-slate-900 hover:bg-slate-100"
                            >
                                ← Back to Home
                            </button>
                            
                            <button
                                onClick={handleStartAssessment}
                                disabled={loading}
                                className="inline-flex items-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 text-white px-8 py-3.5 text-sm font-bold shadow-xl shadow-indigo-500/30 transition hover:shadow-2xl hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed rounded-xl"
                            >
                                {loading ? (
                                    <>
                                        <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                                        </svg>
                                        Initializing Engine...
                                    </>
                                ) : (
                                    <>
                                        I Understand, Begin Assessment
                                        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                                        </svg>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}
