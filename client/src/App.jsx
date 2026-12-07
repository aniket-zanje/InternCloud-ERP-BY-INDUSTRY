import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'

import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import { PrintProvider } from './context/PrintContext'

import { IconSprite } from './components/Icon'
import ProtectedRoute from './components/ProtectedRoute'

import DashboardLayout from './layout/DashboardLayout'
import MentorLayout from './layout/MentorLayout'

import Login from './pages/Login'
import SignedOut from './pages/SignedOut'
import Verify from './pages/Verify'

import Overview from './pages/Overview'
import VirtualId from './pages/VirtualId'
import Tasks from './pages/Tasks'
import Attendance from './pages/Attendance'
import AiScore from './pages/AiScore'
import Certificate from './pages/Certificate'

import MentorOverview from './pages/mentor/MentorOverview'
import MentorInterns from './pages/mentor/MentorInterns'
import MentorInternDetail from './pages/mentor/MentorInternDetail'
import MentorAssignTask from './pages/mentor/MentorAssignTask'
import MentorTasks from './pages/mentor/MentorTasks'
import MentorReviews from './pages/mentor/MentorReviews'
import MentorAttendance from './pages/mentor/MentorAttendance'
import MentorPerformance from './pages/mentor/MentorPerformance'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <PrintProvider>
            <IconSprite />

            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signed-out" element={<SignedOut />} />
              <Route path="/verify/:number" element={<Verify />} />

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

              {/* New Mentor Dashboard */}
              <Route
                path="/mentor"
                element={
                  <ProtectedRoute allowedRoles={['MENTOR']}>
                    <MentorLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<MentorOverview />} />
                <Route path="interns" element={<MentorInterns />} />
                <Route path="interns/:internId" element={<MentorInternDetail />} />
                <Route path="assign-tasks" element={<MentorAssignTask />} />
                <Route path="tasks" element={<MentorTasks />} />
                <Route path="reviews" element={<MentorReviews />} />
                <Route path="attendance" element={<MentorAttendance />} />
                <Route path="performance" element={<MentorPerformance />} />
              </Route>

              {/* Default Route */}
              <Route
                path="*"
                element={<Navigate to="/login" replace />}
              />
            </Routes>
          </PrintProvider>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}