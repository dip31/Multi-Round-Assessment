import { createElement, useState } from 'react';
import { BarChart3, ClipboardCheck, FileSearch, LayoutDashboard, Menu, ShieldCheck, UsersRound, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

const NAV_ITEMS = [
    { to: '/admin/dashboard', label: 'Analytics overview', icon: LayoutDashboard },
    { to: '/admin/analytics', label: 'Candidate reports', icon: BarChart3 },
    { to: '/admin/review', label: 'Question review', icon: ClipboardCheck },
    { to: '/admin/pools', label: 'Question pools', icon: FileSearch },
    { to: '/admin/proctoring', label: 'Proctoring monitor', icon: ShieldCheck },
    { to: '/admin/interviewers', label: 'Interviewer management', icon: UsersRound },
];

function Sidebar({ onNavigate }) {
    const { logout } = useAuth();
    const navigate = useNavigate();
    const signOut = () => {
        logout();
        navigate('/admin/login');
    };
    return (
        <div className="flex h-full flex-col">
            <div className="border-b border-slate-200 px-5 py-5">
                <div className="flex items-center gap-3">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-xs font-black text-white shadow-sm">E5</div>
                    <div><p className="text-sm font-bold tracking-tight text-slate-950">EDI-5</p><p className="text-[11px] font-medium text-slate-500">Admin console</p></div>
                </div>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-5" aria-label="Admin navigation">
                <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">Workspace</p>
                {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                    <NavLink key={to} to={to} onClick={onNavigate} className={({ isActive }) => `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${isActive ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'}`}>
                        {createElement(Icon, { size: 18, strokeWidth: 1.8, className: 'text-slate-400 group-hover:text-slate-600' })}<span>{label}</span>
                    </NavLink>
                ))}
            </nav>
            <div className="border-t border-slate-200 px-3 py-4">
                <button onClick={signOut} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-slate-500 hover:bg-red-50 hover:text-red-700"><span className="text-base">↪</span> Sign out</button>
            </div>
        </div>
    );
}

export default function AdminLayout({ children }) {
    const [mobileOpen, setMobileOpen] = useState(false);
    const closeMobile = () => setMobileOpen(false);
    return (
        <div className="min-h-screen bg-slate-50 text-slate-900">
            <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:block"><Sidebar /></aside>
            <button type="button" onClick={() => setMobileOpen(true)} className="fixed left-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm lg:hidden" aria-label="Open admin navigation"><Menu size={18} /></button>
            {mobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/30 lg:hidden" onClick={closeMobile} aria-hidden="true" />}
            <aside className={`fixed inset-y-0 left-0 z-50 w-72 border-r border-slate-200 bg-white shadow-xl transition-transform lg:hidden ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}`} aria-label="Admin navigation">
                <div className="flex justify-end p-3"><button type="button" onClick={closeMobile} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close admin navigation"><X size={18} /></button></div>
                <Sidebar onNavigate={closeMobile} />
            </aside>
            <main className="min-h-screen lg:pl-64"><div className="mx-auto max-w-[1440px] p-4 pt-20 sm:p-6 sm:pt-20 lg:p-8">{children}</div></main>
        </div>
    );
}
