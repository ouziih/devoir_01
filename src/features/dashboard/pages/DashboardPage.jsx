import { useAuth } from '../../auth/auth.hooks'
import ConnectedPage from '../../auth/pages/ConnectedPage'
import AdminDashboard from '../../admin/pages/AdminDashboard'
import LearnerDashboard from '../../learner/pages/LearnerDashboard'
import TeacherDashboard from '../../teacher/pages/TeacherDashboard'

export default function DashboardPage() {
  const { user } = useAuth()

  if (user?.role === 'learner') {
    return <LearnerDashboard />
  }

  if (user?.role === 'teacher') {
    return <TeacherDashboard />
  }

  if (user?.role === 'admin') {
    return <AdminDashboard />
  }

  return <ConnectedPage />
}
