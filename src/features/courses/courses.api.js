import httpClient from '../../api/httpClient'

export function getPublishedCourses({
  page = 1,
  limit = 3,
  search,
  teacherId,
  signal,
} = {}) {
  const params = {
    page,
    limit,
    ...(search ? { search } : {}),
    ...(teacherId ? { teacher_id: teacherId } : {}),
  }

  return httpClient.get('/api/courses', {
    params,
    signal,
  })
}

export function getPublishedCourseById(courseId, { signal, token } = {}) {
  return httpClient.get(`/api/courses/${encodeURIComponent(courseId)}`, {
    signal,
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
  })
}
