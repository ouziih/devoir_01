import { useCallback } from 'react'
import { ApiError } from '../../../api/apiError'
import {
  getEnrollmentProgress,
  getMyEnrollments,
} from '../../dashboard/dashboard.api'
import useDashboardResource from '../../dashboard/useDashboardResource'

export default function useLearnerDashboardData(token) {
  const load = useCallback(async (signal) => {
    const response = await getMyEnrollments(token, {
      page: 1,
      perPage: 5,
      signal,
    })
    if (!Array.isArray(response?.data) || !Number.isInteger(response.meta?.total)) {
      throw new ApiError('Le serveur a renvoyé une liste d’inscriptions invalide.', {
        code: 'INVALID_ENROLLMENTS_RESPONSE',
      })
    }

    const enrollments = await Promise.all(
      response.data.slice(0, 3).map(async (enrollment) => {
        const progress = await getEnrollmentProgress(token, enrollment.id, { signal })
        if (!progress?.data || !Number.isInteger(progress.data.summary?.percentage)) {
          throw new ApiError('Le serveur a renvoyé une progression invalide.', {
            code: 'INVALID_PROGRESS_RESPONSE',
          })
        }
        return { ...enrollment, progress: progress.data.summary }
      }),
    )
    const averageProgress = enrollments.length
      ? Math.round(
          enrollments.reduce((total, item) => total + item.progress.percentage, 0) /
            enrollments.length,
        )
      : 0

    return {
      success: true,
      data: {
        enrollments,
        totalEnrollments: response.meta.total,
        averageProgress,
      },
    }
  }, [token])

  return useDashboardResource(load, Boolean(token))
}
