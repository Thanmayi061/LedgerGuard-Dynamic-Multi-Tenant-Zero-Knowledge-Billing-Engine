import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { API_BASE } from './services/api'

async function postResetRequest(
  path: string,
  organizationId: string,
  body: Record<string, string>
) {
  const response = await fetch(`${API_BASE}/auth/password-reset/${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-tenant-id': organizationId,
    },
    body: JSON.stringify(body),
  })

  const payload = await response.json().catch(() => ({}))

  if (!response.ok || payload.success === false) {
    throw new Error(payload.message || 'Unable to process your request.')
  }

  return payload
}

function ResetLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="login-page">
      <div className="brand">
        <b className="brand-mark">L</b>ledger<span>guard</span>
      </div>
      <div className="login-layout">
        <section className="login-story">
          <div className="kicker"><i /> ACCOUNT SECURITY</div>
          <h1>Secure access.<br /><em>Peace of mind.</em></h1>
          <p>Protect your LedgerGuard workspace with a secure password reset.</p>
        </section>
        <section className="login-card">
          {children}
        </section>
      </div>
    </div>
  )
}

export function ForgotPassword() {
  const [organizationId, setOrganizationId] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setMessage('')
    setError('')

    const org = organizationId.trim()
    const normalizedEmail = email.trim().toLowerCase()

    if (!org || !normalizedEmail) {
      setError('Please enter your organization ID and email.')
      return
    }

    setLoading(true)
    try {
      await postResetRequest('request', org, { email: normalizedEmail })
      setMessage(
        'If an account exists with that email, a reset link will be sent. Check your inbox.'
      )
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send the request.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResetLayout>
      <div className="login-icon">✉</div>
      <div className="kicker">PASSWORD RECOVERY</div>
      <h2>Forgot your password?</h2>
      <p className="muted">Enter your workspace and registered email address.</p>

      <form onSubmit={submit}>
        <label htmlFor="reset-org">Organization ID</label>
        <input
          id="reset-org"
          value={organizationId}
          onChange={e => setOrganizationId(e.target.value)}
          placeholder="org_your_company"
          required
        />

        <label htmlFor="reset-email">Work email</label>
        <input
          id="reset-email"
          type="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
          placeholder="you@company.com"
          required
        />

        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="info" role="status">{message}</div>}

        <button className="primary full" disabled={loading}>
          {loading ? 'Sending...' : 'Send reset link'} <span>→</span>
        </button>
      </form>

      <p className="muted"><Link to="/login">← Back to sign in</Link></p>
    </ResetLayout>
  )
}

export function ResetPassword() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const token = searchParams.get('token') || ''
  const organizationId = searchParams.get('organizationId') || ''

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!token || !organizationId) {
      setError('This reset link is incomplete. Request a new password reset.')
      return
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    if (password !== confirmPassword) {
      setError('The passwords do not match.')
      return
    }

    setLoading(true)
    try {
      await postResetRequest('confirm', organizationId, {
        token,
        newPassword: password,
      })
      setMessage('Your password has been reset successfully. You can now sign in.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to reset your password.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <ResetLayout>
      <div className="login-icon">↻</div>
      <div className="kicker">NEW PASSWORD</div>
      <h2>Reset your password</h2>
      <p className="muted">Choose a new password for your workspace account.</p>

      <form onSubmit={submit}>
        <label htmlFor="new-password">New password</label>
        <input
          id="new-password"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          placeholder="At least 6 characters"
          minLength={6}
          required
        />

        <label htmlFor="confirm-password">Confirm password</label>
        <input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          value={confirmPassword}
          onChange={e => setConfirmPassword(e.target.value)}
          placeholder="Enter password again"
          required
        />

        {error && <div className="error" role="alert">{error}</div>}
        {message && <div className="info" role="status">{message}</div>}

        {!message && (
          <button className="primary full" disabled={loading}>
            {loading ? 'Resetting...' : 'Update password'} <span>→</span>
          </button>
        )}
      </form>

      {message ? (
        <button className="primary full" onClick={() => navigate('/login')}>
          Go to sign in →
        </button>
      ) : (
        <p className="muted"><Link to="/forgot-password">Request another reset link</Link></p>
      )}
    </ResetLayout>
  )
}
