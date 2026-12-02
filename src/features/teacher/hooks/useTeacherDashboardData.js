import { useEffect, useState } from 'react'
import { ApiError } from '../../../api/apiError'
import { getCourseProgress, getCourses } from '../../dashboard/dashboard.api'

const MISSING_TEACHER_ID_ERROR = new ApiError(
  'Votre identifiant enseignant est absent de la session.',
  { code: 'MISSING_TEACHER_ID' },
)
const MISSING_TEACHER_TOKEN_ERROR = new ApiError(
  'La session enseignant ne contient pas de jeton d’accès.',
  { code: 'MISSING_TEACHER_TOKEN' },
)

function isValidCourseResult(result) {
  return (
    Array.isArray(result?.courses) &&
    Number.isInteger(result.pagination?.page) &&
    Number.isInteger(result.pagination?.limit) &&
    Number.isInteger(result.pagination?.total) &&
    Number.isInteger(result.pagination?.totalPage)
  )
}

export default function useTeacherDashboardData(
  teacherId,
  token,
  page = 1,
  includeProgress = false,
) {
  const [courses, setCourses] = useState([])
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasTeacherId = typeof teacherId === 'string' && Boolean(teacherId.trim())
  const hasToken = typeof token === 'string' && Boolean(token)

  useEffect(() => {
    if (!hasTeacherId || !hasToken) {
      return undefined
    }

    const controller = new AbortController()

    async function loadCourses() {
      setIsLoading(true)
      setError(null)

      try {
        const response = await getCourses(token, {
          page,
          limit: 20,
          scope: 'mine',
          signal: controller.signal,
        })

        const result = response?.data
        if (!isValidCourseResult(result)) {
          throw new ApiError('Le serveur a renvoyé une liste de cours invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        const coursesWithProgress = includeProgress
          ? await Promise.all(
          result.courses.map(async (course) => {
            const progressResponse = await getCourseProgress(token, course.id, {
              page: 1,
              perPage: 100,
              signal: controller.signal,
            })
            if (!Array.isArray(progressResponse?.data?.enrollments)) {
              throw new ApiError('Le serveur a renvoyé une progression invalide.', {
                code: 'INVALID_PROGRESS_RESPONSE',
              })
            }
            const enrollments = progressResponse.data.enrollments
            const averageProgress = enrollments.length
              ? Math.round(
                  enrollments.reduce(
                    (total, enrollment) => total + (enrollment.progress?.percentage ?? 0),
                    0,
                  ) / enrollments.length,
                )
              : 0
            return { ...course, enrollmentCount: progressResponse.data.pagination?.total ?? 0, averageProgress }
          }),
            )
          : result.courses

        setCourses(coursesWithProgress)
        setPagination(result.pagination)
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

    loadCourses()

    return () => controller.abort()
  }, [hasTeacherId, hasToken, teacherId, token, page, includeProgress, reloadKey])

  function retry() {
    setReloadKey((key) => key + 1)
  }

  return {
    courses: hasTeacherId && hasToken ? courses : [],
    pagination: hasTeacherId && hasToken ? pagination : null,
    isLoading: hasTeacherId && hasToken && isLoading,
    error: !hasTeacherId
      ? MISSING_TEACHER_ID_ERROR
      : !hasToken
        ? MISSING_TEACHER_TOKEN_ERROR
        : error,
    retry,
  }
}
