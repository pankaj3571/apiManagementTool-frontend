import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import { createClient, type ClientStatus } from '../services/apiService'
import './OnboardClient.css'

export function OnboardClient() {
  const navigate = useNavigate()
  const [companyName, setCompanyName] = useState('')
  const [contactName, setContactName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [status, setStatus] = useState<ClientStatus>('active')
  const [notes, setNotes] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isFormComplete = companyName.trim() !== '' && email.trim() !== ''

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (!isFormComplete) {
      setError('Company name and email are required.')
      return
    }

    setSubmitting(true)
    try {
      await createClient({
        companyName: companyName.trim(),
        contactName: contactName.trim() || undefined,
        email: email.trim(),
        phone: phone.trim() || undefined,
        status,
        notes: notes.trim() || undefined,
      })
      toast.success('Client onboarded successfully')
      navigate('/clients')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to onboard client'
      setError(message)
      toast.error(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <DashboardLayout>
      <div className="onboard-client">
        <header className="onboard-client__header">
          <div>
            <Link to="/clients" className="onboard-client__back">
              ← Back to clients
            </Link>
            <h1 className="onboard-client__title">Onboard new client</h1>
            <p className="onboard-client__subtitle">
              Add a client organization and primary contact details.
            </p>
          </div>
        </header>

        <form className="onboard-client__form panel" onSubmit={handleSubmit}>
          {error && (
            <p className="onboard-client__error" role="alert">
              {error}
            </p>
          )}

          <div className="onboard-client__grid">
            <label className="onboard-client__field">
              <span>Company name</span>
              <input
                type="text"
                name="companyName"
                placeholder="Acme Corp"
                autoComplete="organization"
                required
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </label>

            <label className="onboard-client__field">
              <span>Contact name</span>
              <input
                type="text"
                name="contactName"
                placeholder="Jane Smith"
                autoComplete="name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
              />
            </label>

            <label className="onboard-client__field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                placeholder="contact@acme.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="onboard-client__field">
              <span>Phone</span>
              <input
                type="tel"
                name="phone"
                placeholder="+1 555 000 0000"
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>

            <label className="onboard-client__field">
              <span>Status</span>
              <select
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ClientStatus)}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </label>
          </div>

          <label className="onboard-client__field onboard-client__field--full">
            <span>Notes</span>
            <textarea
              name="notes"
              placeholder="Integration details, billing notes, etc."
              rows={4}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </label>

          <div className="onboard-client__actions">
            <Link to="/clients" className="onboard-client__cancel">
              Cancel
            </Link>
            <button
              type="submit"
              className="onboard-client__submit"
              disabled={!isFormComplete || submitting}
            >
              {submitting ? 'Onboarding…' : 'Onboard client'}
            </button>
          </div>
        </form>
      </div>
    </DashboardLayout>
  )
}
