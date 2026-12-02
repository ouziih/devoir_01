import authenticatedClient, { authConfig } from '../../api/authenticatedClient'

export function getCourses(token, filters = {}) {
  return authenticatedClient.get('/api/courses', {
    ...authConfig(token, filters.signal),
    params: {
      page: filters.page ?? 1,
      limit: filters.limit ?? 20,
      ...(filters.scope ? { scope: filters.scope } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.search ? { search: filters.search } : {}),
    },
  })
}

export function getMyEnrollments(
  token,
  { page = 1, perPage = 20, courseId, signal } = {},
) {
  return authenticatedClient.get('/api/enrollments/me', {
    ...authConfig(token, signal),
    params: {
      page,
      per_page: perPage,
      ...(courseId ? { course_id: courseId } : {}),
    },
  })
}

export function selfEnroll(token, courseId) {
  return authenticatedClient.post(
    `/api/courses/${encodeURIComponent(courseId)}/enroll`,
    {},
    authConfig(token),
  )
}

export function unenroll(token, enrollmentId) {
  return authenticatedClient.delete(
    `/api/enrollments/${encodeURIComponent(enrollmentId)}`,
    authConfig(token),
  )
}

export function getAllEnrollments(
  token,
  { page = 1, perPage = 20, search, signal } = {},
) {
  return authenticatedClient.get('/api/enrollments', {
    ...authConfig(token, signal),
    params: {
      page,
      per_page: perPage,
      ...(search ? { search } : {}),
    },
  })
}

export function getEnrollmentProgress(token, enrollmentId, { signal } = {}) {
  return authenticatedClient.get(
    `/api/enrollments/${encodeURIComponent(enrollmentId)}/progress`,
    authConfig(token, signal),
  )
}

export function updateLessonProgress(token, enrollmentId, lessonId, isCompleted) {
  return authenticatedClient.put(
    `/api/enrollments/${encodeURIComponent(enrollmentId)}/lessons/${encodeURIComponent(lessonId)}/progress`,
    { isCompleted },
    authConfig(token),
  )
}

export function getCourseProgress(token, courseId, { page = 1, perPage = 20, signal } = {}) {
  return authenticatedClient.get(
    `/api/courses/${encodeURIComponent(courseId)}/progress`,
    {
      ...authConfig(token, signal),
      params: { page, per_page: perPage },
    },
  )
}

export function getAdminActivity(
  token,
  { page = 1, perPage = 20, search, eventType, signal } = {},
) {
  return authenticatedClient.get('/api/admin/activity', {
    ...authConfig(token, signal),
    params: {
      page,
      per_page: perPage,
      ...(search ? { search } : {}),
      ...(eventType ? { event_type: eventType } : {}),
    },
  })
}

export function createCourse(token, course) {
  return authenticatedClient.post('/api/courses', course, authConfig(token))
}

export function updateCourse(token, courseId, course) {
  return authenticatedClient.patch(
    `/api/courses/${encodeURIComponent(courseId)}`,
    course,
    authConfig(token),
  )
}

export function deleteCourse(token, courseId) {
  return authenticatedClient.delete(
    `/api/courses/${encodeURIComponent(courseId)}`,
    authConfig(token),
  )
}

export function publishCourse(token, courseId) {
  return authenticatedClient.post(
    `/api/courses/${encodeURIComponent(courseId)}/publish`,
    {},
    authConfig(token),
  )
}

export function unpublishCourse(token, courseId) {
  return authenticatedClient.post(
    `/api/courses/${encodeURIComponent(courseId)}/unpublish`,
    {},
    authConfig(token),
  )
}

export function archiveCourse(token, courseId) {
  return authenticatedClient.post(
    `/api/courses/${encodeURIComponent(courseId)}/archive`,
    {},
    authConfig(token),
  )
}

export function createCourseModule(token, courseId, module) {
  return authenticatedClient.post(
    `/api/courses/${encodeURIComponent(courseId)}/modules`,
    module,
    authConfig(token),
  )
}

export function updateCourseModule(token, moduleId, module) {
  return authenticatedClient.patch(
    `/api/courses/modules/${encodeURIComponent(moduleId)}`,
    module,
    authConfig(token),
  )
}

export function deleteCourseModule(token, moduleId) {
  return authenticatedClient.delete(
    `/api/courses/modules/${encodeURIComponent(moduleId)}`,
    authConfig(token),
  )
}

export function createCourseLesson(token, moduleId, lesson) {
  return authenticatedClient.post(
    `/api/courses/modules/${encodeURIComponent(moduleId)}/lessons`,
    lesson,
    authConfig(token),
  )
}

export function updateCourseLesson(token, lessonId, lesson) {
  return authenticatedClient.patch(
    `/api/courses/lessons/${encodeURIComponent(lessonId)}`,
    lesson,
    authConfig(token),
  )
}

export function deleteCourseLesson(token, lessonId) {
  return authenticatedClient.delete(
    `/api/courses/lessons/${encodeURIComponent(lessonId)}`,
    authConfig(token),
  )
}

export function createLessonVideo(token, lessonId, video) {
  return authenticatedClient.post(
    `/api/courses/lessons/${encodeURIComponent(lessonId)}/videos`,
    video,
    authConfig(token),
  )
}

export function updateLessonVideo(token, lessonId, videoId, video) {
  return authenticatedClient.patch(
    `/api/courses/lessons/${encodeURIComponent(lessonId)}/videos/${encodeURIComponent(videoId)}`,
    video,
    authConfig(token),
  )
}

export function deleteLessonVideo(token, lessonId, videoId) {
  return authenticatedClient.delete(
    `/api/courses/lessons/${encodeURIComponent(lessonId)}/videos/${encodeURIComponent(videoId)}`,
    authConfig(token),
  )
}
