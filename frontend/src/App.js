import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Toaster } from './components/ui/sonner';
import { ThemeProvider } from './components/theme-provider';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import RegisterWithCode from './pages/RegisterWithCode';
import SuperAdmin from './pages/SuperAdmin';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import ProjectDetails from './pages/ProjectDetails';
import Notifications from './pages/Notifications';
import Notes from './pages/Notes';
import Messages from './pages/Messages';
import UsersManagement from './pages/UsersManagement';
import Backup from './pages/Backup';
import Workers from './pages/Workers';
import WorkerGroups from './pages/WorkerGroups';
import Finances from './pages/Finances';
import CompanySettings from './pages/CompanySettings';
import Reports from './pages/Reports';
import EmployeeActivityLog from './pages/EmployeeActivityLog';
import Payroll from './pages/Payroll';
import '@/App.css';

const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#F59E0B]"></div>
      </div>
    );
  }

  return user ? children : <Navigate to="/login" />;
};

const AppLayout = ({ children }) => {
  return (
    <div className="flex min-h-screen bg-background" dir="rtl">
      <Sidebar />
      <main className="flex-1 mr-64 bg-background">
        {children}
      </main>
    </div>
  );
};

function AppContent() {
  const { user } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
        <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <RegisterWithCode />} />
        <Route path="/super-admin" element={<SuperAdmin />} />

        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Dashboard />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Projects />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects/:id"
          element={
            <ProtectedRoute>
              <AppLayout>
                <ProjectDetails />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/projects/:projectId/groups"
          element={
            <ProtectedRoute>
              <AppLayout>
                <WorkerGroups />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Notifications />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/notes"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Notes />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/workers"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Workers />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/finances"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Finances />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/payroll"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Payroll />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/settings/company"
          element={
            <ProtectedRoute>
              <AppLayout>
                <CompanySettings />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reports"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Reports />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Messages />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <AppLayout>
                <UsersManagement />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/backup"
          element={
            <ProtectedRoute>
              <AppLayout>
                <Backup />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/activity-log"
          element={
            <ProtectedRoute>
              <AppLayout>
                <EmployeeActivityLog />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<Navigate to="/dashboard" />} />
        <Route path="*" element={<Navigate to="/dashboard" />} />
      </Routes>
      <Toaster position="top-center" dir="rtl" />
    </BrowserRouter>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
