import { useEffect, useState } from 'react'
import { ApiError } from '../../api/apiError'
import { getPublishedCourses } from './courses.api'

function isValidPagination(pagination) {
  return (
    Number.isInteger(pagination?.page) &&
    Number.isInteger(pagination?.limit) &&
    Number.isInteger(pagination?.total) &&
    Number.isInteger(pagination?.totalPage)
  )
}

export default function usePublishedCourses({
  page = 1,
  limit = 6,
  search = '',
  teacherId = '',
} = {}) {
  const [courses, setCourses] = useState([])
  const [pagination, setPagination] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadCourses() {
      setIsLoading(true)
      setError(null)

      try {
        const result = await getPublishedCourses({
          page,
          limit,
          search: search.trim(),
          teacherId,
          signal: controller.signal,
        })

        if (!Array.isArray(result?.courses) || !isValidPagination(result.pagination)) {
          throw new ApiError('Le serveur a renvoyé une liste de cours invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        setCourses(result.courses)
        setPagination(result.pagination)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        setError(requestError)
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadCourses()

    return () => controller.abort()
  }, [page, limit, search, teacherId, reloadKey])

  function retry() {
    setReloadKey((key) => key + 1)
  }

  return {
    courses,
    pagination,
    isLoading,
    error,
    retry,
  }
}
