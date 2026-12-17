import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { PrintProvider } from './context/PrintContext'

import { IconSprite } from './components/Icon'
import ProtectedRoute from './components/ProtectedRoute'

import DashboardLayout from './layout/DashboardLayout'
<<<<<<< Updated upstream
=======
import MentorLayout from './layout/MentorLayout'
import SuperAdminLayout from './layout/SuperAdminLayout'
import OrganizationAdminLayout from './layout/OrganizationAdminLayout'
>>>>>>> Stashed changes

import Login from './pages/Login'
import SignedOut from './pages/SignedOut'
import Verify from './pages/Verify'

import Overview from './pages/Overview'
import VirtualId from './pages/VirtualId'
import Tasks from './pages/Tasks'
import Attendance from './pages/Attendance'
import AiScore from './pages/AiScore'
import Certificate from './pages/Certificate'

<<<<<<< Updated upstream
=======
import SuperAdminDashboard from './pages/SuperAdminDashboard'
import OrganizationAdminDashboard from './pages/OrganizationAdminDashboard'
import OrganizationInternships from './pages/OrganizationInternships'
import OrganizationApplications from './pages/OrganizationApplications'
import OrganizationActiveApplicants from './pages/OrganizationActiveApplicants'

import {
  OrganizationsPage,
  UsersPage,
  ReportsPage,
  SettingsPage,
  AuditPage,
} from './pages/SuperAdminPages'

import PublicHome, {
  AboutPage,
  ApplyPage,
  CompaniesPage,
  DomainsPage,
  PublicListings,
} from './pages/PublicSite'

import './public.css'
import './public-responsive.css'
import './public-polish.css'
import './public-catalog.css'
import './organization-admin.css'

import MentorOverview from './pages/mentor/MentorOverview'
import MentorInterns from './pages/mentor/MentorInterns'
import MentorInternDetail from './pages/mentor/MentorInternDetail'
import MentorAssignTask from './pages/mentor/MentorAssignTask'
import MentorTasks from './pages/mentor/MentorTasks'
import MentorReviews from './pages/mentor/MentorReviews'
import MentorAttendance from './pages/mentor/MentorAttendance'
import MentorPerformance from './pages/mentor/MentorPerformance'

>>>>>>> Stashed changes
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <PrintProvider>

            <IconSprite />

            <Routes>
              <Route path="/login" element={<Login />} />

              <Route path="/signed-out" element={<SignedOut />} />

              <Route path="/verify/:number" element={<Verify />} />

              {/* Super Admin Dashboard */}

              <Route
                path="/admin"
                element={
                  <ProtectedRoute allowedRoles={['SUPER_ADMIN']}>
                    <SuperAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<SuperAdminDashboard />} />

                <Route
                  path="organizations"
                  element={<OrganizationsPage />}
                />

                <Route path="users" element={<UsersPage />} />

                <Route path="reports" element={<ReportsPage />} />

                <Route path="settings" element={<SettingsPage />} />

                <Route path="audit" element={<AuditPage />} />
              </Route>

              <Route
                path="/admin/organization"
                element={
                  <ProtectedRoute allowedRoles={['ORG_ADMIN']}>
                    <OrganizationAdminLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<OrganizationAdminDashboard />} />
                <Route path="internships" element={<OrganizationInternships />} />
                <Route path="applications" element={<OrganizationApplications />} />
                <Route path="active-applicants" element={<OrganizationActiveApplicants />} />
              </Route>

              {/* Candidate / Intern Dashboard */}

              {/* Existing Intern Dashboard */}
              <Route
                path="/intern"
                element={
                  <ProtectedRoute allowedRoles={['CANDIDATE']}>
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

              <Route path="*" element={<Navigate to="/intern" replace />} />
            </Routes>

          </PrintProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}