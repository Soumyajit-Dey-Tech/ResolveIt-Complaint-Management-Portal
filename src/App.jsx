import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './components/DashboardLayout';

import { lazy, Suspense } from 'react';
const Home = lazy(() => import('./pages/Home'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const SubmitComplaint = lazy(() => import('./pages/SubmitComplaint'));
const TrackComplaint = lazy(() => import('./pages/TrackComplaint'));
const ComplaintDetail = lazy(() => import('./pages/ComplaintDetail'));
const UserDashboard = lazy(() => import('./pages/UserDashboard'));
const AuthorityDashboard = lazy(() => import('./pages/AuthorityDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Help = lazy(() => import('./pages/Help'));
const Profile = lazy(() => import('./pages/Profile'));
const Settings = lazy(() => import('./pages/Settings'));
const AuditLogs = lazy(() => import('./pages/AuditLogs'));
const Tags = lazy(() => import('./pages/Tags'));
const Webhooks = lazy(() => import('./pages/Webhooks'));
const Satisfaction = lazy(() => import('./pages/Satisfaction'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const ApiDocs = lazy(() => import('./pages/ApiDocs'));
const Announcements = lazy(() => import('./pages/Announcements'));
const FaqAdmin = lazy(() => import('./pages/FaqAdmin'));
import Chatbot from './components/Chatbot';
import PageTransition from './components/PageTransition';

function PublicLayout({ children }) {
  return (
    <>
      <Navbar />
      <main>{children}</main>
      <Footer />
    </>
  );
}

function DashboardRedirect() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'admin') return <Navigate to="/admin" replace />;
  if (user.role === 'authority') return <Navigate to="/authority" replace />;
  return <Navigate to="/user-dashboard" replace />;
}

const userNav = [{ title: 'Menu', items: [
  { to: '/user-dashboard', label: 'Dashboard', end: true },
  { to: '/submit', label: 'Submit Complaint' },
  { to: '/track', label: 'Track Complaints' },
  { to: '/notifications', label: 'Notifications' },
] }];

const authNav = [{ title: 'Menu', items: [
  { to: '/authority', label: 'Dashboard', end: true },
  { to: '/track', label: 'All Complaints' },
  { to: '/notifications', label: 'Notifications' },
] }];

const adminNav = [{ title: 'Menu', items: [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/track', label: 'All Complaints' },
  { to: '/tags', label: 'Tags' },
  { to: '/webhooks', label: 'Webhooks' },
  { to: '/satisfaction', label: 'Satisfaction' },
  { to: '/audit-logs', label: 'Audit Logs' },
  { to: '/settings', label: 'Settings' },
  { to: '/announcements', label: 'Announcements' },
  { to: '/faq-admin', label: 'FAQ Admin' },
  { to: '/api-docs', label: 'API Docs' },
  { to: '/notifications', label: 'Notifications' },
] }];

export default function App() {
  return (
    <>
    <Chatbot />
    <PageTransition>
    <Suspense fallback={<div className="container" style={{ padding: 48, textAlign: 'center' }}><span className="spinner" /></div>}>
    <Routes>
      {/* Public */}
      <Route path="/" element={<PublicLayout><Home /></PublicLayout>} />
      <Route path="/login" element={<PublicLayout><Login /></PublicLayout>} />
      <Route path="/register" element={<PublicLayout><Register /></PublicLayout>} />
      <Route path="/submit" element={<PublicLayout><ProtectedRoute><SubmitComplaint /></ProtectedRoute></PublicLayout>} />
      <Route path="/track" element={<PublicLayout><ProtectedRoute><TrackComplaint /></ProtectedRoute></PublicLayout>} />
      <Route path="/complaints/:id" element={<PublicLayout><ProtectedRoute><ComplaintDetail /></ProtectedRoute></PublicLayout>} />

      {/* Dashboard redirect */}
      <Route path="/dashboard" element={<DashboardRedirect />} />

      {/* User dashboard */}
      <Route path="/user-dashboard" element={<ProtectedRoute roles={['user']}><DashboardLayout navItems={userNav} /></ProtectedRoute>}>
        <Route index element={<UserDashboard />} />
      </Route>

      {/* Authority */}
      <Route path="/authority" element={<ProtectedRoute roles={['authority']}><DashboardLayout navItems={authNav} /></ProtectedRoute>}>
        <Route index element={<AuthorityDashboard />} />
      </Route>

      {/* Admin */}
      <Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout navItems={adminNav} /></ProtectedRoute>}>
        <Route index element={<AdminDashboard />} />
      </Route>

      {/* Notifications (shared, protected) */}
      <Route path="/notifications" element={<PublicLayout><ProtectedRoute><Notifications /></ProtectedRoute></PublicLayout>} />
      <Route path="/help" element={<PublicLayout><Help /></PublicLayout>} />
      <Route path="/profile" element={<PublicLayout><ProtectedRoute><Profile /></ProtectedRoute></PublicLayout>} />
      <Route path="/reset-password" element={<PublicLayout><ResetPassword /></PublicLayout>} />
      <Route path="/api-docs" element={<PublicLayout><ApiDocs /></PublicLayout>} />
      <Route path="/announcements" element={<PublicLayout><Announcements /></PublicLayout>} />
      <Route path="/faq-admin" element={<PublicLayout><ProtectedRoute roles={['admin']}><FaqAdmin /></ProtectedRoute></PublicLayout>} />
      <Route path="/settings" element={<PublicLayout><ProtectedRoute roles={['admin']}><Settings /></ProtectedRoute></PublicLayout>} />
      <Route path="/audit-logs" element={<PublicLayout><ProtectedRoute roles={['admin']}><AuditLogs /></ProtectedRoute></PublicLayout>} />
      <Route path="/tags" element={<PublicLayout><ProtectedRoute roles={['admin']}><Tags /></ProtectedRoute></PublicLayout>} />
      <Route path="/webhooks" element={<PublicLayout><ProtectedRoute roles={['admin']}><Webhooks /></ProtectedRoute></PublicLayout>} />
      <Route path="/satisfaction" element={<PublicLayout><ProtectedRoute roles={['admin']}><Satisfaction /></ProtectedRoute></PublicLayout>} />

      <Route path="*" element={<PublicLayout><div className="container" style={{ padding: 64, textAlign: 'center' }}><h1>404</h1><p>Page not found.</p></div></PublicLayout>} />
    </Routes>
    </Suspense>
    </PageTransition>
    </>
  );
}