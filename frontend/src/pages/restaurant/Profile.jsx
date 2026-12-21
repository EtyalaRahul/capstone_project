import { useEffect, useMemo, useState } from 'react'
import {
  createRestaurant,
  fetchMyRestaurant,
  updateRestaurant,
} from '../../api/restaurantOwnerApi.js'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'

const initial = {
  name: '',
  description: '',
  cuisineTypes: '',
  phone: '',
  openingTime: '',
  closingTime: '',
  deliveryTime: 30,
  minimumOrder: 0,
  isOpen: true,
  street: '',
  city: '',
  state: '',
  postalCode: '',
  landmark: '',
}

function Profile() {
  const [restaurant, setRestaurant] = useState(null)
  const [form, setForm] = useState(initial)
  const [image, setImage] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isDragging, setIsDragging] = useState(false)

  const mode = useMemo(() => (restaurant ? 'edit' : 'create'), [restaurant])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchMyRestaurant()
      const own = response.data || null
      setRestaurant(own)
      if (own) {
        setForm({
          name: own.name || '',
          description: own.description || '',
          cuisineTypes: (own.cuisineTypes || []).join(', '),
          phone: own.phone || '',
          openingTime: own.openingTime || '',
          closingTime: own.closingTime || '',
          deliveryTime: own.deliveryTime || 30,
          minimumOrder: own.minimumOrder || 0,
          isOpen: own.isOpen !== false,
          street: own.address?.street || '',
          city: own.address?.city || '',
          state: own.address?.state || '',
          postalCode: own.address?.postalCode || '',
          landmark: own.address?.landmark || '',
        })
      }
    } catch (err) {
      if (err?.response?.status === 403) {
        setError(err?.response?.data?.message || 'Account approval pending')
      } else {
        setError(err?.response?.data?.message || 'Failed to load restaurant profile')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const handleImagePick = (files) => {
    const file = files?.[0] || null
    setImage(file)
  }

  const submit = async (event) => {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('name', form.name)
      formData.append('description', form.description)
      formData.append('phone', form.phone)
      formData.append('openingTime', form.openingTime)
      formData.append('closingTime', form.closingTime)
      formData.append('deliveryTime', Number(form.deliveryTime))
      formData.append('minimumOrder', Number(form.minimumOrder))
      if (mode === 'edit' && restaurant?.approvalStatus === 'APPROVED') {
        formData.append('isOpen', String(form.isOpen))
      }
      formData.append('cuisineTypes', JSON.stringify(form.cuisineTypes.split(',').map((x) => x.trim()).filter(Boolean)))
      formData.append('address', JSON.stringify({
        street: form.street,
        city: form.city,
        state: form.state,
        postalCode: form.postalCode,
        landmark: form.landmark,
      }))

      if (image) {
        formData.append('image', image)
      }

      let response
      if (mode === 'create') {
        response = await createRestaurant(formData)
      } else {
        response = await updateRestaurant(restaurant._id, formData)
      }

      setRestaurant(response.data)
      if (response?.data?.approvalStatus === 'PENDING') {
        setMessage('Profile submitted successfully. Waiting for admin approval.')
      } else {
        setMessage('Restaurant profile saved successfully')
      }
    } catch (err) {
      if (err?.response?.status === 409) {
        setError('Restaurant already exists. Loaded your existing profile.')
        await load()
      } else {
        setError(err?.response?.data?.message || 'Failed to save profile')
      }
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <Loader text="Loading profile..." />
  if (error && !restaurant) return <ErrorState message={error} onRetry={load} />

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Restaurant Profile</h1>
        <p>{mode === 'create' ? 'Create your restaurant profile' : 'Update your restaurant information'}</p>
        {restaurant?.rejectionReason && (
          <p className="form-error">Review feedback: {restaurant.rejectionReason}</p>
        )}
      </div>

      <form className="auth-form" onSubmit={submit}>
        <Input label="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
        <Input label="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        <Input label="Cuisine Types (comma separated)" value={form.cuisineTypes} onChange={(e) => setForm((p) => ({ ...p, cuisineTypes: e.target.value }))} required />
        <Input label="Phone" value={form.phone} onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))} required />
        <Input label="Opening Time" type="time" value={form.openingTime} onChange={(e) => setForm((p) => ({ ...p, openingTime: e.target.value }))} />
        <Input label="Closing Time" type="time" value={form.closingTime} onChange={(e) => setForm((p) => ({ ...p, closingTime: e.target.value }))} />
        <Input label="Delivery Time (mins)" type="number" value={form.deliveryTime} onChange={(e) => setForm((p) => ({ ...p, deliveryTime: e.target.value }))} />
        <Input label="Minimum Order" type="number" value={form.minimumOrder} onChange={(e) => setForm((p) => ({ ...p, minimumOrder: e.target.value }))} />
        {mode === 'edit' && restaurant?.approvalStatus === 'APPROVED' && (
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              checked={form.isOpen}
              onChange={(e) => setForm((previous) => ({ ...previous, isOpen: e.target.checked }))}
            />
            Open for customer orders
          </label>
        )}
        <Input label="Street" value={form.street} onChange={(e) => setForm((p) => ({ ...p, street: e.target.value }))} required />
        <Input label="City" value={form.city} onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))} required />
        <Input label="State" value={form.state} onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))} required />
        <Input label="Postal Code" value={form.postalCode} onChange={(e) => setForm((p) => ({ ...p, postalCode: e.target.value }))} required />
        <Input label="Landmark" value={form.landmark} onChange={(e) => setForm((p) => ({ ...p, landmark: e.target.value }))} />

        <div className="input-group">
          <label htmlFor="restaurantImage" className="input-label">Restaurant Image</label>
          <div
            className={`file-dropzone ${isDragging ? 'file-dropzone--active' : ''}`}
            onDragOver={(e) => {
              e.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setIsDragging(false)
              handleImagePick(e.dataTransfer.files)
            }}
          >
            <input
              id="restaurantImage"
              type="file"
              accept="image/*"
              onChange={(e) => handleImagePick(e.target.files)}
              className="file-dropzone__input"
            />
            <div className="file-dropzone__content">
              <span className="file-dropzone__title">Drag and drop image here</span>
              <span className="file-dropzone__hint">or click to browse from your device</span>
              {image && <span className="file-dropzone__file">Selected: {image.name}</span>}
            </div>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}
        {message && <p className="form-success">{message}</p>}
        <Button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Profile'}</Button>
      </form>
    </section>
  )
}

export default Profile
