import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import './Login.css'
import { login } from '../services/apiService'
import { getAuthUser } from '../services/auth'
import { getDefaultPath } from '../utils/permissions'
import toast from 'react-hot-toast'
export function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    try {
      await login({ email, password })
      navigate(getDefaultPath(getAuthUser()))
      toast.success('Login successful')
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid email or password'
      toast.error(message)
    }
  }

  return (
    <div className="login-page">
      <section className="login-page__form-panel">
        <div className="login-form">
          <a href="/" className="login-form__brand">
            <span className="login-form__logo" aria-hidden="true">
              API
            </span>
            <span>Manager</span>
          </a>

          <div className="login-form__intro">
            <h1>Welcome back</h1>
            <p>Sign in to manage your APIs and clients.</p>
          </div>

          <form className="login-form__fields" onSubmit={handleSubmit}>
            <label className="login-form__field">
              <span>Email</span>
              <input
                type="email"
                name="email"
                placeholder="you@company.com"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="login-form__field">
              <span>Password</span>
              <input
                type="password"
                name="password"
                placeholder="Enter your password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <div className="login-form__row">
              <label className="login-form__remember">
                <input type="checkbox" name="remember" />
                <span>Remember me</span>
              </label>
              <a href="#forgot" className="login-form__forgot">
                Forgot password?
              </a>
            </div>

            <button type="submit" className="login-form__submit">
              Sign in
            </button>
          </form>

          <p className="login-form__footer">
            Don&apos;t have an account? <Link to="/create-admin">Create admin</Link>
          </p>
        </div>
      </section>

      <aside className="login-page__wallpaper" aria-hidden="true">
        <div className="login-page__wallpaper-overlay">
          <h2>Manage APIs with confidence</h2>
          <p>Monitor usage, control access, and scale your integrations from one place.</p>
        </div>
      </aside>
    </div>
  )
}
