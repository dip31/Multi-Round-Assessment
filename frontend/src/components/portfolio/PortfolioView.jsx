import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
    getPortfolio,
    updatePortfolio,
    addProject,
    deleteProject,
    addCertification,
    deleteCertification,
    addExperience,
    deleteExperience,
    addAchievement,
    deleteAchievement,
    addResearch,
    deleteResearch,
    getSharingStatus,
    updateSharingStatus,
    getAvailableMockDrives,
} from '../../services/portfolioService';
import { viewResumeFile } from '../../services/resumeService';
import {
    EditProfileModal,
    AddProjectModal,
    AddCertificationModal,
    AddExperienceModal,
    AddAchievementModal,
    AddResearchModal,
} from './PortfolioModals';

const PATH_TO_TAB = {
    '/portfolio': 'overview',
    '/portfolio/profile': 'overview',
    '/portfolio/resume': 'resumes',
    '/portfolio/projects': 'projects',
    '/portfolio/certifications': 'certifications',
    '/portfolio/experience': 'experience',
    '/portfolio/research': 'research',
    '/portfolio/skills': 'highlights',
    '/portfolio/verification': 'journey',
    '/portfolio/assessment': 'take-assessment',
};

export default function PortfolioView() {
    const navigate = useNavigate();
    const location = useLocation();

    const [portfolio, setPortfolio] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('overview');
    const [sharingStatus, setSharingStatus] = useState({ is_public: false, share_token: null, public_url: null });
    const [sharingLoading, setSharingLoading] = useState(false);
    const [mockDrives, setMockDrives] = useState([]);
    const [mockDrivesLoading, setMockDrivesLoading] = useState(false);
    const [startingDriveId, setStartingDriveId] = useState(null);

    // Map URL paths to tabs
    // Sync activeTab with URL on mount and navigation
    useEffect(() => {
        const tab = PATH_TO_TAB[location.pathname] || 'overview';
        setActiveTab(tab);
    }, [location.pathname]);

    // Modal toggles
    const [showEditProfile, setShowEditProfile] = useState(false);
    const [showAddProject, setShowAddProject] = useState(false);
    const [showAddCert, setShowAddCert] = useState(false);
    const [showAddExp, setShowAddExp] = useState(false);
    const [showAddAch, setShowAddAch] = useState(false);
    const [showAddResearch, setShowAddResearch] = useState(false);

    // Filter for skills
    const [selectedSkillCategory, setSelectedSkillCategory] = useState('All');

    const fetchPortfolioData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getPortfolio();
            setPortfolio(data);
        } catch (err) {
            console.error('Failed to load portfolio:', err);
            setError(err.response?.data?.detail || 'Unable to load your portfolio from the server. Please try again.');
        } finally {
            setLoading(false);
        }
    }, []);

    const fetchSharingStatus = useCallback(async () => {
        try {
            const data = await getSharingStatus();
            setSharingStatus(data);
        } catch (err) {
            console.error('Failed to load sharing status:', err);
        }
    }, []);

    const fetchMockDrives = useCallback(async () => {
        setMockDrivesLoading(true);
        try {
            const data = await getAvailableMockDrives();
            setMockDrives(Array.isArray(data) ? data : []);
        } catch (err) {
            console.error('Failed to load mock drives:', err);
            setMockDrives([]);
        } finally {
            setMockDrivesLoading(false);
        }
    }, []);

    const handleStartDrive = (drive) => {
        setStartingDriveId(drive.id);
        navigate(`/mock-drive/${drive.id}/briefing`);
        setTimeout(() => setStartingDriveId(null), 2000);
    };

    useEffect(() => {
        fetchPortfolioData();
        fetchSharingStatus();
        fetchMockDrives();
    }, [fetchPortfolioData, fetchSharingStatus, fetchMockDrives]);

    // Navigation handler that updates both tab and URL
    const handleTabChange = (tabId) => {
        setActiveTab(tabId);
        const tabToPath = {
            'overview': '/portfolio',
            'take-assessment': '/portfolio/assessment',
            'projects': '/portfolio/projects',
            'certifications': '/portfolio/certifications',
            'experience': '/portfolio/experience',
            'research': '/portfolio/research',
            'highlights': '/portfolio/skills',
            'journey': '/portfolio/verification',
            'resumes': '/portfolio/resume',
        };
        if (tabToPath[tabId]) {
            navigate(tabToPath[tabId]);
        }
    };

    const handleToggleSharing = async (enabled) => {
        setSharingLoading(true);
        try {
            const data = await updateSharingStatus({ enabled });
            setSharingStatus(data);
        } catch (err) {
            console.error('Failed to update sharing:', err);
            alert(err.response?.data?.detail || 'Failed to update sharing settings');
        } finally {
            setSharingLoading(false);
        }
    };

    const handleCopyPublicLink = async () => {
        if (!sharingStatus.public_url) return;
        try {
            await navigator.clipboard.writeText(sharingStatus.public_url);
            alert('Public portfolio link copied to clipboard!');
        } catch (err) {
            console.error('Failed to copy:', err);
            alert('Failed to copy link');
        }
    };

    if (loading) {
        return (
            <div className="space-y-6">
                {/* Loading Hero */}
                <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 shadow-xl animate-pulse">
                    <div className="flex items-center gap-6">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-200 to-slate-300"></div>
                        <div className="space-y-3 flex-1">
                            <div className="h-6 bg-slate-200 rounded-lg w-1/3"></div>
                            <div className="h-4 bg-slate-100 rounded w-1/2"></div>
                            <div className="h-3 bg-slate-100 rounded w-1/4"></div>
                        </div>
                    </div>
                </div>
                
                {/* Loading Stats */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="bg-white border-2 border-slate-200 rounded-2xl p-6 shadow-lg animate-pulse">
                            <div className="h-8 bg-slate-200 rounded w-1/2 mb-3"></div>
                            <div className="h-3 bg-slate-100 rounded w-3/4"></div>
                        </div>
                    ))}
                </div>
                
                {/* Loading Content */}
                <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 shadow-xl animate-pulse">
                    <div className="h-48 bg-slate-50 rounded-2xl"></div>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="bg-white border-2 border-red-200 rounded-3xl p-10 text-center shadow-2xl">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 text-white flex items-center justify-center mx-auto mb-5 shadow-lg">
                    <svg className="w-9 h-9" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-3">Unable to Load Portfolio</h3>
                <p className="text-sm text-slate-600 mb-8 max-w-md mx-auto leading-relaxed">{error}</p>
                <button
                    onClick={fetchPortfolioData}
                    className="px-6 py-3 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 text-white text-sm font-bold rounded-xl shadow-lg hover:shadow-xl transition-all"
                >
                    Retry Loading
                </button>
            </div>
        );
    }

    const {
        profile = {},
        education = [],
        about = '',
        skills = [],
        projects = [],
        certifications = [],
        experience = [],
        achievements = [],
        research = [],
        resumes = [],
        assessment_highlights = [],
        badges = [],
        learning_journey = [],
        external_profiles = {},
        completeness = { score: 0, completed_sections: [], missing_sections: [] },
    } = portfolio || {};

    const initials = (profile.name || 'Student')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();

    // Handlers
    const handleUpdateMetadata = async (payload) => {
        const updated = await updatePortfolio(payload);
        setPortfolio(updated);
    };

    const handleAddProject = async (payload) => {
        const updated = await addProject(payload);
        setPortfolio(updated);
    };

    const handleDeleteProject = async (id) => {
        if (window.confirm('Are you sure you want to remove this project?')) {
            const updated = await deleteProject(id);
            setPortfolio(updated);
        }
    };

    const handleAddCert = async (payload) => {
        const updated = await addCertification(payload);
        setPortfolio(updated);
    };

    const handleDeleteCert = async (id) => {
        if (window.confirm('Are you sure you want to remove this certification?')) {
            const updated = await deleteCertification(id);
            setPortfolio(updated);
        }
    };

    const handleAddExperience = async (payload) => {
        const updated = await addExperience(payload);
        setPortfolio(updated);
    };

    const handleDeleteExperience = async (id) => {
        if (window.confirm('Are you sure you want to remove this experience?')) {
            const updated = await deleteExperience(id);
            setPortfolio(updated);
        }
    };

    const handleAddAchievement = async (payload) => {
        const updated = await addAchievement(payload);
        setPortfolio(updated);
    };

    const handleDeleteAchievement = async (id) => {
        if (window.confirm('Are you sure you want to remove this achievement?')) {
            const updated = await deleteAchievement(id);
            setPortfolio(updated);
        }
    };

    const handleAddResearch = async (payload) => {
        const updated = await addResearch(payload);
        setPortfolio(updated);
    };

    const handleDeleteResearch = async (id) => {
        if (window.confirm('Are you sure you want to remove this publication?')) {
            const updated = await deleteResearch(id);
            setPortfolio(updated);
        }
    };

    // Filtered skills
    const skillCategories = ['All', 'Programming', 'Development', 'Core CS', 'AI/ML', 'Tools'];
    const filteredSkills =
        selectedSkillCategory === 'All'
            ? skills
            : skills.filter((s) => s.category?.toLowerCase() === selectedSkillCategory.toLowerCase());

    return (
        <div className="space-y-6 font-['Inter'] antialiased">
            {/* ── 1. PORTFOLIO HEADER CARD ── */}
            <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-indigo-100/40 via-violet-50/30 to-transparent rounded-bl-full pointer-events-none"></div>

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-start gap-4 sm:gap-6">
                        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 flex items-center justify-center text-white font-black text-2xl sm:text-3xl shadow-lg shadow-indigo-500/30 shrink-0">
                            {initials}
                        </div>
                        <div>
                            <div className="flex flex-wrap items-center gap-2 mb-2">
                                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                                    {profile.name}
                                </h1>
                                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-gradient-to-r from-emerald-500 to-emerald-600 text-white shadow-md shadow-emerald-500/30">
                                    Placement Candidate
                                </span>
                            </div>
                            <p className="text-sm sm:text-base font-bold text-indigo-700 mb-1.5">
                                {profile.target_role || 'Software Engineer'} • {profile.department}
                            </p>
                            <p className="text-xs sm:text-sm text-slate-600 font-medium">
                                Class of {profile.graduation_year || 2026} • {profile.institution}
                            </p>

                            {/* External Links Bar */}
                            <div className="flex flex-wrap items-center gap-2 mt-4 text-xs">
                                {external_profiles.github && (
                                    <a
                                        href={external_profiles.github}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold transition-all hover:shadow-md border border-slate-200"
                                    >
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z"/>
                                        </svg>
                                        GitHub ↗
                                    </a>
                                )}
                                {external_profiles.linkedin && (
                                    <a
                                        href={external_profiles.linkedin}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 font-semibold transition-all hover:shadow-md border border-sky-200"
                                    >
                                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
                                            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                                        </svg>
                                        LinkedIn ↗
                                    </a>
                                )}
                                {external_profiles.leetcode && (
                                    <a
                                        href={external_profiles.leetcode}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 font-medium transition-colors border border-amber-100"
                                    >
                                        <span>⚡</span> LeetCode ↗
                                    </a>
                                )}
                                {external_profiles.website && (
                                    <a
                                        href={external_profiles.website}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors"
                                    >
                                        <span>🌐</span> Portfolio ↗
                                    </a>
                                )}
                                <button
                                    onClick={() => setShowEditProfile(true)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-indigo-600 font-semibold transition-colors"
                                >
                                    ✎ Edit Links & Summary
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Completeness Mini Badge & Quick Actions */}
                    <div className="flex flex-row md:flex-col items-end justify-between md:justify-center gap-3 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                        <div className="text-right">
                            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                                Portfolio Completeness
                            </span>
                            <div className="flex items-center justify-end gap-2 mt-0.5">
                                <span className="text-xl font-black text-slate-900">{completeness.score}%</span>
                                <div className="w-20 h-2 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-500 ${
                                            completeness.score >= 80
                                                ? 'bg-emerald-500'
                                                : completeness.score >= 50
                                                ? 'bg-indigo-600'
                                                : 'bg-amber-500'
                                        }`}
                                        style={{ width: `${completeness.score}%` }}
                                    ></div>
                                </div>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <button
                                onClick={() => navigate('/analytics')}
                                className="px-3.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-all"
                            >
                                View Analytics ↗
                            </button>
                            <button
                                onClick={() => navigate('/profile')}
                                className="px-3.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition-all"
                            >
                                Academic Profile ↗
                            </button>
                            {/* Portfolio Sharing Controls */}
                            <div className="flex items-center gap-2 ml-2 md:ml-4 pt-2 md:pt-0 border-l md:border-l-0 border-t md:border-t-0 border-slate-200">
                                {sharingStatus.is_public ? (
                                    <>
                                        <button
                                            onClick={handleCopyPublicLink}
                                            disabled={!sharingStatus.public_url}
                                            className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold rounded-xl border border-emerald-200 transition-all flex items-center gap-1"
                                            title="Copy public portfolio link"
                                        >
                                            [Link] Copy Link
                                        </button>
                                        <button
                                            onClick={() => handleToggleSharing(false)}
                                            disabled={sharingLoading}
                                            className="px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold rounded-xl border border-rose-200 transition-all flex items-center gap-1"
                                            title="Disable public sharing"
                                        >
                                            [Lock] Disable
                                        </button>
                                    </>
                                ) : (
                                    <button
                                        onClick={() => handleToggleSharing(true)}
                                        disabled={sharingLoading}
                                        className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-xl border border-indigo-200 transition-all flex items-center gap-1"
                                        title="Enable public sharing"
                                    >
                                        {sharingLoading ? '[Loading]' : '[Link]'} Enable Sharing
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Scorecard Metric Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6 pt-6 border-t-2 border-slate-200">
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                            College CGPA
                        </span>
                        <div className="flex items-baseline gap-1.5">
                            <span className="text-3xl font-black text-slate-900">
                                {profile.cgpa !== undefined && profile.cgpa !== null
                                    ? Number(profile.cgpa).toFixed(2)
                                    : '0.00'}
                            </span>
                            <span className="text-xs text-slate-500 font-semibold">/ 10.0</span>
                        </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                            Active Backlogs
                        </span>
                        <div className="flex items-baseline gap-1.5">
                            <span
                                className={`text-3xl font-black ${
                                    (profile.backlogs_count || 0) === 0 ? 'text-emerald-600' : 'text-amber-600'
                                }`}
                            >
                                {profile.backlogs_count || 0}
                            </span>
                            <span className={`text-xs font-bold ${(profile.backlogs_count || 0) === 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {(profile.backlogs_count || 0) === 0 ? 'Cleared' : 'Active'}
                            </span>
                        </div>
                    </div>
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                            Secondary (10th)
                        </span>
                        <span className="text-3xl font-black text-slate-900">
                            {profile.tenth_marks ? `${profile.tenth_marks}%` : '—'}
                        </span>
                    </div>
                    <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 hover:shadow-lg transition-shadow">
                        <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block mb-2">
                            Hr. Secondary (12th)
                        </span>
                        <span className="text-3xl font-black text-slate-900">
                            {profile.twelfth_marks ? `${profile.twelfth_marks}%` : '—'}
                        </span>
                    </div>
                </div>
            </div>

            {/* ── 2. CORE EVIDENCE DISTINCTION EXPLAINER ── */}
            <div className="p-5 rounded-2xl bg-gradient-to-br from-indigo-50 to-indigo-100/50 border-2 border-indigo-200 flex flex-col md:flex-row md:items-center justify-between gap-4 text-xs shadow-lg">
                <div className="flex items-center gap-2.5 text-indigo-900 font-bold">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-md">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                        </svg>
                    </div>
                    <span className="text-sm">NIPUNIQ Evidence-Aware Verification:</span>
                </div>
                <div className="flex flex-wrap items-center gap-4 text-slate-700">
                    <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-slate-400"></span>
                        <strong className="text-slate-900 font-bold">Student Claim:</strong> Self-declared
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-indigo-600"></span>
                        <strong className="text-slate-900 font-bold">Assessment:</strong> Test-backed
                    </span>
                    <span className="inline-flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600"></span>
                        <strong className="text-slate-900 font-bold">Verified:</strong> Validated
                    </span>
                </div>
            </div>

            {/* ── 4. TABS NAVIGATION ── */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b-2 border-slate-200 scrollbar-none text-xs">
                {[
                    { id: 'overview', label: 'Overview & Skills' },
                    { id: 'take-assessment', label: 'Take Assessment' },
                    { id: 'projects', label: `Projects (${projects.length})` },
                    { id: 'certifications', label: `Certifications (${certifications.length})` },
                    { id: 'experience', label: `Experience (${experience.length})` },
                    { id: 'research', label: `Research & Awards (${research.length + achievements.length})` },
                    { id: 'highlights', label: 'Assessment Highlights' },
                    { id: 'journey', label: 'Learning Journey' },
                    { id: 'resumes', label: `Resumes (${resumes.length})` },
                ].map((t) => (
                    <button
                        key={t.id}
                        onClick={() => handleTabChange(t.id)}
                        className={`px-5 py-3 rounded-xl font-bold whitespace-nowrap transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/30 shadow-sm ${
                            activeTab === t.id
                                ? 'bg-gradient-to-r from-indigo-600 to-indigo-700 text-white shadow-lg shadow-indigo-500/30'
                                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 border border-slate-200'
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {/* ── TAB 1: OVERVIEW & SKILLS ── */}
            {activeTab === 'overview' && (
                <div className="space-y-6">
                    {/* About Me Section */}
                    <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 shadow-xl">
                        <div className="flex items-center justify-between mb-5">
                            <h3 className="text-base font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                                <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-sm">
                                    📝
                                </span>
                                Professional Summary
                            </h3>
                            <button
                                onClick={() => setShowEditProfile(true)}
                                className="px-4 py-2 text-xs text-white font-bold bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-700 hover:to-indigo-800 rounded-lg shadow-md transition-all"
                            >
                                ✎ Edit
                            </button>
                        </div>
                        <p className="text-sm text-slate-700 leading-relaxed bg-gradient-to-br from-slate-50 to-slate-100/50 p-6 rounded-2xl border-2 border-slate-200/70">
                            {about || 'No professional summary provided yet. Click edit to add your career focus and professional objectives.'}
                        </p>
                    </div>

                    {/* Education Card */}
                    <div className="bg-white border-2 border-slate-200 rounded-3xl p-8 shadow-xl">
                        <h3 className="text-base font-black text-slate-900 uppercase tracking-wider mb-6 flex items-center gap-2">
                            <span className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center text-sm">
                                🎓
                            </span>
                            Education Background
                        </h3>
                        <div className="space-y-4">
                            {education.map((edu, idx) => (
                                <div
                                    key={idx}
                                    className="p-5 rounded-2xl bg-gradient-to-br from-slate-50 to-slate-100/50 border-2 border-slate-200/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:shadow-lg transition-shadow"
                                >
                                    <div>
                                        <h4 className="text-base font-black text-slate-900">{edu.institution}</h4>
                                        <p className="text-xs text-indigo-600 font-semibold mt-0.5">
                                            {edu.degree} — {edu.department}
                                        </p>
                                        <p className="text-[11px] text-slate-500 mt-1">
                                            Graduation Year: {edu.graduation_year || 2026}
                                        </p>
                                    </div>
                                    <div className="text-right sm:border-l sm:border-slate-200 sm:pl-4">
                                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                                            CGPA / Percentage
                                        </span>
                                        <span className="text-lg font-black text-slate-900">
                                            {edu.cgpa ? Number(edu.cgpa).toFixed(2) : '—'} / 10.0
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Categorized Skills with Evidence Status */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                    Technical Competencies & Evidence ({skills.length})
                                </h3>
                                <p className="text-xs text-slate-500">
                                    Distinguishing student claims from assessment evidence and validated credentials
                                </p>
                            </div>

                            {/* Category Filter Pills */}
                            <div className="flex items-center gap-1 overflow-x-auto pb-1 scrollbar-none">
                                {skillCategories.map((cat) => (
                                    <button
                                        key={cat}
                                        onClick={() => setSelectedSkillCategory(cat)}
                                        className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                                            selectedSkillCategory === cat
                                                ? 'bg-slate-900 text-white'
                                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                        }`}
                                    >
                                        {cat}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {filteredSkills.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                                {filteredSkills.map((sk, idx) => (
                                    <div
                                        key={idx}
                                        className="p-3.5 rounded-2xl bg-white border border-slate-200 shadow-2xs hover:border-indigo-300 transition-all"
                                    >
                                        <div className="flex items-center justify-between mb-2">
                                            <h4 className="text-xs font-bold text-slate-900">{sk.name}</h4>
                                            <span className="text-[10px] font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                                                {sk.category}
                                            </span>
                                        </div>

                                        {/* Evidence Checklist Grid */}
                                        <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-slate-100 text-[10px]">
                                            <div className="flex items-center gap-1.5">
                                                <span
                                                    className={
                                                        sk.practice_evidence ? 'text-emerald-600 font-bold' : 'text-slate-400'
                                                    }
                                                >
                                                    {sk.practice_evidence ? '✓' : '—'}
                                                </span>
                                                <span className="text-slate-600">Practice</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span
                                                    className={
                                                        sk.project_evidence ? 'text-emerald-600 font-bold' : 'text-slate-400'
                                                    }
                                                >
                                                    {sk.project_evidence ? '✓' : '—'}
                                                </span>
                                                <span className="text-slate-600">Project</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span
                                                    className={
                                                        sk.assessment_evidence
                                                            ? 'text-indigo-600 font-bold'
                                                            : 'text-slate-400'
                                                    }
                                                >
                                                    {sk.assessment_evidence ? '✓' : '—'}
                                                </span>
                                                <span className="text-slate-600">Assessment</span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <span
                                                    className={
                                                        sk.verified ? 'text-emerald-600 font-bold' : 'text-slate-400'
                                                    }
                                                >
                                                    {sk.verified ? '✓' : 'Pending'}
                                                </span>
                                                <span className="text-slate-600">Verified</span>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500 italic py-4">No skills found in this category.</p>
                        )}
                    </div>
                </div>
            )}

            {/* ── TAKE ASSESSMENT TAB ── */}
            {activeTab === 'take-assessment' && (
                <div className="space-y-6">
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="mb-6">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-1">
                                Available Mock Drives
                            </h3>
                            <p className="text-xs text-slate-500">
                                Complete company-specific assessments to generate verified evidence for your portfolio.
                                All rounds (Aptitude, Coding, Technical Interview, HR Interview) run in sequence.
                            </p>
                        </div>

                        {mockDrivesLoading && (
                            <div className="space-y-4">
                                {[1, 2, 3].map((i) => (
                                    <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6">
                                        <div className="h-6 bg-slate-200 rounded w-1/4 mb-4"></div>
                                        <div className="h-4 bg-slate-100 rounded w-1/2 mb-2"></div>
                                        <div className="h-4 bg-slate-100 rounded w-3/4 mb-4"></div>
                                        <div className="flex items-center gap-2">
                                            <div className="h-2 bg-slate-200 rounded w-1/3"></div>
                                            <div className="h-2 bg-slate-200 rounded w-1/3"></div>
                                            <div className="h-2 bg-slate-200 rounded w-1/3"></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {!mockDrivesLoading && mockDrives.length === 0 && (
                            <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center">
                                <div className="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-4 text-2xl">
                                    🎯
                                </div>
                                <h4 className="text-sm font-bold text-slate-900 mb-2">No Mock Drives Available</h4>
                                <p className="text-xs text-slate-500 mb-4 max-w-md mx-auto">
                                    There are no published mock drives currently available for your profile. 
                                    Check back later or contact your TPO for upcoming drives.
                                </p>
                                <button
                                    onClick={fetchMockDrives}
                                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                                >
                                    Refresh
                                </button>
                            </div>
                        )}

                        {!mockDrivesLoading && mockDrives.length > 0 && (
                            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                                {mockDrives.map((drive) => {
                                    const rounds = Array.isArray(drive.selected_rounds)
                                        ? drive.selected_rounds.filter(Boolean)
                                        : drive.selected_rounds
                                        ? Object.entries(drive.selected_rounds)
                                            .filter(([, enabled]) => enabled)
                                            .map(([round]) => round)
                                        : [];

                                    const formatRoundName = (round) =>
                                        round.replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

                                    return (
                                        <article
                                            key={drive.id}
                                            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow"
                                        >
                                            <div className="mb-4 flex items-start justify-between gap-3">
                                                <div>
                                                    <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                                                        Published Mock Drive
                                                    </p>
                                                    <h4 className="mt-2 text-lg font-bold text-slate-900 line-clamp-1">
                                                        {drive.company_name}
                                                    </h4>
                                                </div>
                                                <span className="rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700 shrink-0">
                                                    Eligible
                                                </span>
                                            </div>
                                            <p className="mb-3 text-sm font-medium text-slate-700 line-clamp-1">
                                                {drive.target_role}
                                            </p>
                                            {drive.description && (
                                                <p className="mb-4 text-xs text-slate-600 line-clamp-2">{drive.description}</p>
                                            )}
                                            <div className="mb-5 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
                                                <div>Minimum CGPA: <strong>{drive.minimum_cgpa}</strong></div>
                                                <div className="mt-1">
                                                    Rounds: <strong>{rounds.length ? rounds.map(formatRoundName).join(', ') : 'Configured assessment'}</strong>
                                                </div>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleStartDrive(drive)}
                                                disabled={startingDriveId === drive.id}
                                                className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                                            >
                                                {startingDriveId === drive.id ? 'Starting…' : 'Start Mock Drive'}
                                            </button>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>

                    {/* How it works section */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4">
                            How Mock Drives Build Your Portfolio
                        </h3>
                        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                            <div className="p-4 rounded-2xl bg-indigo-50 border border-indigo-100">
                                <div className="w-10 h-10 rounded-xl bg-indigo-100 flex items-center justify-center text-xl mb-3">📝</div>
                                <h4 className="text-xs font-bold text-indigo-700 mb-1">1. Aptitude Round</h4>
                                <p className="text-[11px] text-indigo-600">MCQ questions testing quantitative, logical, and verbal ability</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-violet-50 border border-violet-100">
                                <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-xl mb-3">💻</div>
                                <h4 className="text-xs font-bold text-violet-700 mb-1">2. Coding Round</h4>
                                <p className="text-[11px] text-violet-600">Algorithmic problems with live test case validation</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-sky-50 border border-sky-100">
                                <div className="w-10 h-10 rounded-xl bg-sky-100 flex items-center justify-center text-xl mb-3">🎤</div>
                                <h4 className="text-xs font-bold text-sky-700 mb-1">3. Technical Interview</h4>
                                <p className="text-[11px] text-sky-600">AI-conducted interview with voice responses and real-time scoring</p>
                            </div>
                            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-100">
                                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center text-xl mb-3">🤝</div>
                                <h4 className="text-xs font-bold text-emerald-700 mb-1">4. HR Interview</h4>
                                <p className="text-[11px] text-emerald-600">Behavioral assessment with communication skills evaluation</p>
                            </div>
                        </div>
                        <div className="mt-6 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                            <p className="text-xs text-slate-600">
                                <strong className="text-slate-900">Results auto-populate your portfolio:</strong> 
                                Assessment scores → Evidence-backed skills • Round completion → Badges • 
                                Performance highlights → Assessment Highlights tab • Session timeline → Learning Journey
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 2: PROJECTS ── */}
            {activeTab === 'projects' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Technical Engineering Projects
                            </h3>
                            <p className="text-xs text-slate-500">Demonstrating architecture, implementation, and code repositories</p>
                        </div>
                        <button
                            onClick={() => setShowAddProject(true)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                            + Add Project
                        </button>
                    </div>

                    {projects.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {projects.map((proj) => (
                                <div
                                    key={proj.id}
                                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs hover:shadow-sm transition-all flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <h4 className="text-sm font-black text-slate-900 leading-snug">
                                                {proj.title}
                                            </h4>
                                            <span
                                                className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                                    proj.evidence_status === 'Verified'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : proj.evidence_status === 'Under Review'
                                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                }`}
                                            >
                                                {proj.evidence_status || 'Submitted'}
                                            </span>
                                        </div>

                                        {proj.problem_statement && (
                                            <div className="mb-2">
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                                    Problem Statement
                                                </span>
                                                <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                                                    {proj.problem_statement}
                                                </p>
                                            </div>
                                        )}

                                        {proj.solution && (
                                            <div className="mb-3">
                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                                                    Solution & Architecture
                                                </span>
                                                <p className="text-xs text-slate-600 line-clamp-2 mt-0.5">
                                                    {proj.solution}
                                                </p>
                                            </div>
                                        )}

                                        {/* Tech Stack */}
                                        <div className="flex flex-wrap gap-1.5 mb-4">
                                            {(proj.technologies || []).map((t, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-700"
                                                >
                                                    {t}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Footer Links & Actions */}
                                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                                        <div className="flex items-center gap-3">
                                            {proj.github_url && (
                                                <a
                                                    href={proj.github_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-indigo-600 font-bold hover:underline"
                                                >
                                                    GitHub ↗
                                                </a>
                                            )}
                                            {proj.demo_url && (
                                                <a
                                                    href={proj.demo_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-indigo-600 font-bold hover:underline"
                                                >
                                                    Live Demo ↗
                                                </a>
                                            )}
                                            {proj.docs_url && (
                                                <a
                                                    href={proj.docs_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-slate-600 hover:underline"
                                                >
                                                    Docs ↗
                                                </a>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleDeleteProject(proj.id)}
                                            className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center">
                            <p className="text-xs text-slate-600 mb-3">No projects added yet.</p>
                            <button
                                onClick={() => setShowAddProject(true)}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                + Add First Project
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 3: CERTIFICATIONS ── */}
            {activeTab === 'certifications' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Industry Certifications
                            </h3>
                            <p className="text-xs text-slate-500">Verified credentials from accredited organizations</p>
                        </div>
                        <button
                            onClick={() => setShowAddCert(true)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                            + Add Certification
                        </button>
                    </div>

                    {certifications.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {certifications.map((cert) => (
                                <div
                                    key={cert.id}
                                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <h4 className="text-sm font-black text-slate-900 leading-snug">
                                                {cert.name}
                                            </h4>
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                                                    cert.verification_status === 'Verified'
                                                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                }`}
                                            >
                                                {cert.verification_status || 'Submitted'}
                                            </span>
                                        </div>
                                        <p className="text-xs font-bold text-indigo-600 mb-1">{cert.issuer}</p>
                                        {cert.issue_date && (
                                            <p className="text-[11px] text-slate-500 mb-2">Issued: {cert.issue_date}</p>
                                        )}
                                        {cert.credential_id && (
                                            <p className="text-[11px] text-slate-600 font-mono mb-2">
                                                ID: {cert.credential_id}
                                            </p>
                                        )}

                                        <div className="flex flex-wrap gap-1 mb-3">
                                            {(cert.skills || []).map((s, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-100"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                                        {cert.credential_url ? (
                                            <a
                                                href={cert.credential_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-indigo-600 font-bold hover:underline"
                                            >
                                                Verify Credential ↗
                                            </a>
                                        ) : (
                                            <span className="text-[11px] text-slate-400">No URL provided</span>
                                        )}
                                        <button
                                            onClick={() => handleDeleteCert(cert.id)}
                                            className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center">
                            <p className="text-xs text-slate-600 mb-3">No certifications added yet.</p>
                            <button
                                onClick={() => setShowAddCert(true)}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                + Add First Certificate
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 4: EXPERIENCE ── */}
            {activeTab === 'experience' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Professional Experience & Internships
                            </h3>
                            <p className="text-xs text-slate-500">Practical organizational exposure and responsibilities</p>
                        </div>
                        <button
                            onClick={() => setShowAddExp(true)}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                            + Add Experience
                        </button>
                    </div>

                    {experience.length > 0 ? (
                        <div className="space-y-3">
                            {experience.map((exp) => (
                                <div
                                    key={exp.id}
                                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col sm:flex-row justify-between gap-4"
                                >
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="text-sm font-black text-slate-900">{exp.role}</h4>
                                            <span className="text-[10px] font-semibold bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-md">
                                                {exp.type}
                                            </span>
                                        </div>
                                        <p className="text-xs font-bold text-slate-700 mb-1">{exp.organization}</p>
                                        <p className="text-[11px] text-slate-500 mb-2">
                                            {exp.start_date || 'N/A'} — {exp.end_date || 'Present'}
                                        </p>
                                        {exp.description && (
                                            <p className="text-xs text-slate-600 mb-3">{exp.description}</p>
                                        )}

                                        <div className="flex flex-wrap gap-1">
                                            {(exp.skills || []).map((s, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-700"
                                                >
                                                    {s}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                    <div className="flex sm:flex-col justify-end items-end">
                                        <button
                                            onClick={() => handleDeleteExperience(exp.id)}
                                            className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center">
                            <p className="text-xs text-slate-600 mb-3">No professional experience added yet.</p>
                            <button
                                onClick={() => setShowAddExp(true)}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                + Add First Experience
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ── TAB 5: RESEARCH & AWARDS ── */}
            {activeTab === 'research' && (
                <div className="space-y-6">
                    {/* Research Papers Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                    Research Publications
                                </h3>
                                <p className="text-xs text-slate-500">Peer-reviewed conference or journal contributions</p>
                            </div>
                            <button
                                onClick={() => setShowAddResearch(true)}
                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                + Add Paper
                            </button>
                        </div>

                        {research.length > 0 ? (
                            <div className="space-y-3">
                                {research.map((paper) => (
                                    <div
                                        key={paper.id}
                                        className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex justify-between items-start gap-4"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 mb-1">
                                                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                                                    {paper.title}
                                                </h4>
                                                <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
                                                    {paper.status || 'Published'}
                                                </span>
                                            </div>
                                            <p className="text-xs text-slate-600 mb-1">
                                                <strong>Authors:</strong> {paper.authors} • <strong>Venue:</strong> {paper.journal}
                                            </p>
                                            {paper.doi && (
                                                <p className="text-[11px] font-mono text-slate-500 mb-2">DOI: {paper.doi}</p>
                                            )}
                                            {paper.paper_url && (
                                                <a
                                                    href={paper.paper_url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-indigo-600 font-bold hover:underline"
                                                >
                                                    Read Publication ↗
                                                </a>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleDeleteResearch(paper.id)}
                                            className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500 italic p-4 bg-slate-50 rounded-2xl border border-slate-200">
                                No research publications added.
                            </p>
                        )}
                    </div>

                    {/* Hackathons & Achievements Section */}
                    <div>
                        <div className="flex items-center justify-between mb-3">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                    Hackathons & Competitive Awards
                                </h3>
                                <p className="text-xs text-slate-500">Academic and coding contest honors</p>
                            </div>
                            <button
                                onClick={() => setShowAddAch(true)}
                                className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                + Add Achievement
                            </button>
                        </div>

                        {achievements.length > 0 ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {achievements.map((ach) => (
                                    <div
                                        key={ach.id}
                                        className="p-4 rounded-2xl bg-white border border-slate-200 shadow-xs flex justify-between items-start gap-3"
                                    >
                                        <div>
                                            <div className="flex items-center gap-1.5 mb-1">
                                                <span className="text-base">[Trophy]</span>
                                                <h4 className="text-xs sm:text-sm font-bold text-slate-900">
                                                    {ach.title}
                                                </h4>
                                            </div>
                                            <p className="text-xs font-semibold text-indigo-600">
                                                {ach.position || 'Honoree'} • {ach.organization}
                                            </p>
                                            <p className="text-[11px] text-slate-500 mt-0.5">{ach.date}</p>
                                            {ach.description && (
                                                <p className="text-xs text-slate-600 mt-1">{ach.description}</p>
                                            )}
                                        </div>
                                        <button
                                            onClick={() => handleDeleteAchievement(ach.id)}
                                            className="text-rose-500 hover:text-rose-700 text-[11px] font-semibold cursor-pointer"
                                        >
                                            Remove
                                        </button>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <p className="text-xs text-slate-500 italic p-4 bg-slate-50 rounded-2xl border border-slate-200">
                                No competition achievements added yet.
                            </p>
                        )}
                    </div>
                </div>
            )}

            {/* ── TAB 6: ASSESSMENT HIGHLIGHTS & BADGES ── */}
            {activeTab === 'highlights' && (
                <div className="space-y-6">
                    {/* NIPUNIQ Assessment Highlights */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                    NIPUNIQ Assessment Highlights
                                </h3>
                                <p className="text-xs text-slate-500">Real performance generated across NIPUNIQ assessment engines</p>
                            </div>
                            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-700 px-2.5 py-1 rounded-full border border-indigo-200">
                                Assessment Evidence Backed
                            </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5">
                            {assessment_highlights.map((h, idx) => (
                                <div
                                    key={idx}
                                    className="p-4 rounded-2xl bg-slate-50/80 border border-slate-200/70 flex flex-col justify-between"
                                >
                                    <div>
                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                                            {h.label}
                                        </span>
                                        <div className="flex items-baseline gap-1 my-1">
                                            <span className="text-2xl font-black text-slate-900">
                                                {h.best_score !== null && h.best_score !== undefined
                                                    ? `${h.best_score}%`
                                                    : h.problems_solved !== undefined && h.problems_solved > 0
                                                    ? `${h.problems_solved} Solved`
                                                    : 'Not Taken'}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[10px] text-slate-500">
                                        <span>Attempts: {h.attempts_count}</span>
                                        <span className="font-semibold text-indigo-600">⚡ Evidence</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Rule-based Badges */}
                    <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-xs">
                        <div className="mb-4">
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Institutional Competency Badges
                            </h3>
                            <p className="text-xs text-slate-500">Transparent criteria derived from system activity</p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                            {badges.map((b) => (
                                <div
                                    key={b.id}
                                    className={`p-4 rounded-2xl border transition-all flex items-start gap-3 ${
                                        b.earned
                                            ? 'bg-emerald-50/50 border-emerald-200 shadow-2xs'
                                            : 'bg-slate-50/50 border-slate-200 opacity-60'
                                    }`}
                                >
                                    <span className="text-2xl">{b.icon}</span>
                                    <div>
                                        <div className="flex items-center gap-1.5 mb-1">
                                            <h4 className="text-xs font-bold text-slate-900">{b.name}</h4>
                                            {b.earned ? (
                                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.2 rounded-sm">
                                                    Earned
                                                </span>
                                            ) : (
                                                <span className="text-[10px] font-semibold text-slate-400">Locked</span>
                                            )}
                                        </div>
                                        <p className="text-[11px] text-slate-500">{b.criteria}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {/* ── TAB 7: LEARNING JOURNEY ── */}
            {activeTab === 'journey' && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-xs">
                    <div className="mb-6">
                        <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                            Learning Journey & Milestones
                        </h3>
                        <p className="text-xs text-slate-500">Chronological timeline of assessments, credentials, and projects</p>
                    </div>

                    {learning_journey.length > 0 ? (
                        <div className="relative pl-6 border-l-2 border-indigo-200 space-y-6">
                            {learning_journey.map((item, idx) => (
                                <div key={idx} className="relative group">
                                    <div className="absolute -left-[31px] top-0.5 w-4 h-4 rounded-full bg-white border-2 border-indigo-600 group-hover:scale-125 transition-transform"></div>
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 block">
                                        {item.date}
                                    </span>
                                    <p className="text-xs sm:text-sm font-bold text-slate-900 mt-0.5">{item.event}</p>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="text-xs text-slate-500 italic py-4">No milestone activity recorded yet.</p>
                    )}
                </div>
            )}

            {/* ── TAB 8: RESUMES ── */}
            {activeTab === 'resumes' && (
                <div className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider">
                                Uploaded Resumes / CVs ({resumes.length})
                            </h3>
                            <p className="text-xs text-slate-500">Direct integration with stored resume documents</p>
                        </div>
                        <button
                            onClick={() => navigate('/profile')}
                            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                        >
                            + Upload / Manage CVs
                        </button>
                    </div>

                    {resumes.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                            {resumes.map((cv) => (
                                <div
                                    key={cv.id}
                                    className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className="text-xl">📄</span>
                                            <div>
                                                <h4 className="text-xs font-bold text-slate-900 truncate max-w-[170px]">
                                                    {cv.cv_name}
                                                </h4>
                                                <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md">
                                                    {cv.cv_type}
                                                </span>
                                            </div>
                                        </div>
                                        <p className="text-[11px] text-slate-500 mb-3">
                                            Uploaded: {cv.uploaded_at ? new Date(cv.uploaded_at).toLocaleDateString() : 'Recent'}
                                        </p>
                                    </div>

                                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                                        <button
                                            type="button"
                                            onClick={() => viewResumeFile(cv.id)}
                                            className="text-indigo-600 font-bold hover:underline cursor-pointer"
                                        >
                                            View PDF ↗
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => viewResumeFile(cv.id)}
                                            className="text-slate-600 font-semibold hover:text-slate-900 cursor-pointer"
                                        >
                                            Download
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="p-8 rounded-3xl bg-white border border-dashed border-slate-300 text-center">
                            <p className="text-xs text-slate-600 mb-3">No resumes uploaded yet.</p>
                            <button
                                onClick={() => navigate('/profile')}
                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
                            >
                                Upload First CV in Profile
                            </button>
                        </div>
                    )}
                </div>
            )}

            {/* ── MODALS ── */}
            <EditProfileModal
                isOpen={showEditProfile}
                onClose={() => setShowEditProfile(false)}
                initialData={{ about, external_profiles }}
                onSave={handleUpdateMetadata}
            />

            <AddProjectModal
                isOpen={showAddProject}
                onClose={() => setShowAddProject(false)}
                onSave={handleAddProject}
            />

            <AddCertificationModal
                isOpen={showAddCert}
                onClose={() => setShowAddCert(false)}
                onSave={handleAddCert}
            />

            <AddExperienceModal
                isOpen={showAddExp}
                onClose={() => setShowAddExp(false)}
                onSave={handleAddExperience}
            />

            <AddAchievementModal
                isOpen={showAddAch}
                onClose={() => setShowAddAch(false)}
                onSave={handleAddAchievement}
            />

            <AddResearchModal
                isOpen={showAddResearch}
                onClose={() => setShowAddResearch(false)}
                onSave={handleAddResearch}
            />
        </div>
    );
}
