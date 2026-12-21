import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { fetchRestaurants } from '../../api/restaurantApi.js'
import Input from '../../components/common/Input.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import RestaurantCard from '../../components/restaurant/RestaurantCard.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'

const defaultFilters = {
  search: '',
  cuisine: '',
  minRating: '',
  sort: 'createdAt_desc',
  page: 1,
  limit: 8,
}

function Restaurants() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [restaurants, setRestaurants] = useState([])
  const [pagination, setPagination] = useState(null)

  const filters = useMemo(() => {
    return {
      search: searchParams.get('search') || defaultFilters.search,
      cuisine: searchParams.get('cuisine') || defaultFilters.cuisine,
      minRating: searchParams.get('minRating') || defaultFilters.minRating,
      sort: searchParams.get('sort') || defaultFilters.sort,
      page: Number(searchParams.get('page') || defaultFilters.page),
      limit: defaultFilters.limit,
    }
  }, [searchParams])

  const loadRestaurants = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchRestaurants(filters)
      setRestaurants(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load restaurants')
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadRestaurants()
  }, [loadRestaurants])

  const updateFilter = (next) => {
    const merged = { ...filters, ...next }
    const params = new URLSearchParams()

    Object.entries(merged).forEach(([key, value]) => {
      if (value !== '' && value !== null && value !== undefined) {
        params.set(key, String(value))
      }
    })

    setSearchParams(params)
  }

  return (
    <section className="customer-page container">
      <div className="discovery-header">
        <span className="section-eyebrow">Restaurant directory</span>
        <h1>Find your next favorite kitchen.</h1>
        <p>Browse approved restaurants, compare delivery times, and explore menus made for every mood.</p>
      </div>

      <div className="filter-grid filter-panel">
        <Input
          label="Search"
          value={filters.search}
          onChange={(e) => updateFilter({ search: e.target.value, page: 1 })}
          placeholder="Restaurant or cuisine"
        />
        <Input
          label="Cuisine"
          value={filters.cuisine}
          onChange={(e) => updateFilter({ cuisine: e.target.value, page: 1 })}
          placeholder="Italian, Indian..."
        />
        <Input
          label="Minimum Rating"
          type="number"
          min="0"
          max="5"
          step="0.1"
          value={filters.minRating}
          onChange={(e) => updateFilter({ minRating: e.target.value, page: 1 })}
          placeholder="4"
        />
        <div className="input-group">
          <label htmlFor="sort" className="input-label">
            Sort
          </label>
          <select
            id="sort"
            className="input"
            value={filters.sort}
            onChange={(e) => updateFilter({ sort: e.target.value, page: 1 })}
          >
            <option value="createdAt_desc">Newest</option>
            <option value="rating_desc">Rating High to Low</option>
            <option value="rating_asc">Rating Low to High</option>
            <option value="deliveryTime_asc">Fast Delivery</option>
            <option value="name_asc">Name A-Z</option>
          </select>
        </div>
      </div>

      {loading && <Skeleton count={8} />}
      {!loading && error && <ErrorState message={error} onRetry={loadRestaurants} />}
      {!loading && !error && restaurants.length === 0 && (
        <EmptyState title="No restaurants found" description="Try changing search or filters." />
      )}

      {!loading && !error && restaurants.length > 0 && (
        <>
          <div className="results-meta"><span>{pagination?.total || restaurants.length} restaurants</span><span>Page {pagination?.page || 1}</span></div>
          <div className="restaurant-grid">{restaurants.map((restaurant) => <RestaurantCard key={restaurant._id} restaurant={restaurant} />)}</div>
          <Pagination pagination={pagination} onChange={(page) => updateFilter({ page })} />
        </>
      )}
    </section>
  )
}

export default Restaurants
