import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import './CreateAdmin.css'
import { createAdmin } from '../services/apiService'

export function CreateAdmin() {
  const navigate = useNavigate()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [mobile, setMobile] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')

  const isFormComplete =
    name.trim() !== '' &&
    email.trim() !== '' &&
    mobile.trim() !== '' &&
    password.length >= 6 &&
    confirmPassword.length >= 6 &&
    password === confirmPassword

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    if (password.length < 6) {
      setError('Password must be at least 6 characters.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    try {
      await createAdmin({ name, email, mobile, password })
      toast.success('Admin account created successfully')
      navigate('/login')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to create admin account'
      setError(message)
      toast.error(message)
    }
  }

  return (
    <div className="create-admin-page">
      <section className="create-admin-page__form-panel">
        <div className="create-admin-form">
          <Link to="/login" className="create-admin-form__brand">
            <span className="create-admin-form__logo" aria-hidden="true">
              API
            </span>
            <span>Manager</span>
          </Link>

          <div className="create-admin-form__intro">
            <h1>Create admin account</h1>
            <p>Set up a new administrator to manage APIs and clients.</p>
          </div>

          <form className="create-admin-form__fields" onSubmit={handleSubmit}>
            {error && (
              <p className="create-admin-form__error" role="alert">
                {error}
              </p>
            )}

            <label className="create-admin-form__field">
              <span>Full name</span>
              <input
                type="text"
                name="name"
                placeholder="John Doe"
                autoComplete="name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="create-admin-form__field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                placeholder="admin@company.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="create-admin-form__field">
              <span>Mobile</span>
              <input
                type="number"
                name="mobile"
                placeholder="+1 555 000 0000"
                autoComplete="tel"
                required
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </label>

            <label className="create-admin-form__field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                placeholder="At least 6 characters"
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <label className="create-admin-form__field">
              <span>Confirm password</span>
              <input
                type="password"
                name="confirmPassword"
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </label>

            <button
              type="submit"
              className="create-admin-form__submit"
              disabled={!isFormComplete}
            >
              Create admin
            </button>
          </form>

          <p className="create-admin-form__footer">
            Already have an account? <Link to="/login">Sign in</Link>
          </p>
        </div>
      </section>

      <aside className="create-admin-page__wallpaper" aria-hidden="true">
        <div className="create-admin-page__wallpaper-overlay">
          <h2>Build your admin team</h2>
          <p>Create trusted administrators who can manage access, APIs, and client integrations.</p>
        </div>
      </aside>
    </div>
  )
}
