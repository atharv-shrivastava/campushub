import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { WorkspaceShell } from './components/WorkspaceShell';
import { WelcomePage } from './pages/WelcomePage';
import { StudentHome } from './pages/student/StudentHome';
import { StudentAcademics } from './pages/student/StudentAcademics';
import { StudentCampus } from './pages/student/StudentCampus';
import { StudentDiscover } from './pages/student/StudentDiscover';
import { StudentProfile } from './pages/student/StudentProfile';
import { ClubWorkspace } from './pages/club/ClubWorkspace';
import { BusinessWorkspace } from './pages/business/BusinessWorkspace';
import { AdminWorkspace } from './pages/admin/AdminWorkspace';
import type { UserRole } from './types';

function RoleRoute({ role, children }: { role: UserRole; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FCF9F4] text-sm font-bold text-[#51607A]">
        Loading CampusHub workspace...
      </div>
    );
  }
  if (!user) return <Navigate to="/" replace />;
  if (user.role !== role) {
    if (user.role === 'STUDENT') return <Navigate to="/student/home" replace />;
    if (user.role === 'CLUB') return <Navigate to="/club/overview" replace />;
    if (user.role === 'BUSINESS') return <Navigate to="/business/overview" replace />;
    return <Navigate to="/admin/moderation" replace />;
  }
  return <WorkspaceShell>{children}</WorkspaceShell>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<WelcomePage />} />

          {/* Student Workspace */}
          <Route path="/student/home" element={<RoleRoute role="STUDENT"><StudentHome /></RoleRoute>} />
          <Route path="/student/academics" element={<RoleRoute role="STUDENT"><StudentAcademics /></RoleRoute>} />
          <Route path="/student/campus" element={<RoleRoute role="STUDENT"><StudentCampus /></RoleRoute>} />
          <Route path="/student/discover" element={<RoleRoute role="STUDENT"><StudentDiscover /></RoleRoute>} />
          <Route path="/student/profile" element={<RoleRoute role="STUDENT"><StudentProfile /></RoleRoute>} />

          {/* Club Workspace */}
          <Route path="/club/overview" element={<RoleRoute role="CLUB"><ClubWorkspace section="overview" /></RoleRoute>} />
          <Route path="/club/events" element={<RoleRoute role="CLUB"><ClubWorkspace section="events" /></RoleRoute>} />
          <Route path="/club/posts" element={<RoleRoute role="CLUB"><ClubWorkspace section="posts" /></RoleRoute>} />
          <Route path="/club/members" element={<RoleRoute role="CLUB"><ClubWorkspace section="members" /></RoleRoute>} />
          <Route path="/club/profile" element={<RoleRoute role="CLUB"><ClubWorkspace section="profile" /></RoleRoute>} />

          {/* Business Workspace */}
          <Route path="/business/overview" element={<RoleRoute role="BUSINESS"><BusinessWorkspace section="overview" /></RoleRoute>} />
          <Route path="/business/listing" element={<RoleRoute role="BUSINESS"><BusinessWorkspace section="listing" /></RoleRoute>} />
          <Route path="/business/promotions" element={<RoleRoute role="BUSINESS"><BusinessWorkspace section="promotions" /></RoleRoute>} />
          <Route path="/business/insights" element={<RoleRoute role="BUSINESS"><BusinessWorkspace section="insights" /></RoleRoute>} />
          <Route path="/business/profile" element={<RoleRoute role="BUSINESS"><BusinessWorkspace section="profile" /></RoleRoute>} />

          {/* Platform Admin Workspace */}
          <Route path="/admin/moderation" element={<RoleRoute role="ADMIN"><AdminWorkspace section="moderation" /></RoleRoute>} />
          <Route path="/admin/verification" element={<RoleRoute role="ADMIN"><AdminWorkspace section="verification" /></RoleRoute>} />
          <Route path="/admin/colleges" element={<RoleRoute role="ADMIN"><AdminWorkspace section="colleges" /></RoleRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
