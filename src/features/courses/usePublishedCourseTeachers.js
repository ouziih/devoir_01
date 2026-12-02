import { useEffect, useState } from 'react'
import { ApiError } from '../../api/apiError'
import { getPublishedCourses } from './courses.api'

const TEACHER_LOOKUP_PAGE_SIZE = 100

function isValidCoursePage(result) {
  return (
    Array.isArray(result?.courses) &&
    Number.isInteger(result.pagination?.page) &&
    Number.isInteger(result.pagination?.limit) &&
    Number.isInteger(result.pagination?.total) &&
    Number.isInteger(result.pagination?.totalPage)
  )
}

export default function usePublishedCourseTeachers() {
  const [teachers, setTeachers] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadTeachers() {
      setIsLoading(true)
      setError(null)

      try {
        const firstPage = await getPublishedCourses({
          page: 1,
          limit: TEACHER_LOOKUP_PAGE_SIZE,
          signal: controller.signal,
        })

        if (!isValidCoursePage(firstPage)) {
          throw new ApiError('Le serveur a renvoyé une liste de cours invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        const allCourses = [...firstPage.courses]
        for (let page = 2; page <= firstPage.pagination.totalPage; page += 1) {
          const result = await getPublishedCourses({
            page,
            limit: TEACHER_LOOKUP_PAGE_SIZE,
            signal: controller.signal,
          })

          if (!isValidCoursePage(result)) {
            throw new ApiError('Le serveur a renvoyé une liste de cours invalide.', {
              code: 'INVALID_API_RESPONSE',
            })
          }

          allCourses.push(...result.courses)
        }

        const uniqueTeachers = new Map()
        allCourses.forEach((course) => {
          const name = course.teacher?.name?.trim()
          if (course.teacher_id && name) {
            uniqueTeachers.set(course.teacher_id, {
              id: course.teacher_id,
              name,
            })
          }
        })

        setTeachers(
          [...uniqueTeachers.values()].sort((first, second) =>
            first.name.localeCompare(second.name, 'fr'),
          ),
        )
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

    loadTeachers()

    return () => controller.abort()
  }, [reloadKey])

  function retry() {
    setReloadKey((key) => key + 1)
  }

  return { teachers, isLoading, error, retry }
}
