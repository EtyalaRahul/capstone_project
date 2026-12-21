import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'
import { resetPassword } from '../../api/authApi.js'

function ResetPassword() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') || ''
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    setMessage('')
    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }
    setBusy(true)
    try {
      const response = await resetPassword(token, password)
      setMessage(response.message)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not reset your password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-card">
        <h1>Choose a new password</h1>
        <p className="auth-subtitle">Reset links expire after 15 minutes and can only be used once.</p>
        {token ? (
          <form className="auth-form" onSubmit={submit}>
            <Input
              id="reset-password"
              label="New password"
              type="password"
              minLength="8"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
            <Input
              id="reset-password-confirm"
              label="Confirm new password"
              type="password"
              minLength="8"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
            />
            {error && <p className="form-error">{error}</p>}
            {message && <p role="status">{message}</p>}
            <Button type="submit" fullWidth loading={busy}>Reset password</Button>
          </form>
        ) : (
          <p className="form-error">This reset link is incomplete. Request a new link.</p>
        )}
        <p className="auth-link-text"><Link to="/login">Back to sign in</Link></p>
      </div>
    </section>
  )
}

export default ResetPassword
