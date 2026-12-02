import { clearSession, getSession } from '../../src/features/auth/auth.session.js'
import {
  getAdminUsers,
  getCurrentUser,
  promoteUserToTeacher,
} from '../../src/features/admin/adminUsers.api.js'

const tableBody = document.getElementById('users-table-body')
const table = document.querySelector('.sketch-table')
const count = document.getElementById('users-count')
const feedback = document.getElementById('users-feedback')
const searchInput = document.getElementById('users-search')
const roleFilter = document.getElementById('users-role')
const statusFilter = document.getElementById('users-status')
const refreshButton = document.getElementById('users-refresh')
const pagination = document.getElementById('users-pagination')

let users = []
let page = 1
let totalPages = 1
let totalUsers = 0
let requestController = null
let searchTimer = null
let accessToken = null

if (
  !tableBody ||
  !table ||
  !count ||
  !feedback ||
  !searchInput ||
  !roleFilter ||
  !statusFilter ||
  !refreshButton ||
  !pagination
) {
  throw new Error('La page de gestion des utilisateurs est incomplète.')
}

function readSession() {
  try {
    return getSession()
  } catch {
    clearSession()
    return null
  }
}

const session = readSession()

if (!session?.access_token) {
  window.location.replace('/login')
} else {
  void initializeAdminPage(session.access_token)
}

async function initializeAdminPage(token) {
  accessToken = token

  try {
    const response = await getCurrentUser(token)

    if (response.data.role !== 'admin') {
      window.location.replace('/views/public/403.html')
      return
    }

    bindControls()
    refreshButton.disabled = false
    await loadUsers()
  } catch (error) {
    if (!handleAuthorizationError(error)) {
      setFeedback(`Impossible de vérifier vos droits : ${error.message}`, 'error')
      count.textContent = 'Accès indisponible'
    }
  }
}

function bindControls() {
  searchInput.addEventListener('input', () => {
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      page = 1
      void loadUsers()
    }, 250)
  })

  roleFilter.addEventListener('change', () => {
    page = 1
    void loadUsers()
  })

  statusFilter.addEventListener('change', () => {
    page = 1
    void loadUsers()
  })

  refreshButton.addEventListener('click', () => {
    void loadUsers()
  })

  pagination.addEventListener('click', (event) => {
    const button = event.target instanceof Element
      ? event.target.closest('button[data-page]')
      : null

    if (!button || button.disabled) {
      return
    }

    page = Number(button.dataset.page)
    void loadUsers()
  })

  tableBody.addEventListener('click', (event) => {
    const button = event.target instanceof Element
      ? event.target.closest('button[data-promote-user]')
      : null

    if (button) {
      void handlePromotion(button)
    }
  })
}

async function loadUsers() {
  requestController?.abort()
  requestController = new AbortController()
  table.setAttribute('aria-busy', 'true')
  refreshButton.disabled = true
  setFeedback('Chargement de l’annuaire…')

  try {
    const response = await getAdminUsers(accessToken, {
      page,
      perPage: 20,
      search: searchInput.value.trim(),
      role: roleFilter.value,
      status: statusFilter.value,
      signal: requestController.signal,
    })

    if (requestController.signal.aborted) {
      return false
    }

    if (!Array.isArray(response.data) || !response.meta) {
      throw new Error('Le serveur a renvoyé un annuaire invalide.')
    }

    users = response.data
    totalUsers = response.meta.total
    totalPages = Math.max(1, response.meta.total_pages)
    page = response.meta.page
    renderUsers()
    count.textContent = `${totalUsers} compte${totalUsers === 1 ? '' : 's'} répertorié${totalUsers === 1 ? '' : 's'}`
    setFeedback('')
    return true
  } catch (error) {
    if (requestController.signal.aborted) {
      return false
    }

    if (handleAuthorizationError(error)) {
      return false
    }

    renderEmptyRow('Les utilisateurs ne peuvent pas être chargés.')
    setFeedback(error.message, 'error')
    return false
  } finally {
    if (!requestController.signal.aborted) {
      table.removeAttribute('aria-busy')
      refreshButton.disabled = false
    }
  }
}

function renderUsers() {
  tableBody.replaceChildren()

  if (users.length === 0) {
    renderEmptyRow('Aucun utilisateur ne correspond à ces filtres.')
  } else {
    users.forEach((user) => tableBody.append(createUserRow(user)))
  }

  tableBody.hidden = false
  renderPagination()
}

