import authenticatedClient, { authConfig } from '../../api/authenticatedClient'

export function getCurrentUser(token) {
  return authenticatedClient.get('/api/auth/me', authConfig(token))
}

export function getAdminUsers(token, filters) {
  const params = {
    page: filters.page,
    per_page: filters.perPage,
    ...(filters.search ? { search: filters.search } : {}),
    ...(filters.role ? { role: filters.role } : {}),
    ...(filters.status === 'active' ? { is_active: true } : {}),
    ...(filters.status === 'pending' ? { is_active: true, is_verified: false } : {}),
    ...(filters.status === 'suspended' ? { is_active: false } : {}),
  }

  return authenticatedClient.get('/api/users', {
    ...authConfig(token, filters.signal),
    params,
  })
}

export function promoteUserToTeacher(token, userId) {
  return authenticatedClient.patch(
    `/api/users/${encodeURIComponent(userId)}/role`,
    { role: 'teacher' },
    authConfig(token),
  )
}

export function updateUserActive(token, userId, isActive) {
  return authenticatedClient.patch(
    `/api/users/${encodeURIComponent(userId)}/active`,
    { is_active: isActive },
    authConfig(token),
  )
}
