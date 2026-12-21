import { Link } from 'react-router-dom'
import { useState } from 'react'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { ROLES } from '../../constants/roles.js'

function Register() {
  const { register, isLoading } = useAuth()
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: ROLES.CUSTOMER,
    vehicleType: 'BIKE',
    vehicleNumber: '',
    serviceablePincodes: '',
  })
  const [errorMessage, setErrorMessage] = useState('')

  const publicRoles = [ROLES.CUSTOMER, ROLES.RESTAURANT_OWNER, ROLES.DELIVERY_PARTNER]

  const handleChange = (event) => {
    const { name, value } = event.target
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }))
  }

  const validateForm = () => {
    const emailRegex = /[^\s@]+@[^\s@]+\.[^\s@]+/
    const phoneRegex = /^[0-9]{10,15}$/

    const requiredFields = ['firstName', 'lastName', 'email', 'phone', 'password', 'confirmPassword', 'role']
    for (const field of requiredFields) {
      if (!formData[field]) {
        return 'All fields are required.'
      }
    }

    if (!emailRegex.test(formData.email)) {
      return 'Please enter a valid email address.'
    }

    if (!phoneRegex.test(formData.phone)) {
      return 'Phone number must contain 10 to 15 digits.'
    }

    if (formData.password.length < 8) {
      return 'Password must be at least 8 characters long.'
    }

    if (formData.password !== formData.confirmPassword) {
      return 'Password and confirm password do not match.'
    }

    if (!publicRoles.includes(formData.role)) {
      return 'Selected role is not allowed for public registration.'
    }

    if (formData.role === ROLES.DELIVERY_PARTNER) {
      if (!formData.vehicleNumber.trim() || !formData.serviceablePincodes.trim()) {
        return 'Vehicle number and at least one serviceable pincode are required.'
      }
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

    const payload = {
      firstName: formData.firstName.trim(),
      lastName: formData.lastName.trim(),
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      password: formData.password,
      role: formData.role,
    }

    if (formData.role === ROLES.DELIVERY_PARTNER) {
      payload.deliveryProfile = {
        vehicleType: formData.vehicleType,
        vehicleNumber: formData.vehicleNumber.trim(),
        serviceablePincodes: formData.serviceablePincodes
          .split(',')
          .map((pincode) => pincode.trim())
          .filter(Boolean),
      }
    }

    const result = await register(payload)

    if (!result.success) {
      setErrorMessage(result.message)
    }
  }

  return (
    <section className="auth-section">
      <div className="container auth-card">
        <h1>Register</h1>
        <p className="auth-subtitle">Create your account to get started.</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <Input
            id="register-first-name"
            name="firstName"
            label="First Name"
            placeholder="John"
            value={formData.firstName}
            onChange={handleChange}
            required
          />
          <Input
            id="register-last-name"
            name="lastName"
            label="Last Name"
            placeholder="Doe"
            value={formData.lastName}
            onChange={handleChange}
            required
          />
          <Input
            id="register-email"
            name="email"
            type="email"
            label="Email"
            placeholder="you@example.com"
            value={formData.email}
            onChange={handleChange}
            required
          />
          <Input
            id="register-phone"
            name="phone"
            type="tel"
            label="Phone"
            placeholder="9876543210"
            value={formData.phone}
            onChange={handleChange}
            required
          />
          <Input
            id="register-password"
            name="password"
            type="password"
            label="Password"
            placeholder="At least 8 characters"
            minLength="8"
            value={formData.password}
            onChange={handleChange}
            required
          />
          <Input
            id="register-confirm-password"
            name="confirmPassword"
            type="password"
            label="Confirm Password"
            placeholder="Confirm your password"
            value={formData.confirmPassword}
            onChange={handleChange}
            required
          />

          <div className="input-group">
            <label htmlFor="register-role" className="input-label">
              Role
            </label>
            <select
              id="register-role"
              name="role"
              className="input"
              value={formData.role}
              onChange={handleChange}
              required
            >
              <option value={ROLES.CUSTOMER}>Customer</option>
              <option value={ROLES.RESTAURANT_OWNER}>Restaurant Owner</option>
              <option value={ROLES.DELIVERY_PARTNER}>Delivery Partner</option>
            </select>
          </div>

          {formData.role === ROLES.DELIVERY_PARTNER && (
            <>
              <div className="input-group">
                <label htmlFor="register-vehicle-type" className="input-label">Vehicle Type</label>
                <select
                  id="register-vehicle-type"
                  name="vehicleType"
                  className="input"
                  value={formData.vehicleType}
                  onChange={handleChange}
                >
                  <option value="BIKE">Bike</option>
                  <option value="SCOOTER">Scooter</option>
                  <option value="BICYCLE">Bicycle</option>
                  <option value="CAR">Car</option>
                </select>
              </div>
              <Input
                name="vehicleNumber"
                label="Vehicle Number"
                value={formData.vehicleNumber}
                onChange={handleChange}
                required
              />
              <Input
                name="serviceablePincodes"
                label="Serviceable Pincodes"
                placeholder="520001, 520002"
                value={formData.serviceablePincodes}
                onChange={handleChange}
                required
              />
            </>
          )}

          {errorMessage && <p className="form-error">{errorMessage}</p>}

          <Button type="submit" fullWidth disabled={isLoading}>
            {isLoading ? 'Registering...' : 'Register'}
          </Button>

          <p className="auth-link-text">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      </div>
    </section>
  )
}

export default Register
