import { Link } from 'react-router-dom'
import StatusBadge from '../common/StatusBadge.jsx'

function RestaurantCard({ restaurant, compact = false }) {
  return (
    <article className={`restaurant-tile${compact ? ' restaurant-tile--compact' : ''}`}>
      <Link to={`/restaurants/${restaurant._id}`} className="restaurant-tile__media" aria-label={`View ${restaurant.name}`}>
        {restaurant.image ? (
          <img src={restaurant.image} alt={restaurant.name} loading="lazy" />
        ) : (
          <div className="media-placeholder" aria-hidden="true"><span>{restaurant.name?.[0]}</span></div>
        )}
        <div className="restaurant-tile__overlay">
          <span className="rating-chip">★ {restaurant.rating?.toFixed?.(1) || 'New'}</span>
          <span className="time-chip">{restaurant.deliveryTime || 30} min</span>
        </div>
      </Link>
      <div className="restaurant-tile__body">
        <div className="restaurant-tile__heading">
          <div>
            <h3><Link to={`/restaurants/${restaurant._id}`}>{restaurant.name}</Link></h3>
            <p>{(restaurant.cuisineTypes || []).slice(0, 3).join(' · ') || 'Freshly prepared food'}</p>
          </div>
          <StatusBadge status={restaurant.isOpen === false ? 'CLOSED' : 'OPEN'} />
        </div>
        <div className="restaurant-tile__location">
          <span>{restaurant.address?.city || restaurant.address?.state || 'Local restaurant'}</span>
          <span>Min. {restaurant.minimumOrder ? `₹${restaurant.minimumOrder}` : 'order-free'}</span>
        </div>
      </div>
    </article>
  )
}

export default RestaurantCard