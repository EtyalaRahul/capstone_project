import { useCallback, useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { fetchRestaurantById } from '../../api/restaurantApi.js'
import { fetchRestaurantMenu } from '../../api/menuApi.js'
import Input from '../../components/common/Input.jsx'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx'
import { useCart } from '../../context/CartContext.jsx'
import FoodCard from '../../components/food/FoodCard.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'
import StatusBadge from '../../components/common/StatusBadge.jsx'
import { formatMoney } from '../../utils/format.js'

function RestaurantDetails() {
  const { restaurantId } = useParams()
  const { addItem } = useCart()

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [restaurant, setRestaurant] = useState(null)
  const [menu, setMenu] = useState([])
  const [filters, setFilters] = useState({ search: '', category: '', isAvailable: true })
  const [conflictItem, setConflictItem] = useState(null)
  const [addedItem, setAddedItem] = useState('')

  const categories = useMemo(() => {
    return [...new Set(menu.map((item) => item.category).filter(Boolean))]
  }, [menu])

  const filteredMenu = useMemo(() => {
    return menu.filter((item) => {
      if (filters.search && !item.name.toLowerCase().includes(filters.search.toLowerCase())) {
        return false
      }
      if (filters.category && item.category !== filters.category) {
        return false
      }
      if (filters.isAvailable && !item.isAvailable) {
        return false
      }
      return true
    })
  }, [menu, filters])

  const loadRestaurant = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [restaurantResponse, menuResponse] = await Promise.all([
        fetchRestaurantById(restaurantId),
        fetchRestaurantMenu(restaurantId, { limit: 100 }),
      ])
      setRestaurant(restaurantResponse.data)
      setMenu(menuResponse.data || [])
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load restaurant')
    } finally {
      setLoading(false)
    }
  }, [restaurantId])

  useEffect(() => {
    loadRestaurant()
  }, [loadRestaurant])

  const handleAddToCart = (food) => {
    if (!restaurant) return

    const ok = addItem(
      {
        restaurantId: restaurant._id,
        restaurantName: restaurant.name,
        minimumOrder: restaurant.minimumOrder,
        isOpen: restaurant.isOpen,
        foodItemId: food._id,
        name: food.name,
        price: food.price,
        image: food.image,
      },
      {
        onRestaurantConflict: () => {
          setConflictItem(food)
        },
      },
    )

    if (!ok) {
      return
    }
    setAddedItem(food.name)
    window.setTimeout(() => setAddedItem(''), 1800)
  }

  const confirmReplaceCart = () => {
    if (!conflictItem || !restaurant) return

    addItem(
      {
        restaurantId: restaurant._id,
        restaurantName: restaurant.name,
        minimumOrder: restaurant.minimumOrder,
        isOpen: restaurant.isOpen,
        foodItemId: conflictItem._id,
        name: conflictItem.name,
        price: conflictItem.price,
        image: conflictItem.image,
      },
      { forceReplaceRestaurant: true },
    )
    setConflictItem(null)
  }

  if (loading) return <section className="container"><Skeleton count={6} /></section>
  if (error) return <ErrorState message={error} onRetry={loadRestaurant} />
  if (!restaurant) return <EmptyState title="Restaurant not found" />

  return (
    <section className="customer-page container">
      <article className="restaurant-hero">
        {restaurant.image ? (
          <img src={restaurant.image} alt={restaurant.name} className="restaurant-hero__image" />
        ) : (
          <div className="restaurant-hero__image media-placeholder"><span>{restaurant.name?.[0]}</span></div>
        )}
        <div className="restaurant-hero__shade" />
        <div className="restaurant-hero__content">
          <StatusBadge status={restaurant.isOpen ? 'OPEN' : 'CLOSED'} />
          <h1>{restaurant.name}</h1>
          <p>{restaurant.description || 'Fresh and delicious food.'}</p>
          <div className="restaurant-hero__facts">
            <span><strong>★ {restaurant.rating?.toFixed?.(1) || 'New'}</strong> rating</span>
            <span><strong>{restaurant.deliveryTime} min</strong> delivery</span>
            <span><strong>{formatMoney(restaurant.minimumOrder)}</strong> minimum</span>
          </div>
          <p className="restaurant-hero__address">{restaurant.address?.street}, {restaurant.address?.city} · {restaurant.openingTime || 'NA'}–{restaurant.closingTime || 'NA'}</p>
        </div>
      </article>

      <div className="menu-heading"><div><span className="section-eyebrow">Full menu</span><h2>Choose something delicious</h2></div><span>{filteredMenu.length} dishes</span></div>
      <div className="category-tabs" role="tablist" aria-label="Menu categories">
        <button type="button" className={!filters.category ? 'category-tab category-tab--active' : 'category-tab'} onClick={() => setFilters((previous) => ({ ...previous, category: '' }))}>All</button>
        {categories.map((category) => <button type="button" key={category} className={filters.category === category ? 'category-tab category-tab--active' : 'category-tab'} onClick={() => setFilters((previous) => ({ ...previous, category }))}>{category}</button>)}
      </div>
      <div className="menu-filter-bar">
        <Input
          label="Search menu"
          value={filters.search}
          onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
          placeholder="Pizza, pasta, biryani..."
        />
        <div className="input-group menu-availability">
          <label htmlFor="available-only" className="input-label">Availability</label>
          <label className="checkbox-chip">
            <input
              id="available-only"
              type="checkbox"
              checked={filters.isAvailable}
              onChange={(e) => setFilters((prev) => ({ ...prev, isAvailable: e.target.checked }))}
            />
            Show available only
          </label>
        </div>
      </div>

      {filteredMenu.length === 0 ? (
        <EmptyState title="No menu items" description="Try changing filters." />
      ) : (
        <div className="food-grid menu-food-grid">{filteredMenu.map((food) => <FoodCard key={food._id} food={food} action={<Button size="sm" disabled={!food.isAvailable || !restaurant.isOpen} onClick={() => handleAddToCart(food)}>{restaurant.isOpen ? '+ Add' : 'Closed'}</Button>} />)}</div>
      )}

      {addedItem && <div className="toast toast--success" role="status"><span>✓</span>{addedItem} added to cart</div>}

      <ConfirmDialog
        isOpen={Boolean(conflictItem)}
        title="Replace cart items?"
        message="Your cart contains items from another restaurant. Do you want to clear the existing cart?"
        confirmText="Clear and add"
        cancelText="Keep current cart"
        onConfirm={confirmReplaceCart}
        onCancel={() => setConflictItem(null)}
      />
    </section>
  )
}

export default RestaurantDetails
