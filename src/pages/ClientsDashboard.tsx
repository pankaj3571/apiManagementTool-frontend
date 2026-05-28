import { useEffect, useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import {
  deleteClient,
  listClients,
  updateClient,
  type ClientRecord,
  type ClientStatus,
} from '../services/apiService'
import { getAuthUser } from '../services/auth'
import { canViewAllClients, getDefaultPath } from '../utils/permissions'
import './ClientsDashboard.css'

export function ClientsDashboard() {
  const authUser = getAuthUser()
  const [clients, setClients] = useState<ClientRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [editingClient, setEditingClient] = useState<ClientRecord | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  useEffect(() => {
    listClients()
      .then(setClients)
      .catch((err) => {
        const message = err instanceof Error ? err.message : 'Failed to load clients'
        toast.error(message)
      })
      .finally(() => setLoading(false))
  }, [])

  if (!canViewAllClients(authUser)) {
    return <Navigate to={getDefaultPath(authUser)} replace />
  }

  return (
    <DashboardLayout>
      <div className="clients-dashboard">
        <header className="clients-dashboard__header">
          <div>
            <h1 className="clients-dashboard__title">Clients</h1>
            <p className="clients-dashboard__subtitle">
              Manage client organizations, their team members, and projects.
            </p>
          </div>
          <Link to="/clients/create" className="clients-dashboard__cta">
            + Onboard client
          </Link>
        </header>

        {editingClient && (
          <EditClientModal
            client={editingClient}
            onClose={() => setEditingClient(null)}
            onSaved={(updated) => {
              setClients((prev) => prev.map((c) => (c.id === updated.id ? updated : c)))
              setEditingClient(null)
              toast.success('Client updated')
            }}
          />
        )}

        <section className="panel clients-dashboard__panel">
          <div className="panel__head">
            <h2 className="panel__title">All clients</h2>
            <span className="panel__count">{clients.length} clients</span>
          </div>

          {loading ? (
            <p className="clients-dashboard__empty">Loading clients…</p>
          ) : clients.length === 0 ? (
            <div className="clients-dashboard__empty">
              <p>No clients onboarded yet.</p>
              <Link to="/clients/create">Onboard your first client</Link>
            </div>
          ) : (
            <div className="table-wrap">
              <table className="clients-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Contact</th>
                    <th>Email</th>
                    <th>Status</th>
                    <th>Onboarded</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client) => (
                    <tr key={client.id}>
                      <td data-label="Company">
                        <Link to={`/clients/${client.id}`} className="clients-table__link">
                          {client.companyName}
                        </Link>
                      </td>
                      <td data-label="Contact">{client.contactName || '—'}</td>
                      <td data-label="Email">{client.email}</td>
                      <td data-label="Status">
                        <span
                          className={`status-badge status-badge--${
                            client.status === 'active' ? 'success' : 'warning'
                          }`}
                        >
                          {client.status}
                        </span>
                      </td>
                      <td data-label="Onboarded">{formatDate(client.createdAt)}</td>
                      <td data-label="Actions">
                        <div className="clients-table__actions">
                          <Link to={`/clients/${client.id}`} className="clients-table__action">
                            Manage
                          </Link>
                          <button
                            type="button"
                            className="clients-table__action clients-table__action--btn"
                            onClick={() => setEditingClient(client)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="clients-table__action clients-table__action--danger"
                            disabled={deletingId === client.id}
                            onClick={async () => {
                              if (
                                !window.confirm(
                                  `Delete "${client.companyName}"? All users, projects, and APIs will be removed.`
                                )
                              ) {
                                return
                              }
                              setDeletingId(client.id)
                              try {
                                await deleteClient(client.id)
                                setClients((prev) => prev.filter((c) => c.id !== client.id))
                                if (editingClient?.id === client.id) setEditingClient(null)
                                toast.success('Client deleted')
                              } catch (err) {
                                const message =
                                  err instanceof Error ? err.message : 'Failed to delete client'
                                toast.error(message)
                              } finally {
                                setDeletingId(null)
                              }
                            }}
                          >
                            {deletingId === client.id ? 'Deleting…' : 'Delete'}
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
      </div>
    </DashboardLayout>
  )
}

function EditClientModal({
  client,
  onClose,
  onSaved,
}: {
  client: ClientRecord
  onClose: () => void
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
      const message = err instanceof Error ? err.message : 'Failed to update client'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="clients-modal" role="dialog" aria-modal="true" aria-labelledby="edit-client-title">
      <div className="clients-modal__backdrop" onClick={onClose} aria-hidden="true" />
      <form className="clients-modal__card panel" onSubmit={handleSubmit}>
        <div className="panel__head">
          <h2 id="edit-client-title" className="panel__title">
            Edit client
          </h2>
          <button type="button" className="clients-modal__close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="clients-modal__body">
          {error && (
            <p className="clients-modal__error" role="alert">
              {error}
            </p>
          )}
          <div className="clients-modal__grid">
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
            <label className="clients-modal__field--full">
              <span>Notes</span>
              <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="clients-modal__footer">
          <button type="button" className="clients-modal__btn clients-modal__btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="clients-modal__btn clients-modal__btn--primary" disabled={submitting}>
            {submitting ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  )
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
