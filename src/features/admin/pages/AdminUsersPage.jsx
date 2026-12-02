import { useEffect, useState } from 'react'
import { clearSession } from '../../auth/auth.session'
import { useAuth } from '../../auth/auth.hooks'
import { ApiError } from '../../../api/apiError'
import CoursePagination from '../../courses/components/CoursePagination'
import {
  getAdminUsers,
  promoteUserToTeacher,
  updateUserActive,
} from '../adminUsers.api'
import '../../dashboard/components/DashboardComponents.css'
import './AdminUsersPage.css'

const PER_PAGE = 20
const ROLE_LABELS = {
  admin: 'Administrateur',
  teacher: 'Enseignant',
  learner: 'Apprenant',
}
const MISSING_ADMIN_TOKEN_ERROR = new ApiError(
  'La session administrateur ne contient pas de jeton.',
  { code: 'MISSING_ADMIN_TOKEN' },
)

function isValidUsersResult(result) {
  return (
    Array.isArray(result?.data) &&
    Number.isInteger(result.meta?.total) &&
    Number.isInteger(result.meta?.total_pages) &&
    Number.isInteger(result.meta?.page)
  )
}

function getUserStatus(user) {
  if (!user.is_active) {
    return 'Suspendu'
  }
  if (!user.email_verified) {
    return 'E-mail en attente'
  }
  return 'Actif'
}

