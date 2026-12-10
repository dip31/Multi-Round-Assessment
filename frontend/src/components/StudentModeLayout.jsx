/**
 * StudentModeLayout — wraps student pages with the mode-aware sidebar and minimal header.
 * 
 * The sidebar changes based on the current mode (Practice/Portfolio/Mock Drive).
 * The header only contains branding and user profile, no primary navigation.
 */
import StudentModeSidebar from './StudentModeSidebar';

export default function StudentModeLayout({ children }) {
    return (
        <div className="student-app-shell app-canvas flex min-h-screen">
            <StudentModeSidebar />
            <main className="flex-1 min-w-0 overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
