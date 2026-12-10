/**
 * StudentLayout — wraps student-facing pages with the persistent left sidebar.
 *
 * Usage:
 *   <StudentLayout>
 *     <YourPage />
 *   </StudentLayout>
 *
 * The sidebar handles its own sticky positioning.
 * The main area scrolls independently.
 */
import StudentSidebar from './StudentSidebar';

export default function StudentLayout({ children }) {
    return (
        <div className="app-canvas flex min-h-screen">
            <StudentSidebar />
            <main className="min-w-0 flex-1 overflow-x-hidden">
                {children}
            </main>
        </div>
    );
}
