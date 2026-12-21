import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { searchFoodItems } from '../../api/menuApi.js'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Input from '../../components/common/Input.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import FoodCard from '../../components/food/FoodCard.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'

function FoodSearch() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const search = searchParams.get('search') || ''
  const page = Number(searchParams.get('page') || 1)

  useEffect(() => {
    let active = true

    searchFoodItems({ search, page, limit: 12 })
      .then((response) => {
        if (!active) return
        setItems(response.data || [])
        setPagination(response.pagination || null)
        setError('')
      })
      .catch((requestError) => {
        if (!active) return
        setError(requestError?.response?.data?.message || 'Failed to search food')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [search, page])

  const updateSearch = (nextSearch) => {
    const params = new URLSearchParams()
    if (nextSearch) params.set('search', nextSearch)
    setLoading(true)
    setSearchParams(params)
  }

  return (
    <section className="customer-page container">
      <div className="discovery-header discovery-header--search">
        <span className="section-eyebrow">Dish discovery</span>
        <h1>What are you craving?</h1>
        <p>Search real menus from approved restaurants across the platform.</p>
      </div>

      <div className="search-command"><span aria-hidden="true">⌕</span><Input label="Food name or category" value={search} onChange={(event) => updateSearch(event.target.value)} placeholder="Biryani, pizza, paneer..." /></div>

      {loading && <Skeleton count={8} />}
      {!loading && error && <ErrorState message={error} />}
      {!loading && !error && items.length === 0 && <EmptyState title="No food items found" />}
      {!loading && !error && items.length > 0 && (
        <>
          <div className="results-meta"><span>{pagination?.total || items.length} dishes found</span><span>Available now</span></div>
          <div className="food-grid">{items.map((food) => <FoodCard key={food._id} food={food} />)}</div>
          <Pagination
            pagination={pagination}
            onChange={(nextPage) => {
              const params = new URLSearchParams(searchParams)
              params.set('page', String(nextPage))
              setLoading(true)
              setSearchParams(params)
            }}
          />
        </>
      )}
    </section>
  )
}

export default FoodSearch