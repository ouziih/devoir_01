import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
} from 'react-router-dom'

import SketchFilters from '../components/SketchFilters'
import HomePage from '../features/home/pages/HomePage'
import LoginPage from '../features/auth/pages/LoginPage'
import EmailVerificationPage from '../features/auth/pages/EmailVerificationPage'
import DashboardPage from '../features/dashboard/pages/DashboardPage'
import FeaturePendingPage from '../features/dashboard/pages/FeaturePendingPage'
import LiveVisitorLobbyPage from '../features/live/LiveVisitorLobbyPage'
import AdminLiveSessionsPage from '../features/admin/pages/AdminLiveSessionsPage'
import CourseCatalogPage from '../features/courses/pages/CourseCatalogPage'
import CourseDetailsPage from '../features/courses/pages/CourseDetailsPage'
import TeacherCoursesPage from '../features/teacher/pages/TeacherCoursesPage'
import AdminUsersPage from '../features/admin/pages/AdminUsersPage'
import {
  AdminActivityPage,
  AdminCoursesPage,
  AdminEnrollmentsPage,
} from '../features/admin/pages/AdminDataPages'
import {
  LearnerCoursesPage,
  LearnerProgressPage,
} from '../features/learner/pages/LearnerStudyPages'
import { LearnerLiveSessionPage, LearnerLivesPage } from '../features/learner/pages/LearnerLivesPage'
import TeacherCourseCreatePage from '../features/teacher/pages/TeacherCourseCreatePage'
import TeacherLivePage from '../features/teacher/pages/TeacherLivePage'
import TeacherLiveRoomsPage from '../features/teacher/pages/TeacherLiveRoomsPage'
import TeacherLiveSessionPage from '../features/teacher/pages/TeacherLiveSessionPage'
import AuthenticatedLayout from '../layouts/AuthenticatedLayout'
import ProtectedRoute from './ProtectedRoute'
import Serve from './Serve'

const pagesWithoutApi = [
  {
    path: '/admin/visios',
    role: 'admin',
    title: 'Visios & salons',
    description: 'Supervisez les sessions et les salles.',
  },
  {
    path: '/admin/settings',
    role: 'admin',
    title: 'Paramètres',
    description: 'Configurez les paramètres de la plateforme.',
  },
]

export default function Router() {
  return (
    <BrowserRouter>
      <SketchFilters />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/labs/:slug" element={<Serve />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<LoginPage />} />
        <Route path="/verify-email" element={<EmailVerificationPage />} />
        <Route path="/lives/visitor/:slug" element={<LiveVisitorLobbyPage />} />
        <Route path="/catalogue" element={<CourseCatalogPage />} />
        <Route path="/courses/:courseId" element={<CourseDetailsPage />} />
        <Route
          element={
            <ProtectedRoute>
              <AuthenticatedLayout />
            </ProtectedRoute>
          }
        >
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route element={<ProtectedRoute roles={['learner']} />}>
            <Route path="/learner/catalogue" element={<CourseCatalogPage />} />
            <Route path="/learner/courses" element={<LearnerCoursesPage />} />
            <Route path="/learner/progress" element={<LearnerProgressPage />} />
            <Route path="/learner/visio" element={<LearnerLivesPage />} />
            <Route path="/learner/visio/:sessionId" element={<LearnerLiveSessionPage />} />
            <Route
              path="/learner/course/:courseId"
              element={<CourseDetailsPage />}
            />
            {pagesWithoutApi
              .filter((page) => page.role === 'learner')
              .map((page) => (
                <Route
                  element={
                    <FeaturePendingPage
                      description={page.description}
                      title={page.title}
                    />
                  }
                  key={page.path}
                  path={page.path}
                />
              ))}
          </Route>
          <Route
            element={<ProtectedRoute roles={['teacher']} />}
          >
            <Route path="/teacher/courses" element={<TeacherCoursesPage />} />
            <Route path="/teacher/courses/new" element={<TeacherCourseCreatePage />} />
            <Route path="/teacher/live" element={<TeacherLiveRoomsPage />} />
            <Route path="/teacher/visios" element={<TeacherLivePage />} />
            <Route
              path="/teacher/course/:courseId"
              element={<CourseDetailsPage />}
            />
            <Route path="/teacher/live/:sessionId" element={<TeacherLiveSessionPage />} />
            {pagesWithoutApi
              .filter((page) => page.role === 'teacher')
              .map((page) => (
                <Route
                  element={
                    <FeaturePendingPage
                      description={page.description}
                      title={page.title}
                    />
                  }
                  key={page.path}
                  path={page.path}
                />
              ))}
          </Route>
          <Route element={<ProtectedRoute roles={['admin']} />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/courses" element={<AdminCoursesPage />} />
            <Route
              path="/admin/course/:courseId"
              element={<CourseDetailsPage />}
            />
            <Route path="/admin/enrollments" element={<AdminEnrollmentsPage />} />
            <Route path="/admin/activity" element={<AdminActivityPage />} />
            <Route path="/admin/visios" element={<AdminLiveSessionsPage />} />
            <Route path="/admin/visios/:sessionId" element={<TeacherLiveSessionPage />} />
            {pagesWithoutApi
              .filter((page) => page.role === 'admin' && page.path !== '/admin/visios')
              .map((page) => (
                <Route
                  element={
                    <FeaturePendingPage
                      description={page.description}
                      title={page.title}
                    />
                  }
                  key={page.path}
                  path={page.path}
                />
              ))}
          </Route>
          <Route
            path="/connected"
            element={<Navigate to="/dashboard" replace />}
          />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
