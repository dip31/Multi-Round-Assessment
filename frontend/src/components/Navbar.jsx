import { useState } from 'react';
import { Bell, ChevronDown, LogOut, UserRound } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';

export default function Navbar({ onLogout, rightContent, position = 'fixed' }) {
    const navigate = useNavigate();
    const [profileOpen, setProfileOpen] = useState(false);
    const navPositionClass = position === 'sticky' ? 'sticky' : position === 'relative' ? 'relative' : 'fixed';

    const getStoredUser = () => {
        try {
            const raw = localStorage.getItem('user');
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    };

    const user = getStoredUser();
    const displayName = user?.name || user?.full_name || localStorage.getItem('user_name') || 'User';
    const role = user?.role || 'student';
    const handleLogout = () => {
        ['access_token', 'user', 'user_name', 'full_name', 'user_email', 'email'].forEach((key) => localStorage.removeItem(key));
        if (onLogout) onLogout();
        navigate('/login');
    };
    const dashboardLink = role === 'faculty' ? '/faculty/dashboard' : role === 'tpo' ? '/tpo/dashboard' : role === 'admin' ? '/admin/dashboard' : '/dashboard';

    return (
        <nav className={`${navPositionClass} top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 font-['Inter'] shadow-[0_1px_0_rgba(15,23,42,0.03)]`}>
            <div className="flex min-h-[4.25rem] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
                <div className="flex min-w-0 items-center gap-4 lg:gap-8">
                    <Link to={dashboardLink} className="group flex items-center gap-2.5">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-xs font-black tracking-tight text-white shadow-sm group-hover:bg-indigo-700">E5</div>
                        <span className="hidden text-lg font-bold tracking-tight text-slate-950 group-hover:text-indigo-600 sm:inline">EDI-5</span>
                    </Link>
                    <span className="hidden rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-indigo-700 sm:inline-flex">{role === 'tpo' ? 'TPO' : role}</span>
                    <div className="hidden items-center gap-1 text-sm font-medium text-slate-500 md:flex">
                        <Link to={dashboardLink} className="rounded-lg px-2.5 py-2 hover:bg-indigo-50 hover:text-indigo-700">{role === 'faculty' ? 'Faculty portal' : role === 'tpo' ? 'TPO portal' : role === 'admin' ? 'Admin console' : 'Dashboard'}</Link>
                        {role === 'student' && <><Link to="/portfolio" className="rounded-lg px-2.5 py-2 hover:bg-indigo-50 hover:text-indigo-700">Portfolio</Link><Link to="/analytics" className="rounded-lg px-2.5 py-2 hover:bg-indigo-50 hover:text-indigo-700">Analytics</Link></>}
                    </div>
                </div>
                <div className="flex items-center gap-2 sm:gap-3">
                    {rightContent}
                    <button type="button" className="relative hidden h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-900 sm:flex" aria-label="Notifications"><Bell size={18} strokeWidth={1.8} /></button>
                    <div className="relative">
                        <button type="button" onClick={() => setProfileOpen((open) => !open)} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-left text-xs font-semibold text-slate-700 hover:border-indigo-200 hover:bg-indigo-50/50 sm:px-2.5" aria-expanded={profileOpen} aria-haspopup="menu">
                            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-sm font-bold text-indigo-700">{displayName.charAt(0).toUpperCase()}</span>
                            <span className="hidden max-w-28 truncate md:inline">{displayName}</span>
                            <ChevronDown size={14} className={`hidden text-slate-400 transition-transform md:block ${profileOpen ? 'rotate-180' : ''}`} />
                        </button>
                        {profileOpen && <div className="absolute right-0 top-[calc(100%+0.5rem)] z-50 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl" role="menu">
                            <div className="border-b border-slate-100 px-3 py-2.5"><p className="truncate text-sm font-semibold text-slate-900">{displayName}</p><p className="mt-0.5 text-xs capitalize text-slate-500">{role} account</p></div>
                            <Link to="/profile" onClick={() => setProfileOpen(false)} className="mt-1 flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50 hover:text-slate-900" role="menuitem"><UserRound size={16} /> Profile</Link>
                            {onLogout && <button type="button" onClick={handleLogout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-red-50 hover:text-red-700" role="menuitem"><LogOut size={16} /> Sign out</button>}
                        </div>}
                    </div>
                </div>
            </div>
        </nav>
    );
}
