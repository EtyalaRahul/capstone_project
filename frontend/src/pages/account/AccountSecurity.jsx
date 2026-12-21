import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'
import { changePassword } from '../../api/authApi.js'
import { useAuth } from '../../context/AuthContext.jsx'

function AccountSecurity() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    setError('')
    if (newPassword !== confirmPassword) {
      setError('New passwords do not match.')
      return
    }
    setBusy(true)
    try {
      await changePassword(currentPassword, newPassword)
      logout()
      navigate('/login', { replace: true, state: { message: 'Password changed. Sign in with your new password.' } })
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not change your password.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <h1>Account security</h1>
        <p>Changing your password signs out all existing sessions.</p>
      </div>
      <form className="detail-surface auth-form" onSubmit={submit}>
        <Input
          label="Current password"
          type="password"
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
          required
        />
        <Input
          label="New password"
          type="password"
          minLength="8"
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
          required
        />
        <Input
          label="Confirm new password"
          type="password"
          minLength="8"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
        {error && <p className="form-error">{error}</p>}
        <Button type="submit" loading={busy}>Change password</Button>
      </form>
    </section>
  )
}

export default AccountSecurity
