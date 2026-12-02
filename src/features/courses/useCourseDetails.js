import { useEffect, useState } from 'react'
import { ApiError } from '../../api/apiError'
import { getPublishedCourseById } from './courses.api'

const MISSING_COURSE_ID_ERROR = new ApiError(
  'L’identifiant du cours est absent de l’adresse.',
  { code: 'MISSING_COURSE_ID' },
)

function isValidCourse(course) {
  const isOptionalString = (value) =>
    value === null || value === undefined || typeof value === 'string'

  return (
    typeof course?.id === 'string' &&
    typeof course.title === 'string' &&
    isOptionalString(course.description) &&
    typeof course.status === 'string' &&
    isOptionalString(course.image) &&
    (course.teacher === null ||
      course.teacher === undefined ||
      (typeof course.teacher === 'object' &&
        isOptionalString(course.teacher.name)))
  )
}

export default function useCourseDetails(courseId, token) {
  const [course, setCourse] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)
  const hasCourseId = typeof courseId === 'string' && Boolean(courseId.trim())

  useEffect(() => {
    if (!hasCourseId) {
      return undefined
    }

    const controller = new AbortController()

    async function loadCourse() {
      setIsLoading(true)
      setError(null)

      try {
        const result = await getPublishedCourseById(courseId, {
          signal: controller.signal,
          token,
        })

        if (!isValidCourse(result)) {
          throw new ApiError('Le serveur a renvoyé un cours invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        setCourse(result)
      } catch (requestError) {
        if (!controller.signal.aborted) {
          setCourse(null)
          setError(requestError)
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadCourse()

    return () => controller.abort()
  }, [courseId, hasCourseId, token, reloadKey])

  function retry() {
    setReloadKey((key) => key + 1)
  }

  return {
    course: hasCourseId ? course : null,
    isLoading: hasCourseId && isLoading,
    error: hasCourseId ? error : MISSING_COURSE_ID_ERROR,
    retry,
  }
}