function createUserRow(user) {
  const row = document.createElement('tr')
  const userCell = document.createElement('td')
  const userDetails = document.createElement('div')
  const avatar = document.createElement('div')
  const textDetails = document.createElement('div')
  const name = document.createElement('strong')
  const id = document.createElement('div')

  userDetails.className = 'admin-users-person'
  avatar.className = 'sketch-avatar'
  avatar.textContent = getInitials(user.name)
  textDetails.className = 'admin-users-person-details'
  name.textContent = user.name
  id.className = 'admin-users-id'
  id.textContent = `ID : ${user.id.slice(0, 8)}`
  textDetails.append(name, id)
  userDetails.append(avatar, textDetails)
  userCell.append(userDetails)

  const emailCell = createTextCell(user.email)
  const roleCell = document.createElement('td')
  roleCell.append(createRoleBadge(user.role))

  const statusCell = document.createElement('td')
  statusCell.append(createStatusBadge(user))

  const actionCell = document.createElement('td')
  actionCell.className = 'admin-users-action'

  if (user.role === 'learner') {
    const button = document.createElement('button')
    button.className = 'btn btn-outline btn-sm'
    button.dataset.promoteUser = user.id
    button.textContent = 'Promouvoir enseignant'
    button.type = 'button'
    button.setAttribute('aria-label', `Promouvoir ${user.name} au rôle enseignant`)
    actionCell.append(button)
  } else {
    actionCell.textContent = user.role === 'admin'
      ? 'Compte administrateur'
      : 'Rôle enseignant attribué'
  }

  row.append(userCell, emailCell, roleCell, statusCell, actionCell)
  return row
}

function createTextCell(text) {
  const cell = document.createElement('td')
  cell.textContent = text
  return cell
}

function createRoleBadge(role) {
  const labels = {
    admin: ['Administrateur', 'admin-users-role--admin'],
    teacher: ['Enseignant', 'sticker-accepted'],
    learner: ['Apprenant', 'sticker-published'],
  }
  const [label, style] = labels[role] ?? ['Inconnu', '']
  const badge = document.createElement('span')
  badge.className = `sticker ${style}`.trim()
  badge.textContent = label
  return badge
}

function createStatusBadge(user) {
  const badge = document.createElement('span')
  badge.className = 'sticker'

  if (!user.is_active) {
    badge.classList.add('sticker-pending')
    badge.textContent = 'Suspendu'
  } else if (!user.email_verified) {
    badge.classList.add('sticker-draft')
    badge.textContent = 'E-mail en attente'
  } else {
    badge.classList.add('sticker-valid')
    badge.textContent = 'Actif'
  }

  return badge
}

function getInitials(name) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
}

function renderEmptyRow(message) {
  tableBody.replaceChildren()
  const row = document.createElement('tr')
  const cell = document.createElement('td')
  cell.colSpan = 5
  cell.className = 'admin-users-empty'
  cell.textContent = message
  row.append(cell)
  tableBody.append(row)
  tableBody.hidden = false
  pagination.hidden = true
}

function renderPagination() {
  pagination.replaceChildren()
  pagination.hidden = totalPages <= 1

  if (pagination.hidden) {
    return
  }

  const previous = createPageButton('← Précédent', Math.max(1, page - 1))
  const pageLabel = document.createElement('span')
  const next = createPageButton('Suivant →', Math.min(totalPages, page + 1))

  previous.disabled = page <= 1
  next.disabled = page >= totalPages
  pageLabel.textContent = `Page ${page} sur ${totalPages}`
  pagination.append(previous, pageLabel, next)
}

function createPageButton(label, targetPage) {
  const button = document.createElement('button')
  button.className = 'btn btn-outline btn-sm'
  button.dataset.page = String(targetPage)
  button.textContent = label
  button.type = 'button'
  return button
}

async function handlePromotion(button) {
  const user = users.find((item) => item.id === button.dataset.promoteUser)

  if (!user || user.role !== 'learner') {
    return
  }

  const confirmed = window.confirm(
    `Attribuer le rôle enseignant à ${user.name} ? Cette action modifie ses accès.`,
  )

  if (!confirmed) {
    return
  }

  button.disabled = true

  try {
    const response = await promoteUserToTeacher(accessToken, user.id)
    const refreshed = await loadUsers()

    if (refreshed) {
      setFeedback(`${response.data.name} a maintenant le rôle enseignant.`, 'success')
    }
  } catch (error) {
    if (!handleAuthorizationError(error)) {
      setFeedback(error.message, 'error')
      button.disabled = false
    }
  }
}

function handleAuthorizationError(error) {
  if (error.status === 401) {
    clearSession()
    window.location.replace('/login')
    return true
  }

  if (error.status === 403) {
    window.location.replace('/views/public/403.html')
    return true
  }

  return false
}

function setFeedback(message, kind = 'info') {
  feedback.textContent = message
  feedback.hidden = !message
  feedback.dataset.kind = kind
}