export default function AdminUsersPage() {
  const { session } = useAuth()
  const token = session?.access_token
  const hasToken = typeof token === 'string' && Boolean(token)
  const [users, setUsers] = useState([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(null)
  const [totalPages, setTotalPages] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState(null)
  const [feedback, setFeedback] = useState(null)
  const [updatingUserId, setUpdatingUserId] = useState(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!hasToken) {
      return undefined
    }

    const controller = new AbortController()

    async function loadUsers() {
      setIsLoading(true)
      setError(null)

      try {
        const result = await getAdminUsers(token, {
          page,
          perPage: PER_PAGE,
          search,
          role,
          status,
          signal: controller.signal,
        })

        if (!isValidUsersResult(result)) {
          throw new ApiError('Le serveur a renvoyé un annuaire invalide.', {
            code: 'INVALID_API_RESPONSE',
          })
        }

        setUsers(result.data)
        setTotal(result.meta.total)
        setTotalPages(Math.max(1, result.meta.total_pages))
        setPage(result.meta.page)
      } catch (requestError) {
        if (controller.signal.aborted) {
          return
        }

        if (requestError.status === 401) {
          clearSession()
          window.location.replace('/login')
          return
        }

        setUsers([])
        setTotal(null)
        setError(requestError)
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false)
        }
      }
    }

    loadUsers()

    return () => controller.abort()
  }, [hasToken, token, page, search, role, status, reloadKey])

  function applySearch(event) {
    event.preventDefault()
    setPage(1)
    setSearch(searchInput.trim())
  }

  async function promoteUser(user) {
    if (user.role !== 'learner' || !hasToken) {
      return
    }

    setUpdatingUserId(user.id)
    setFeedback(null)

    try {
      const result = await promoteUserToTeacher(token, user.id)
      setFeedback({
        kind: 'success',
        message: `${result.data.name} a maintenant le rôle enseignant.`,
      })
      setReloadKey((key) => key + 1)
    } catch (promotionError) {
      if (promotionError.status === 401) {
        clearSession()
        window.location.replace('/login')
        return
      }
      setFeedback({ kind: 'error', message: promotionError.message })
    } finally {
      setUpdatingUserId(null)
    }
  }

  async function toggleUserActive(user) {
    if (!hasToken || (user.id === session?.user?.id && user.is_active)) {
      return
    }

    const nextIsActive = !user.is_active
    setUpdatingUserId(user.id)
    setFeedback(null)
    try {
      await updateUserActive(token, user.id, nextIsActive)
      setFeedback({
        kind: 'success',
        message: `Le compte de ${user.name} a été ${nextIsActive ? 'réactivé' : 'suspendu'}.`,
      })
      setReloadKey((key) => key + 1)
    } catch (requestError) {
      if (requestError.status === 401) {
        clearSession()
        window.location.replace('/login')
        return
      }
      setFeedback({ kind: 'error', message: requestError.message })
    } finally {
      setUpdatingUserId(null)
    }
  }

  function refreshUsers() {
    setReloadKey((key) => key + 1)
  }

  const visibleError = hasToken ? error : MISSING_ADMIN_TOKEN_ERROR
  const visibleLoading = hasToken && isLoading

  return (
    <div className="dashboard-role-page admin-users-page sk">
      <span aria-hidden="true" className="dashboard-role-page__binder" />
      <header className="dashboard-role-page__welcome">
        <div>
          <span className="dashboard-role-page__kicker">Annuaire de l’atelier</span>
          <h1>Utilisateurs &amp; rôles</h1>
          <p>Consultez les comptes et gérez les rôles depuis les données du serveur.</p>
        </div>
        <button className="btn btn-outline" onClick={refreshUsers} type="button">
          Actualiser
        </button>
      </header>

      <form className="admin-users-page__filters" onSubmit={applySearch}>
        <label>
          <span>Rechercher un membre</span>
          <input
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Nom ou e-mail"
            type="search"
            value={searchInput}
          />
        </label>
        <label>
          <span>Rôle</span>
          <select
            onChange={(event) => {
              setPage(1)
              setRole(event.target.value)
            }}
            value={role}
          >
            <option value="">Tous les rôles</option>
            <option value="learner">Apprenant</option>
            <option value="teacher">Enseignant</option>
            <option value="admin">Administrateur</option>
          </select>
        </label>
        <label>
          <span>Statut</span>
          <select
            onChange={(event) => {
              setPage(1)
              setStatus(event.target.value)
            }}
            value={status}
          >
            <option value="">Tous les statuts</option>
            <option value="active">Actif</option>
            <option value="pending">E-mail en attente</option>
            <option value="suspended">Suspendu</option>
          </select>
        </label>
        <button className="btn btn-primary" type="submit">
          Rechercher
        </button>
      </form>

      {feedback ? (
        <p className={`admin-users-page__feedback admin-users-page__feedback--${feedback.kind}`} role="status">
          {feedback.message}
        </p>
      ) : null}
      {visibleError ? (
        <p className="admin-users-page__feedback admin-users-page__feedback--error" role="alert">
          {visibleError.message}
        </p>
      ) : null}

      <div aria-busy={visibleLoading} className="admin-users-page__table-wrap sk">
        <table className="admin-users-page__table">
          <thead>
            <tr>
              <th scope="col">Membre</th>
              <th scope="col">E-mail</th>
              <th scope="col">Rôle</th>
              <th scope="col">Statut</th>
              <th scope="col">Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleLoading ? (
              <tr>
                <td colSpan="5">Chargement de l’annuaire…</td>
              </tr>
            ) : null}
            {!visibleLoading && !visibleError && users.length === 0 ? (
              <tr>
                <td colSpan="5">Aucun utilisateur ne correspond à ces filtres.</td>
              </tr>
            ) : null}
            {!visibleLoading && !visibleError
              ? users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <strong>{user.name}</strong>
                      <span className="admin-users-page__id">
                        ID : {user.id.slice(0, 8)}
                      </span>
                    </td>
                    <td>{user.email}</td>
                    <td>{ROLE_LABELS[user.role] ?? 'Inconnu'}</td>
                    <td>{getUserStatus(user)}</td>
                    <td>
                      <div className="admin-users-page__actions">
                        {user.role === 'learner' ? (
                        <button
                          aria-label={`Promouvoir ${user.name} au rôle enseignant`}
                          className="btn btn-outline btn-sm"
                          disabled={updatingUserId === user.id}
                          onClick={() => promoteUser(user)}
                          type="button"
                        >
                          {updatingUserId === user.id
                            ? 'Mise à jour…'
                            : 'Promouvoir'}
                        </button>
                        ) : null}
                        <button
                          aria-label={`${user.is_active ? 'Suspendre' : 'Réactiver'} ${user.name}`}
                          className="btn btn-outline btn-sm"
                          disabled={
                            updatingUserId === user.id ||
                            (user.id === session?.user?.id && user.is_active)
                          }
                          onClick={() => toggleUserActive(user)}
                          type="button"
                        >
                          {updatingUserId === user.id
                            ? 'Mise à jour…'
                            : user.is_active
                              ? 'Suspendre'
                              : 'Activer'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              : null}
          </tbody>
        </table>
      </div>

      {!visibleLoading && !visibleError && total !== null ? (
        <CoursePagination
          label="Pagination des utilisateurs"
          onPageChange={setPage}
          pagination={{
            page,
            totalPage: totalPages,
            total,
            hasNextPage: page < totalPages,
            hasPreviewPage: page > 1,
          }}
        />
      ) : null}
    </div>
  )
}
