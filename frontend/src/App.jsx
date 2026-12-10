import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './components/PrivateRoute';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Home from './pages/Home';
import PracticeOverview from './pages/PracticeOverview';
import PracticeAssigned from './pages/PracticeAssigned';
import MockDriveOverview from './pages/MockDriveOverview';
import MockDriveAvailable from './pages/MockDriveAvailable';
import MockDriveApplications from './pages/MockDriveApplications';
import MockDriveAssessments from './pages/MockDriveAssessments';
import MockDriveInterviews from './pages/MockDriveInterviews';
import MockDriveResults from './pages/MockDriveResults';
import MockDriveBriefing from './pages/MockDriveBriefing';
import MockDriveOrchestrator from './pages/MockDriveOrchestrator';
import MockDriveInterRound from './pages/MockDriveInterRound';
import MockDriveCompletion from './pages/MockDriveCompletion';
import Profile from './pages/Profile';
import Instructions from './pages/Instructions';
import AptitudeTest from './pages/AptitudeTest';
import ResultPage from './pages/ResultPage';
import ResumeUpload from './pages/ResumeUpload';
import HumanLikeInterview from './pages/HumanLikeInterview';
import RetellInterviewRoom from './pages/RetellInterviewRoom';
import CodingRound from './pages/CodingRound';
import CodingResultPage from './pages/CodingResultPage';
import InterviewReport from './pages/InterviewReport';
import LandingPage from './pages/LandingPage';
import Analytics from './pages/Analytics';
import PracticeResultDashboard from './pages/PracticeResultDashboard';
import PracticeSummary from './pages/PracticeSummary';
import Portfolio from './pages/Portfolio';
import PublicPortfolio from './pages/PublicPortfolio';
import AdminLogin from './pages/AdminLogin';
import AdminAnalyticsDashboard from './pages/AdminAnalyticsDashboard';
import AdminCandidateReports from './pages/AdminCandidateReports';
import AdminReview from './pages/AdminReview';
import AdminPools from './pages/AdminPools';
import AdminProctoringDashboard from './pages/AdminProctoringDashboard';
import InterviewerManagement from './pages/InterviewerManagement';
import AdminRoute from './components/AdminRoute';
import RoleRoute from './components/RoleRoute';
import FacultyDashboard from './pages/FacultyDashboard';
import TPODashboard from './pages/TPODashboard';
import TPOStudentsPage from './pages/TPOStudentsPage';
import TPOMockDrivesPage from './pages/TPOMockDrivesPage';
import TPOAnalyticsPage from './pages/TPOAnalyticsPage';
import TPOReadinessPage from './pages/TPOReadinessPage';
import { ErrorBoundary } from './components/ErrorBoundary';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route 
          path="/admin/dashboard" 
          element={
            <AdminRoute>
              <AdminAnalyticsDashboard />
            </AdminRoute>
          } 
        />
        <Route 
          path="/admin/analytics" 
          element={
            <AdminRoute>
              <AdminCandidateReports />
            </AdminRoute>
          } 
        />
        <Route 
          path="/admin/review" 
          element={
            <AdminRoute>
              <AdminReview />
            </AdminRoute>
          } 
        />
        <Route 
          path="/admin/pools"
          element={
            <AdminRoute>
              <AdminPools />
            </AdminRoute>
          }
        />
        <Route 
          path="/admin/proctoring" 
          element={
            <AdminRoute>
              <AdminProctoringDashboard />
            </AdminRoute>
          } 
        />
        <Route 
          path="/admin/interviewers" 
          element={
            <AdminRoute>
              <InterviewerManagement />
            </AdminRoute>
          } 
        />
        {/* Role-Based Dashboards */}
        {/* Redirect old /dashboard to /home */}
        <Route path="/dashboard" element={<Navigate to="/home" replace />} />
        
        {/* New Home Page */}
        <Route
          path="/home"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Home />
            </RoleRoute>
          }
        />

        {/* Practice Mode Routes */}
        <Route
          path="/practice"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/assigned"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeAssigned />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/mcq"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/technical-mcq"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/combined-mcq"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/coding"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/interview"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/result/:sessionId/:roundId"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeSummary />
            </RoleRoute>
          }
        />
        <Route
          path="/practice/result/:sessionId/:roundId"
          element={
            <RoleRoute allowedRoles={['student']}>
              <PracticeResultDashboard />
            </RoleRoute>
          }
        />

        {/* Mock Drive Routes */}
        <Route
          path="/mock-drive"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveOverview />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/:driveId/briefing"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveBriefing />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/:driveId/orchestrator"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveOrchestrator />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/:driveId/inter-round"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveInterRound />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/:driveId/completion"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveCompletion />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/available"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveAvailable />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/applications"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveApplications />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/assessments"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveAssessments />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/interviews"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveInterviews />
            </RoleRoute>
          }
        />
        <Route
          path="/mock-drive/results"
          element={
            <RoleRoute allowedRoles={['student']}>
              <MockDriveResults />
            </RoleRoute>
          }
        />

        {/* Faculty and TPO Dashboards */}
        <Route
          path="/faculty/dashboard"
          element={
            <RoleRoute allowedRoles={['faculty', 'admin']}>
              <FacultyDashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/tpo/dashboard"
          element={
            <RoleRoute allowedRoles={['tpo', 'admin']}>
              <TPODashboard />
            </RoleRoute>
          }
        />
        <Route
          path="/tpo/students"
          element={
            <RoleRoute allowedRoles={['tpo', 'admin']}>
              <TPOStudentsPage />
            </RoleRoute>
          }
        />
        <Route
          path="/tpo/mock-drives"
          element={
            <RoleRoute allowedRoles={['tpo', 'admin']}>
              <TPOMockDrivesPage />
            </RoleRoute>
          }
        />
        <Route
          path="/tpo/readiness"
          element={
            <RoleRoute allowedRoles={['tpo', 'admin']}>
              <TPOReadinessPage />
            </RoleRoute>
          }
        />
        <Route
          path="/tpo/analytics"
          element={
            <RoleRoute allowedRoles={['tpo', 'admin']}>
              <TPOAnalyticsPage />
            </RoleRoute>
          }
        />

        <Route
          path="/profile"
          element={
            <PrivateRoute>
              <Profile />
            </PrivateRoute>
          }
        />
        
        {/* Portfolio Routes - kept for backwards compatibility, will be under /portfolio/* in future */}
        <Route
          path="/portfolio"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/profile"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/resume"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/projects"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/skills"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/verification"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/certifications"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/experience"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/research"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        <Route
          path="/portfolio/assessment"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Portfolio />
            </RoleRoute>
          }
        />
        
        {/* Public Portfolio - accessible without authentication for recruiters */}
        <Route
          path="/portfolio/public/:shareToken"
          element={<PublicPortfolio />}
        />
        
        {/* Analytics - removed from primary nav, kept as route */}
        <Route
          path="/analytics"
          element={
            <PrivateRoute>
              <Analytics />
            </PrivateRoute>
          }
        />
        <Route
          path="/instructions"
          element={
            <RoleRoute allowedRoles={['student']}>
              <Instructions />
            </RoleRoute>
          }
        />
        <Route
          path="/aptitude"
          element={
            <RoleRoute allowedRoles={['student']}>
              <ErrorBoundary>
                <AptitudeTest />
              </ErrorBoundary>
            </RoleRoute>
          }
        />
        <Route
          path="/coding"
          element={
            <RoleRoute allowedRoles={['student']}>
              <CodingRound />
            </RoleRoute>
          }
        />
        <Route
          path="/coding/result"
          element={
            <RoleRoute allowedRoles={['student']}>
              <CodingResultPage />
            </RoleRoute>
          }
        />
        <Route
          path="/result"
          element={
            <RoleRoute allowedRoles={['student']}>
              <ResultPage />
            </RoleRoute>
          }
        />
        <Route
          path="/resume-upload"
          element={
            <RoleRoute allowedRoles={['student']}>
              <ResumeUpload />
            </RoleRoute>
          }
        />
        <Route
          path="/interview"
          element={
            <RoleRoute allowedRoles={['student']}>
              <HumanLikeInterview />
            </RoleRoute>
          }
        />
        <Route
          path="/interview/retell"
          element={
            <RoleRoute allowedRoles={['student']}>
              <RetellInterviewRoom />
            </RoleRoute>
          }
        />
        <Route
          path="/interview/report/:interviewId"
          element={
            <RoleRoute allowedRoles={['student', 'faculty', 'tpo', 'admin']}>
              <InterviewReport />
            </RoleRoute>
          }
        />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
