import { Link } from 'react-router-dom'
import { formatMoney } from '../../utils/format.js'

function FoodCard({ food, action }) {
  return (
    <article className="food-tile">
      <div className="food-tile__media">
        {food.image ? <img src={food.image} alt={food.name} loading="lazy" /> : <div className="media-placeholder media-placeholder--food" aria-hidden="true"><span>{food.name?.[0]}</span></div>}
        <span className={`diet-dot${food.isVegetarian ? ' diet-dot--veg' : ' diet-dot--nonveg'}`} title={food.isVegetarian ? 'Vegetarian' : 'Non-vegetarian'} />
      </div>
      <div className="food-tile__body">
        <div>
          <span className="food-tile__category">{food.category || 'Chef selection'}</span>
          <h3>{food.name}</h3>
          {food.restaurant && <Link to={`/restaurants/${food.restaurant._id}`} className="food-tile__restaurant">{food.restaurant.name}</Link>}
        </div>
        <p>{food.description || 'Freshly prepared with quality ingredients.'}</p>
        <div className="food-tile__footer">
          <strong>{formatMoney(food.price)}</strong>
          {action || (food.restaurant && <Link className="food-tile__link" to={`/restaurants/${food.restaurant._id}`}>View menu →</Link>)}
        </div>
      </div>
    </article>
  )
}

export default FoodCard