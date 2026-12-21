import { Link, useLocation } from 'react-router-dom'
import { useState } from 'react'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

function Login() {
  const location = useLocation()
  const { login, isLoading } = useAuth()
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })
  const [errorMessage, setErrorMessage] = useState('')

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const validateForm = () => {
    const emailRegex = /[^\s@]+@[^\s@]+\.[^\s@]+/

    if (!formData.email || !formData.password) {
      return 'Email and password are required.'
    }

    if (!emailRegex.test(formData.email)) {
      return 'Please enter a valid email address.'
    }

    if (formData.password.length < 5) {
      return 'Password must be at least 5 characters long.'
    }

    return ''
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setErrorMessage('')

    const validationError = validateForm()
    if (validationError) {
      setErrorMessage(validationError)
      return
    }

    const result = await login(formData)

    if (!result.success) {
      setErrorMessage(result.message)
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-card">
        <h1>Login</h1>
        <p className="auth-subtitle">Welcome back. Sign in to continue.</p>
        {location.state?.message && <p role="status">{location.state.message}</p>}
        <form className="auth-form" onSubmit={handleSubmit}>
          <Input
            id="login-email"
            name="email"
            type="email"
            label="Email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <Input
            id="login-password"
            name="password"
            type="password"
            label="Password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />
          <p className="auth-link-text"><Link to="/forgot-password">Forgot your password?</Link></p>

          {errorMessage && <p className="form-error">{errorMessage}</p>}

          <Button type="submit" fullWidth disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Login'}
          </Button>

          <p className="auth-link-text">
            Don&apos;t have an account? <Link to="/register">Register</Link>
          </p>
        </form>
      </div>
    </section>
  )
}

export default Login
