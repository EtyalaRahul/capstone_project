import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchRestaurantMenu } from '../../api/menuApi.js'
import {
  createFood,
  deleteFood,
  fetchMyRestaurant,
  toggleFoodAvailability,
  updateFood,
} from '../../api/restaurantOwnerApi.js'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'

const emptyForm = {
  name: '',
  description: '',
  price: '',
  category: '',
  isVegetarian: false,
  isAvailable: true,
  preparationTime: 20,
}

function MenuManager() {
  const [restaurant, setRestaurant] = useState(null)
  const [menu, setMenu] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [image, setImage] = useState(null)
  const [editing, setEditing] = useState(null)
  const [deleteCandidate, setDeleteCandidate] = useState(null)
  const [isDragging, setIsDragging] = useState(false)

  const title = useMemo(() => (editing ? 'Edit food item' : 'Add food item'), [editing])

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const own = (await fetchMyRestaurant()).data
      if (!own) {
        setRestaurant(null)
        setMenu([])
        return
      }
      setRestaurant(own)

      if (own.approvalStatus !== 'APPROVED' || !own.isActive) {
        setMenu([])
        return
      }

      const menuResponse = await fetchRestaurantMenu(own._id, { limit: 100 })
      setMenu(menuResponse.data || [])
    } catch (err) {
      if (err?.response?.status === 403) {
        setError(err?.response?.data?.message || 'Account approval pending')
      } else {
        setError(err?.response?.data?.message || 'Failed to load menu manager')
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setImage(null)
    setEditing(null)
  }

  const handleImagePick = (files) => {
    const file = files?.[0] || null
    setImage(file)
  }

  const startEdit = (food) => {
    setEditing(food)
    setForm({
      name: food.name || '',
      description: food.description || '',
      price: food.price || '',
      category: food.category || '',
      isVegetarian: Boolean(food.isVegetarian),
      isAvailable: Boolean(food.isAvailable),
      preparationTime: food.preparationTime || 20,
    })
  }

  const submit = async (event) => {
    event.preventDefault()
    if (!restaurant) return

    setSaving(true)
    setError('')
    try {
      const formData = new FormData()
      Object.entries(form).forEach(([key, value]) => {
        formData.append(key, value)
      })
      if (image) {
        formData.append('image', image)
      }

      let savedFood = null
      if (editing) {
        const response = await updateFood(editing._id, formData)
        savedFood = response?.data || null
      } else {
        const response = await createFood(restaurant._id, formData)
        savedFood = response?.data || null
      }

      if (savedFood) {
        setMenu((prev) => {
          if (editing) {
            return prev.map((item) => (item._id === savedFood._id ? savedFood : item))
          }
          return [savedFood, ...prev]
        })
      }

      resetForm()
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to save food item')
    } finally {
      setSaving(false)
    }
  }

  const onDelete = async () => {
    if (!deleteCandidate) return
    try {
      await deleteFood(deleteCandidate._id)
      setDeleteCandidate(null)
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to delete food item')
    }
  }

  const onToggleAvailability = async (food) => {
    try {
      await toggleFoodAvailability(food._id, !food.isAvailable)
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update availability')
    }
  }

  if (loading) return <Loader text="Loading menu manager..." />
  if (error && !restaurant) return <ErrorState message={error} onRetry={load} />

  if (!restaurant) {
    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Menu Management</h1>
          <p>Create your restaurant profile to continue.</p>
        </div>
        <EmptyState title="No restaurant profile" description="Set up your restaurant details first." />
        <div style={{ marginTop: '1rem' }}>
          <Link className="btn btn--primary btn--md" to="/restaurant/profile">Create Profile</Link>
        </div>
      </section>
    )
  }

  if (restaurant.approvalStatus !== 'APPROVED' || !restaurant.isActive) {
    const isPending = restaurant.approvalStatus === 'PENDING'
    const isRejected = restaurant.approvalStatus === 'REJECTED'
    const title = isPending
      ? 'Waiting For Admin Approval'
      : isRejected
        ? 'Approval Rejected'
        : 'Restaurant Inactive'
    const description = isPending
      ? 'Menu management will be enabled after admin approves your restaurant profile.'
      : isRejected
        ? 'Update your profile details and resubmit for approval.'
        : 'Your restaurant is inactive. Contact admin for reactivation.'

    return (
      <section className="customer-page">
        <div className="section-head">
          <h1>Menu Management</h1>
          <p>Onboarding status.</p>
        </div>
        <article className="list-card" style={{ borderLeft: '4px solid var(--color-warning)' }}>
          <h3>{title}</h3>
          <p>{description}</p>
          <p>Current status: {restaurant.approvalStatus}</p>
          <div style={{ marginTop: '0.75rem' }}>
            <Link className="btn btn--secondary btn--sm" to="/restaurant/profile">Open Profile</Link>
          </div>
        </article>
      </section>
    )
  }

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Menu Management</h1>
        <p>{restaurant ? restaurant.name : 'Create your restaurant first to manage menu'}</p>
      </div>

      <form className="auth-form" onSubmit={submit}>
        <h2>{title}</h2>
        <Input label="Food Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
        <Input label="Description" value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} />
        <Input label="Price" type="number" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} required />
        <Input label="Category" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} required />
        <Input label="Preparation Time" type="number" value={form.preparationTime} onChange={(e) => setForm((p) => ({ ...p, preparationTime: e.target.value }))} />

        <label className="checkbox-chip">
          <input type="checkbox" checked={form.isVegetarian} onChange={(e) => setForm((p) => ({ ...p, isVegetarian: e.target.checked }))} /> Vegetarian
        </label>
        <label className="checkbox-chip">
          <input type="checkbox" checked={form.isAvailable} onChange={(e) => setForm((p) => ({ ...p, isAvailable: e.target.checked }))} /> Available
        </label>

        <div className="input-group">
          <label htmlFor="foodImage" className="input-label">Food Image</label>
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
              id="foodImage"
              type="file"
              className="file-dropzone__input"
              accept="image/*"
              onChange={(e) => handleImagePick(e.target.files)}
            />
            <div className="file-dropzone__content">
              <span className="file-dropzone__title">Drag and drop food image here</span>
              <span className="file-dropzone__hint">or click to browse</span>
              {image && <span className="file-dropzone__file">Selected: {image.name}</span>}
            </div>
          </div>
        </div>

        {error && <p className="form-error">{error}</p>}
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <Button type="submit" disabled={saving}>{saving ? 'Saving...' : editing ? 'Update Food' : 'Add Food'}</Button>
          {editing && <Button variant="secondary" onClick={resetForm}>Cancel Edit</Button>}
        </div>
      </form>

      <div className="list-stack">
        {menu.map((food) => (
          <article key={food._id} className="list-card">
            <div>
              <h3>{food.name}</h3>
              <p>{food.category} | Rs {food.price}</p>
              <p>{food.isAvailable ? 'Available' : 'Unavailable'} | {food.isVegetarian ? 'Veg' : 'Non-Veg'}</p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <Button variant="secondary" size="sm" onClick={() => startEdit(food)}>Edit</Button>
              <Button variant="secondary" size="sm" onClick={() => onToggleAvailability(food)}>
                {food.isAvailable ? 'Mark Unavailable' : 'Mark Available'}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setDeleteCandidate(food)}>Delete</Button>
            </div>
          </article>
        ))}
      </div>

      <ConfirmDialog
        isOpen={Boolean(deleteCandidate)}
        title="Delete food item"
        message="This action cannot be undone. Continue?"
        confirmText="Delete"
        onConfirm={onDelete}
        onCancel={() => setDeleteCandidate(null)}
      />
    </section>
  )
}

export default MenuManager
