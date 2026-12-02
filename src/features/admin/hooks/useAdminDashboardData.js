import { useEffect, useState } from 'react'
import { ApiError } from '../../../api/apiError'
import { getAdminUsers } from '../adminUsers.api'
import {
  getAdminActivity,
  getAllEnrollments,
  getCourses,
} from '../../dashboard/dashboard.api'

const MISSING_ADMIN_TOKEN_ERROR = new ApiError(
  'La session administrateur ne contient pas de jeton.',
  { code: 'MISSING_ADMIN_TOKEN' },
)

export default function useAdminDashboardData(token) {
  const [totalUsers, setTotalUsers] = useState(null)
  const [totalCourses, setTotalCourses] = useState(null)
  const [totalEnrollments, setTotalEnrollments] = useState(null)
  const [recentActivity, setRecentActivity] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasToken = typeof token === 'string' && Boolean(token)

  useEffect(() => {
    if (!hasToken) {
      return undefined
    }

    const controller = new AbortController()

    async function loadDashboard() {
      setIsLoading(true)
      setError(null)

      try {
        const [users, courses, enrollments, activity] = await Promise.all([
          getAdminUsers(token, {
            page: 1,
            perPage: 1,
            signal: controller.signal,
          }),
          getCourses(token, {
            page: 1,
            limit: 1,
            scope: 'all',
            signal: controller.signal,
          }),
          getAllEnrollments(token, {
            page: 1,
            perPage: 1,
            signal: controller.signal,
          }),
          getAdminActivity(token, {
            page: 1,
            perPage: 5,
            signal: controller.signal,
          }),
        ])

        if (
          !Array.isArray(users?.data) ||
          !Number.isInteger(users.meta?.total) ||
          !Number.isInteger(courses?.data?.pagination?.total) ||
          !Number.isInteger(enrollments?.meta?.total) ||
          !Array.isArray(activity?.data)
        ) {
          throw new ApiError('Le serveur a renvoyé un annuaire invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        setTotalUsers(users.meta.total)
        setTotalCourses(courses.data.pagination.total)
        setTotalEnrollments(enrollments.meta.total)
        setRecentActivity(activity.data)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setError(requestError)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadDashboard()

    return () => controller.abort()
  }, [hasToken, token, reloadKey])

  function retry() {
    setReloadKey((key) => key + 1)
  }

  return {
    totalUsers: hasToken ? totalUsers : null,
    totalCourses: hasToken ? totalCourses : null,
    totalEnrollments: hasToken ? totalEnrollments : null,
    recentActivity: hasToken ? recentActivity : [],
    isLoading: hasToken && isLoading,
    error: hasToken ? error : MISSING_ADMIN_TOKEN_ERROR,
    retry,
  }
}
