import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'
import { requestPasswordReset } from '../../api/authApi.js'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    setMessage('')
    try {
      const response = await requestPasswordReset(email.trim())
      setMessage(response.message)
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not request a password reset.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-card">
        <h1>Reset your password</h1>
        <p className="auth-subtitle">Enter the email linked to your Foodie Hub account.</p>
        <form className="auth-form" onSubmit={submit}>
          <Input
            id="forgot-password-email"
            label="Email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {error && <p className="form-error">{error}</p>}
          {message && <p role="status">{message}</p>}
          <Button type="submit" fullWidth loading={busy}>Send reset link</Button>
          <p className="auth-link-text"><Link to="/login">Back to sign in</Link></p>
        </form>
      </div>
    </section>
  )
}

export default ForgotPassword
