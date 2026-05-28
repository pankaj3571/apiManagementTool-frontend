import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { getAuthUser } from '../services/auth'
import {
  canAccessClient,
  canCreateProjects,
  canDeleteOrganization,
  canEditOrganization,
  canManageClientUsers,
  canViewAllClients,
  getDefaultPath,
} from '../utils/permissions'
import {
  createClientUser,
  createProject,
  deleteClient,
  deleteClientUser,
  getClient,
  listClientProjects,
  listClientUsers,
  updateClient,
  updateClientUser,
  type ClientRecord,
  type ClientStatus,
  type ClientUserRecord,
  type ProjectRecord,
} from '../services/apiService'
import './ClientDetail.css'

type Tab = 'users' | 'projects'

export function ClientDetail() {
  const { clientId = '' } = useParams()
  const navigate = useNavigate()
  const authUser = getAuthUser()
  const showUsersTab = canManageClientUsers(authUser)
  const allowCreateProjects = canCreateProjects(authUser)
  const allowEditOrg = canEditOrganization(authUser, clientId)
  const allowDeleteOrg = canDeleteOrganization(authUser)
  const [client, setClient] = useState<ClientRecord | null>(null)
  const [users, setUsers] = useState<ClientUserRecord[]>([])
  const [projects, setProjects] = useState<ProjectRecord[]>([])
  const [activeTab, setActiveTab] = useState<Tab>(showUsersTab ? 'users' : 'projects')
  const [loading, setLoading] = useState(true)
  const [showUserForm, setShowUserForm] = useState(false)
  const [showProjectForm, setShowProjectForm] = useState(false)
  const [editingOrg, setEditingOrg] = useState(false)
  const [editingUserId, setEditingUserId] = useState<string | null>(null)
  const [deletingOrg, setDeletingOrg] = useState(false)
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null)

  const loadData = async () => {
    if (!clientId) return
    setLoading(true)
    try {
      const clientData = await getClient(clientId)
      const [usersData, projectsData] = await Promise.all([
        showUsersTab ? listClientUsers(clientId) : Promise.resolve([]),
        listClientProjects(clientId),
      ])
      setClient(clientData)
      setUsers(usersData)
      setProjects(projectsData)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to load client'
      toast.error(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [clientId])

  if (!canAccessClient(authUser, clientId)) {
    return <Navigate to={getDefaultPath(authUser)} replace />
  }

  if (loading) {
    return (
      <DashboardLayout>
        <p className="client-detail__loading">Loading client…</p>
      </DashboardLayout>
    )
  }

  if (!client) {
    return (
      <DashboardLayout>
        <div className="client-detail">
          <p>Client not found.</p>
          <Link to="/clients">Back to clients</Link>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout>
      <div className="client-detail">
        <header className="client-detail__header">
          <div>
            {canViewAllClients(authUser) ? (
              <Link to="/clients" className="client-detail__back">
                ← All clients
              </Link>
            ) : (
              <span className="client-detail__back">Organization</span>
            )}
            <h1 className="client-detail__title">{client.companyName}</h1>
            <p className="client-detail__subtitle">
              {client.contactName ? `${client.contactName} · ` : ''}
              {client.email}
              {client.phone ? ` · ${client.phone}` : ''}
            </p>
          </div>
          <div className="client-detail__header-actions">
            <span
              className={`status-badge status-badge--${
                client.status === 'active' ? 'success' : 'warning'
              }`}
            >
              {client.status}
            </span>
            {allowEditOrg && (
              <button
                type="button"
                className="client-detail__action-btn client-detail__action-btn--edit"
                onClick={() => {
                  setEditingOrg((v) => !v)
                  setEditingUserId(null)
                }}
              >
                {editingOrg ? 'Cancel' : 'Edit organization'}
              </button>
            )}
            {allowDeleteOrg && (
              <button
                type="button"
                className="client-detail__action-btn client-detail__action-btn--delete"
                disabled={deletingOrg}
                onClick={async () => {
                  if (
                    !window.confirm(
                      `Delete "${client.companyName}"? All users, projects, and APIs will be removed.`
                    )
                  ) {
                    return
                  }
                  setDeletingOrg(true)
                  try {
                    await deleteClient(clientId)
                    toast.success('Organization deleted')
                    navigate('/clients')
                  } catch (err) {
                    const message = err instanceof Error ? err.message : 'Failed to delete organization'
                    toast.error(message)
                  } finally {
                    setDeletingOrg(false)
                  }
                }}
              >
                {deletingOrg ? 'Deleting…' : 'Delete'}
              </button>
            )}
          </div>
        </header>

        {editingOrg && client && (
          <EditOrganizationForm
            client={client}
            onCancel={() => setEditingOrg(false)}
            onSaved={(updated) => {
              setClient(updated)
              setEditingOrg(false)
              toast.success('Organization updated')
            }}
          />
        )}

        <div className="client-detail__tabs" role="tablist" aria-label="Client sections">
          {showUsersTab && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'users'}
              className={
                activeTab === 'users' ? 'client-detail__tab client-detail__tab--active' : 'client-detail__tab'
              }
              onClick={() => setActiveTab('users')}
            >
              Users ({users.length})
            </button>
          )}
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'projects'}
            className={activeTab === 'projects' ? 'client-detail__tab client-detail__tab--active' : 'client-detail__tab'}
            onClick={() => setActiveTab('projects')}
          >
            Projects ({projects.length})
          </button>
        </div>

        {showUsersTab && activeTab === 'users' && (
          <section className="panel client-detail__panel">
            <div className="panel__head">
              <div>
                <h2 className="panel__title">Client users</h2>
                <p className="client-detail__hint">
                  Add team members who can create APIs and/or projects for this client.
                </p>
              </div>
              {showUsersTab && (
                <button
                  type="button"
                  className="client-detail__add-btn"
                  onClick={() => setShowUserForm((v) => !v)}
                >
                  {showUserForm ? 'Cancel' : '+ Add user'}
                </button>
              )}
            </div>

            {showUserForm && !editingUserId && (
              <AddUserForm
                clientId={clientId}
                onCreated={(user) => {
                  setUsers((prev) => [user, ...prev])
                  setShowUserForm(false)
                  toast.success('User added successfully')
                }}
              />
            )}

            {editingUserId && users.some((u) => u.id === editingUserId) && (
              <EditUserForm
                clientId={clientId}
                user={users.find((u) => u.id === editingUserId) as ClientUserRecord}
                onCancel={() => setEditingUserId(null)}
                onSaved={(updated) => {
                  setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)))
                  setEditingUserId(null)
                  toast.success('User updated')
                }}
              />
            )}

            {users.length === 0 ? (
              <p className="client-detail__empty">No users yet. Add someone to help manage APIs and projects.</p>
            ) : (
              <div className="table-wrap">
                <table className="client-detail__table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Email</th>
                      <th>Can create APIs</th>
                      <th>Can create projects</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.map((user) => (
                      <tr key={user.id}>
                        <td data-label="Name">{user.name}</td>
                        <td data-label="Email">{user.email}</td>
                        <td data-label="Can create APIs">
                          <PermissionBadge enabled={user.permissions.canCreateApis} />
                        </td>
                        <td data-label="Can create projects">
                          <PermissionBadge enabled={user.permissions.canCreateProjects} />
                        </td>
                        <td data-label="Status">
                          <span
                            className={`status-badge status-badge--${
                              user.status === 'active' ? 'success' : 'warning'
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>
                        <td data-label="Actions">
                          <div className="client-detail__row-actions">
                            <button
                              type="button"
                              className="client-detail__action-btn client-detail__action-btn--edit"
                              onClick={() => {
                                setShowUserForm(false)
                                setEditingUserId(user.id)
                                setEditingOrg(false)
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className="client-detail__action-btn client-detail__action-btn--delete"
                              disabled={deletingUserId === user.id}
                              onClick={async () => {
                                if (!window.confirm(`Remove user "${user.name}"?`)) return
                                setDeletingUserId(user.id)
                                try {
                                  await deleteClientUser(clientId, user.id)
                                  setUsers((prev) => prev.filter((u) => u.id !== user.id))
                                  if (editingUserId === user.id) setEditingUserId(null)
                                  toast.success('User deleted')
                                } catch (err) {
                                  const message =
                                    err instanceof Error ? err.message : 'Failed to delete user'
                                  toast.error(message)
                                } finally {
                                  setDeletingUserId(null)
                                }
                              }}
                            >
                              {deletingUserId === user.id ? 'Deleting…' : 'Delete'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {activeTab === 'projects' && (
          <section className="panel client-detail__panel">
            <div className="panel__head">
              <div>
                <h2 className="panel__title">Projects</h2>
                <p className="client-detail__hint">
                  Organize API work under projects for this client.
                </p>
              </div>
              {allowCreateProjects && (
                <button
                  type="button"
                  className="client-detail__add-btn"
                  onClick={() => setShowProjectForm((v) => !v)}
                >
                  {showProjectForm ? 'Cancel' : '+ New project'}
                </button>
              )}
            </div>

            {allowCreateProjects && showProjectForm && (
              <AddProjectForm
                clientId={clientId}
                onCreated={(project) => {
                  setProjects((prev) => [project, ...prev])
                  setShowProjectForm(false)
                  toast.success('Project created successfully')
                }}
              />
            )}

            {projects.length === 0 ? (
              <p className="client-detail__empty">No projects yet. Create one to group API work.</p>
            ) : (
              <div className="table-wrap">
                <table className="client-detail__table">
                  <thead>
                    <tr>
                      <th>Project</th>
                      <th>Description</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {projects.map((project) => (
                      <tr key={project.id}>
                        <td data-label="Project">
                          <Link
                            to={`/clients/${clientId}/projects/${project.id}`}
                            className="client-detail__project-link"
                          >
                            {project.name}
                          </Link>
                        </td>
                        <td data-label="Description">{project.description || '—'}</td>
                        <td data-label="Status">
                          <span
                            className={`status-badge status-badge--${
                              project.status === 'active' ? 'success' : 'warning'
                            }`}
                          >
                            {project.status}
                          </span>
                        </td>
                        <td data-label="Created">{formatDate(project.createdAt)}</td>
                        <td data-label="Actions">
                          <Link
                            to={`/clients/${clientId}/projects/${project.id}`}
                            className="client-detail__project-action"
                          >
                            APIs
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </DashboardLayout>
  )
}

function EditOrganizationForm({
  client,
  onCancel,
  onSaved,
}: {
  client: ClientRecord
  onCancel: () => void
  onSaved: (client: ClientRecord) => void
}) {
  const [companyName, setCompanyName] = useState(client.companyName)
  const [contactName, setContactName] = useState(client.contactName ?? '')
  const [email, setEmail] = useState(client.email)
  const [phone, setPhone] = useState(client.phone ?? '')
  const [status, setStatus] = useState<ClientStatus>(client.status)
  const [notes, setNotes] = useState(client.notes ?? '')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const updated = await updateClient(client.id, {
        companyName: companyName.trim(),
        contactName: contactName.trim() || undefined,
        email: email.trim(),
        phone: phone.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      })
      onSaved(updated)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update organization'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <section className="panel client-detail__panel client-detail__edit-panel">
      <div className="panel__head">
        <h2 className="panel__title">Edit organization</h2>
      </div>
      <form className="client-detail__form" onSubmit={handleSubmit}>
        {error && (
          <p className="client-detail__error" role="alert">
            {error}
          </p>
        )}
        <div className="client-detail__form-grid">
          <label>
            <span>Company name</span>
            <input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
          </label>
          <label>
            <span>Contact name</span>
            <input value={contactName} onChange={(e) => setContactName(e.target.value)} />
          </label>
          <label>
            <span>Email</span>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label>
            <span>Phone</span>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <label>
            <span>Status</span>
            <select value={status} onChange={(e) => setStatus(e.target.value as ClientStatus)}>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </label>
          <label className="client-detail__field--full">
            <span>Notes</span>
            <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>
        <div className="client-detail__form-actions">
          <button type="button" className="client-detail__action-btn" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="client-detail__submit" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </section>
  )
}

function EditUserForm({
  clientId,
  user,
  onCancel,
  onSaved,
}: {
  clientId: string
  user: ClientUserRecord
  onCancel: () => void
  onSaved: (user: ClientUserRecord) => void
}) {
  const [name, setName] = useState(user.name)
  const [email, setEmail] = useState(user.email)
  const [password, setPassword] = useState('')
  const [status, setStatus] = useState<ClientStatus>(user.status)
  const [canCreateApis, setCanCreateApis] = useState(user.permissions.canCreateApis)
  const [canCreateProjects, setCanCreateProjects] = useState(user.permissions.canCreateProjects)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const updated = await updateClientUser(clientId, user.id, {
        name: name.trim(),
        email: email.trim(),
        status,
        ...(password ? { password } : {}),
        permissions: { canCreateApis, canCreateProjects },
      })
      onSaved(updated)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to update user'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="client-detail__form client-detail__edit-panel" onSubmit={handleSubmit}>
      <h3 className="client-detail__form-title">Edit user: {user.name}</h3>
      {error && (
        <p className="client-detail__error" role="alert">
          {error}
        </p>
      )}
      <div className="client-detail__form-grid">
        <label>
          <span>Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          <span>New password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            placeholder="Leave blank to keep current"
          />
        </label>
        <label>
          <span>Status</span>
          <select value={status} onChange={(e) => setStatus(e.target.value as ClientStatus)}>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </label>
      </div>
      <fieldset className="client-detail__permissions">
        <legend>Permissions</legend>
        <label className="client-detail__checkbox">
          <input
            type="checkbox"
            checked={canCreateApis}
            onChange={(e) => setCanCreateApis(e.target.checked)}
          />
          <span>Can create APIs</span>
        </label>
        <label className="client-detail__checkbox">
          <input
            type="checkbox"
            checked={canCreateProjects}
            onChange={(e) => setCanCreateProjects(e.target.checked)}
          />
          <span>Can create projects</span>
        </label>
      </fieldset>
      <div className="client-detail__form-actions">
        <button type="button" className="client-detail__action-btn" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="client-detail__submit" disabled={submitting}>
          {submitting ? 'Saving…' : 'Save user'}
        </button>
      </div>
    </form>
  )
}

function PermissionBadge({ enabled }: { enabled: boolean }) {
  return (
    <span className={`perm-badge ${enabled ? 'perm-badge--yes' : 'perm-badge--no'}`}>
      {enabled ? 'Yes' : 'No'}
    </span>
  )
}

function AddUserForm({
  clientId,
  onCreated,
}: {
  clientId: string
  onCreated: (user: ClientUserRecord) => void
}) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [canCreateApis, setCanCreateApis] = useState(true)
  const [canCreateProjects, setCanCreateProjects] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const user = await createClientUser(clientId, {
        name: name.trim(),
        email: email.trim(),
        password,
        permissions: { canCreateApis, canCreateProjects },
      })
      onCreated(user)
      setName('')
      setEmail('')
      setPassword('')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to add user'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="client-detail__form" onSubmit={handleSubmit}>
      {error && (
        <p className="client-detail__error" role="alert">
          {error}
        </p>
      )}
      <div className="client-detail__form-grid">
        <label>
          <span>Full name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label>
          <span>Email</span>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
          />
        </label>
      </div>
      <fieldset className="client-detail__permissions">
        <legend>Permissions</legend>
        <label className="client-detail__checkbox">
          <input
            type="checkbox"
            checked={canCreateApis}
            onChange={(e) => setCanCreateApis(e.target.checked)}
          />
          <span>Can create APIs</span>
        </label>
        <label className="client-detail__checkbox">
          <input
            type="checkbox"
            checked={canCreateProjects}
            onChange={(e) => setCanCreateProjects(e.target.checked)}
          />
          <span>Can create projects</span>
        </label>
      </fieldset>
      <button type="submit" className="client-detail__submit" disabled={submitting}>
        {submitting ? 'Adding…' : 'Add user'}
      </button>
    </form>
  )
}

function AddProjectForm({
  clientId,
  onCreated,
}: {
  clientId: string
  onCreated: (project: ProjectRecord) => void
}) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const project = await createProject(clientId, {
        name: name.trim(),
        description: description.trim() || undefined,
      })
      onCreated(project)
      setName('')
      setDescription('')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create project'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="client-detail__form" onSubmit={handleSubmit}>
      {error && (
        <p className="client-detail__error" role="alert">
          {error}
        </p>
      )}
      <div className="client-detail__form-grid">
        <label>
          <span>Project name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </label>
        <label className="client-detail__field--full">
          <span>Description</span>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional project description"
          />
        </label>
      </div>
      <button type="submit" className="client-detail__submit" disabled={submitting}>
        {submitting ? 'Creating…' : 'Create project'}
      </button>
    </form>
  )
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
