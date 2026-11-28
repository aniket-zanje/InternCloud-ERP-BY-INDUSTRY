import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { PrintProvider } from './context/PrintContext'
import { IconSprite } from './components/Icon'
import ProtectedRoute from './components/ProtectedRoute'
import DashboardLayout from './layout/DashboardLayout'

import Login from './pages/Login'
import SignedOut from './pages/SignedOut'
import Verify from './pages/Verify'
import Overview from './pages/Overview'
import VirtualId from './pages/VirtualId'
import Tasks from './pages/Tasks'
import Attendance from './pages/Attendance'
import AiScore from './pages/AiScore'
import Certificate from './pages/Certificate'
import SuperAdminLayout from './layout/SuperAdminLayout'
import SuperAdminDashboard from './pages/SuperAdminDashboard'
import { OrganizationsPage, UsersPage, ReportsPage, SettingsPage, AuditPage } from './pages/SuperAdminPages'
import PublicHome, { AboutPage, ApplyPage, CompaniesPage, DomainsPage, PublicListings } from './pages/PublicSite'
import './public.css'
import './public-responsive.css'
import './public-polish.css'
import './public-catalog.css'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <PrintProvider>
            <IconSprite />
            <Routes>
              <Route path="/" element={<PublicHome />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/companies" element={<CompaniesPage />} />
              <Route path="/domains" element={<DomainsPage />} />
              <Route path="/internships" element={<PublicListings />} />
              <Route path="/internships/trending" element={<PublicListings />} />
              <Route path="/internships/domain/:domainSlug" element={<PublicListings />} />
              <Route path="/companies/:companyCode" element={<PublicListings />} />
              <Route path="/apply/:openingId" element={<ProtectedRoute allowedRoles={['CANDIDATE']}><ApplyPage /></ProtectedRoute>} />
              <Route path="/login" element={<Login />} />
              <Route path="/signed-out" element={<SignedOut />} />
              <Route path="/verify/:number" element={<Verify />} />

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SuperAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<SuperAdminDashboard />} />
                <Route path="organizations" element={<OrganizationsPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="audit" element={<AuditPage />} />
                <Route path="organization" element={<OrganizationsPage />} />
              </Route>

              <Route
                path="/intern"
                element={
                  <ProtectedRoute>
                    <DashboardLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<Overview />} />
                <Route path="virtual-id" element={<VirtualId />} />
                <Route path="tasks" element={<Tasks />} />
                <Route path="attendance" element={<Attendance />} />
                <Route path="score" element={<AiScore />} />
                <Route path="certificate" element={<Certificate />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </PrintProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
