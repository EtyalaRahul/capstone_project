import { useState } from 'react'
import { useAuth } from '../../context/AuthContext.jsx'
import { updateProfile } from '../../api/profileApi.js'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import { submitDeliveryApplication } from '../../api/deliveryApi.js'

function Profile() {
  const { user, refreshUser } = useAuth()
  const initialProfile = user?.deliveryProfile || {}

  const [vehicleType, setVehicleType] = useState(initialProfile.vehicleType || 'BIKE')
  const [vehicleNumber, setVehicleNumber] = useState(initialProfile.vehicleNumber || '')
  const [serviceablePincodes, setServiceablePincodes] = useState((initialProfile.serviceablePincodes || []).join(', '))
  const [isAvailable, setIsAvailable] = useState(Boolean(initialProfile.isAvailable))
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [identityDocument, setIdentityDocument] = useState(null)
  const [vehicleDocument, setVehicleDocument] = useState(null)
  const [applicationSaving, setApplicationSaving] = useState(false)
  const [applicationMessage, setApplicationMessage] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      await updateProfile({
        deliveryProfile: {
          isAvailable,
        },
      })
      await refreshUser()
      setMessage('Delivery profile updated successfully.')
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update delivery profile')
    } finally {
      setSaving(false)
    }
  }

  const submitApplication = async (event) => {
    event.preventDefault()
    setApplicationSaving(true)
    setError('')
    setApplicationMessage('')
    try {
      await submitDeliveryApplication({
        vehicleType,
        vehicleNumber,
        serviceablePincodes,
        identityDocument,
        vehicleDocument,
      })
      await refreshUser()
      setApplicationMessage('Application submitted. Foodie Hub will review your details and documents.')
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not submit the delivery application')
    } finally {
      setApplicationSaving(false)
    }
  }

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Delivery Profile</h1>
        <p>Manage your service area and availability.</p>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <input
            type="checkbox"
            checked={isAvailable}
            disabled={user?.isApproved !== 'APPROVED'}
            onChange={(e) => setIsAvailable(e.target.checked)}
          />
          Available for delivery
        </label>

        {user?.isApproved !== 'APPROVED' && (
          <p className="form-error">Availability is disabled until admin approval. Status: {user?.isApproved}</p>
        )}

        {error && <p className="form-error">{error}</p>}
        {message && <p style={{ color: 'var(--color-success)' }}>{message}</p>}
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</Button>
      </form>

      <form className="detail-surface auth-form" onSubmit={submitApplication}>
        <h2>Delivery partner application</h2>
        <p>Upload clear images of your identity proof and vehicle registration. These files are private and visible only to authorized reviewers.</p>
        <p>Application status: <strong>{user?.isApproved || 'PENDING'}</strong></p>
        {user?.deliveryProfile?.applicationRejectionReason && (
          <p className="form-error">Review feedback: {user.deliveryProfile.applicationRejectionReason}</p>
        )}
        {user?.isApproved !== 'APPROVED' && (
          <>
            <div className="input-group">
              <label htmlFor="vehicleType" className="input-label">Vehicle Type</label>
              <select id="vehicleType" className="input" value={vehicleType} onChange={(event) => setVehicleType(event.target.value)}>
                <option value="BIKE">Bike</option>
                <option value="SCOOTER">Scooter</option>
                <option value="BICYCLE">Bicycle</option>
                <option value="CAR">Car</option>
              </select>
            </div>
            <Input label="Vehicle Number" value={vehicleNumber} onChange={(event) => setVehicleNumber(event.target.value)} required />
            <Input
              label="Serviceable PIN codes (comma separated)"
              value={serviceablePincodes}
              onChange={(event) => setServiceablePincodes(event.target.value)}
              required
            />
            <Input
              label="Identity document image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setIdentityDocument(event.target.files?.[0] || null)}
              required
            />
            <Input
              label="Vehicle registration image"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setVehicleDocument(event.target.files?.[0] || null)}
              required
            />
            <Button type="submit" loading={applicationSaving}>
              {user?.isApproved === 'REJECTED' ? 'Resubmit application' : 'Submit application'}
            </Button>
          </>
        )}
        {applicationMessage && <p role="status">{applicationMessage}</p>}
      </form>
    </section>
  )
}

export default Profile
