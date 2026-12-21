import { useState } from 'react'
import { updateProfile } from '../../api/authApi.js'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'
import { useAuth } from '../../context/AuthContext.jsx'

const emptyAddress = {
  label: 'Home',
  street: '',
  city: '',
  state: '',
  postalCode: '',
  landmark: '',
  isDefault: false,
}

function Profile() {
  const { user, refreshUser } = useAuth()
  const [firstName, setFirstName] = useState(user?.firstName || '')
  const [lastName, setLastName] = useState(user?.lastName || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [addresses, setAddresses] = useState(user?.addresses || [])
  const [address, setAddress] = useState(emptyAddress)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const addAddress = () => {
    if (!address.street || !address.city || !address.state || !address.postalCode) {
      setError('Street, city, state, and postal code are required.')
      return
    }

    const nextAddress = {
      ...address,
      isDefault: address.isDefault || addresses.length === 0,
    }
    setAddresses((current) => [
      ...current.map((item) => nextAddress.isDefault ? { ...item, isDefault: false } : item),
      nextAddress,
    ])
    setAddress(emptyAddress)
    setError('')
  }

  const removeAddress = (index) => {
    setAddresses((current) => {
      const next = current.filter((_, itemIndex) => itemIndex !== index)
      if (current[index]?.isDefault && next.length) next[0] = { ...next[0], isDefault: true }
      return next
    })
  }

  const save = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')
    try {
      await updateProfile({ firstName, lastName, phone, addresses })
      await refreshUser()
      setMessage('Profile and addresses updated successfully.')
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to update profile')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <h1>Customer Profile</h1>
        <p>Manage your contact details and delivery addresses.</p>
      </div>

      <form className="auth-form" onSubmit={save}>
        <Input label="First Name" value={firstName} onChange={(event) => setFirstName(event.target.value)} required />
        <Input label="Last Name" value={lastName} onChange={(event) => setLastName(event.target.value)} required />
        <Input label="Phone" value={phone} onChange={(event) => setPhone(event.target.value)} required />

        <h2>Saved Addresses</h2>
        {addresses.map((item, index) => (
          <article key={`${item.label}-${item.postalCode}-${index}`} className="list-card">
            <div>
              <h3>{item.label}{item.isDefault ? ' (Default)' : ''}</h3>
              <p>{item.street}, {item.city}, {item.state} - {item.postalCode}</p>
            </div>
            <Button type="button" size="sm" variant="secondary" onClick={() => removeAddress(index)}>Remove</Button>
          </article>
        ))}

        <h2>Add Address</h2>
        <Input label="Label" value={address.label} onChange={(event) => setAddress((current) => ({ ...current, label: event.target.value }))} />
        <Input label="Street" value={address.street} onChange={(event) => setAddress((current) => ({ ...current, street: event.target.value }))} />
        <Input label="City" value={address.city} onChange={(event) => setAddress((current) => ({ ...current, city: event.target.value }))} />
        <Input label="State" value={address.state} onChange={(event) => setAddress((current) => ({ ...current, state: event.target.value }))} />
        <Input label="Postal Code" value={address.postalCode} onChange={(event) => setAddress((current) => ({ ...current, postalCode: event.target.value }))} />
        <Input label="Landmark" value={address.landmark} onChange={(event) => setAddress((current) => ({ ...current, landmark: event.target.value }))} />
        <label className="checkbox-chip">
          <input type="checkbox" checked={address.isDefault} onChange={(event) => setAddress((current) => ({ ...current, isDefault: event.target.checked }))} />
          Make this the default address
        </label>
        <Button type="button" variant="secondary" onClick={addAddress}>Add Address</Button>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-success">{message}</p>}
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</Button>
      </form>
    </section>
  )
}

export default Profile