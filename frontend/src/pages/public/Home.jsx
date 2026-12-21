import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { fetchRestaurants } from '../../api/restaurantApi.js'
import { searchFoodItems } from '../../api/menuApi.js'
import ErrorState from '../../components/common/ErrorState.jsx'
import RestaurantCard from '../../components/restaurant/RestaurantCard.jsx'
import FoodCard from '../../components/food/FoodCard.jsx'
import SectionHeader from '../../components/common/SectionHeader.jsx'
import Skeleton from '../../components/common/Skeleton.jsx'

const heroImage = 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1400&q=85'

function Home() {
  const navigate = useNavigate()
  const [restaurants, setRestaurants] = useState([])
  const [foods, setFoods] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadHome = async () => {
    setLoading(true)
    setError('')
    try {
      const [restaurantResponse, foodResponse] = await Promise.all([
        fetchRestaurants({ limit: 8, sort: 'rating_desc' }),
        searchFoodItems({ limit: 8 }),
      ])
      setRestaurants(restaurantResponse.data || [])
      setFoods(foodResponse.data || [])
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load home data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHome()
  }, [])

  const cuisines = useMemo(() => [...new Set(restaurants.flatMap((restaurant) => restaurant.cuisineTypes || []))].slice(0, 8), [restaurants])

  const submitSearch = (event) => {
    event.preventDefault()
    navigate(`/food${search.trim() ? `?search=${encodeURIComponent(search.trim())}` : ''}`)
  }

  return (
    <div className="home-page">
      <section className="home-hero container">
        <div className="home-hero__copy">
          <span className="hero-kicker"><span /> Fresh choices, delivered</span>
          <h1>Good food.<br /><em>Better days.</em></h1>
          <p>Discover local kitchens, thoughtful dishes, and dependable delivery in one beautifully simple place.</p>
          <form className="hero-search" onSubmit={submitSearch}>
            <span aria-hidden="true">⌕</span>
            <label className="sr-only" htmlFor="home-search">Search food or restaurants</label>
            <input id="home-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search biryani, pizza, paneer..." />
            <button type="submit">Explore</button>
          </form>
          <div className="hero-proof">
            <div><strong>{restaurants.length || '—'}</strong><span>top picks today</span></div>
            <div><strong>{cuisines.length || '—'}</strong><span>cuisines to explore</span></div>
          </div>
        </div>
        <div className="home-hero__visual">
          <img src={heroImage} alt="A colorful table of freshly prepared dishes" />
          <div className="hero-float-card hero-float-card--top"><span>★</span><div><strong>Local favorites</strong><small>Curated by your community</small></div></div>
          <div className="hero-float-card hero-float-card--bottom"><span>✓</span><div><strong>Live order updates</strong><small>From kitchen to doorstep</small></div></div>
        </div>
      </section>

      <section className="home-section container">
        <SectionHeader eyebrow="Find your flavor" title="Explore cuisines" description="Start with what sounds good right now." />
        <div className="cuisine-rail">
          {cuisines.map((cuisine, index) => <Link key={cuisine} to={`/restaurants?cuisine=${encodeURIComponent(cuisine)}`} className="cuisine-chip"><span>{String(index + 1).padStart(2, '0')}</span>{cuisine}</Link>)}
          {!loading && !cuisines.length && <p className="rail-empty">Cuisine options will appear as restaurants join.</p>}
        </div>
      </section>

      <section className="home-section home-section--tint">
        <div className="container">
          <SectionHeader eyebrow="Loved nearby" title="Popular restaurants" description="Trusted kitchens with consistently good food." action={<Link className="text-link" to="/restaurants">View all →</Link>} />
          {loading ? <Skeleton count={4} /> : error ? <ErrorState message={error} onRetry={loadHome} /> : (
            <div className="horizontal-rail">{restaurants.map((restaurant) => <RestaurantCard key={restaurant._id} restaurant={restaurant} />)}</div>
          )}
        </div>
      </section>

      <section className="home-section container">
        <SectionHeader eyebrow="Worth a taste" title="Popular dishes today" description="Real dishes available from active restaurants." action={<Link className="text-link" to="/food">Search food →</Link>} />
        {loading ? <Skeleton count={4} /> : !error && <div className="horizontal-rail horizontal-rail--food">{foods.map((food) => <FoodCard key={food._id} food={food} />)}</div>}
      </section>

      <section className="service-promise container">
        <div><span>01</span><strong>Real kitchens</strong><p>Only approved, active restaurants appear.</p></div>
        <div><span>02</span><strong>Honest progress</strong><p>Tracking reflects real order status, never fake animation.</p></div>
        <div><span>03</span><strong>Local delivery</strong><p>Partners are matched by your delivery pincode.</p></div>
      </section>
    </div>
  )
}

export default Home
