import { Link, useNavigate } from 'react-router-dom'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import { useCart } from '../../context/CartContext.jsx'
import { formatMoney } from '../../utils/format.js'

function CartPage() {
  const navigate = useNavigate()
  const { cart, increaseQuantity, decreaseQuantity, removeItem, clearCart, calculateSubtotal } = useCart()

  const subtotal = calculateSubtotal()
  const deliveryFee = subtotal >= 500 ? 0 : 40
  const tax = Number((subtotal * 0.05).toFixed(2))
  const discount = subtotal >= 1000 ? 100 : 0
  const grandTotal = Number((subtotal + deliveryFee + tax - discount).toFixed(2))
  const meetsMinimumOrder = subtotal >= Number(cart.minimumOrder || 0)

  if (!cart.items.length) {
    return (
      <section className="customer-page container">
        <EmptyState
          title="Your cart is empty"
          description="Add items from a restaurant to place an order."
        />
        <Link to="/restaurants" className="link-button" style={{ marginTop: '1rem', display: 'inline-block' }}>
          Browse restaurants
        </Link>
      </section>
    )
  }

  return (
    <section className="customer-page container">
      <div className="commerce-header">
        <span className="section-eyebrow">Your order</span>
        <h1>Review your cart.</h1>
        <p>From {cart.restaurantName}</p>
      </div>

      <div className="cart-layout">
        <div className="cart-items">
          {cart.items.map((item) => (
            <article key={item.foodItemId} className="cart-item">
              {item.image ? <img src={item.image} alt="" className="cart-item__image" /> : <div className="cart-item__image media-placeholder media-placeholder--food"><span>{item.name?.[0]}</span></div>}
              <div className="cart-item__details">
                <h3>{item.name}</h3>
                <p>{formatMoney(item.price)} each</p>
              </div>
              <div className="quantity-stepper" aria-label={`Quantity for ${item.name}`}>
                <button type="button" aria-label={`Decrease ${item.name}`} onClick={() => decreaseQuantity(item.foodItemId)}>−</button>
                <span>{item.quantity}</span>
                <button type="button" aria-label={`Increase ${item.name}`} onClick={() => increaseQuantity(item.foodItemId)}>+</button>
              </div>
              <strong className="cart-item__total">{formatMoney(item.price * item.quantity)}</strong>
              <button type="button" className="cart-item__remove" onClick={() => removeItem(item.foodItemId)}>Remove</button>
            </article>
          ))}
          <div className="cart-actions"><Link to={`/restaurants/${cart.restaurantId}`} className="text-link">← Continue shopping</Link><Button variant="secondary" onClick={clearCart}>Clear cart</Button></div>
        </div>

        <aside className="cart-summary">
          <h2>Summary</h2>
          <p className="cart-summary__note">Estimated totals. Final pricing is securely recalculated when you place the order.</p>
          <div className="summary-row">
            <span>Subtotal</span>
            <span>{formatMoney(subtotal)}</span>
          </div>
          <div className="summary-row">
            <span>Delivery fee</span>
            <span>{formatMoney(deliveryFee)}</span>
          </div>
          <div className="summary-row">
            <span>Tax</span>
            <span>{formatMoney(tax)}</span>
          </div>
          <div className="summary-row">
            <span>Discount</span>
            <span>− {formatMoney(discount)}</span>
          </div>
          <div className="summary-row summary-row--total">
            <span>Total</span>
            <span>{formatMoney(grandTotal)}</span>
          </div>
          {!meetsMinimumOrder && (
            <p className="form-error">Add {formatMoney(cart.minimumOrder - subtotal)} more to meet the minimum order.</p>
          )}
          {!cart.isOpen && <p className="form-error">This restaurant is currently closed.</p>}
          <Button fullWidth disabled={!meetsMinimumOrder || !cart.isOpen} onClick={() => navigate('/checkout')}>
            Continue to checkout
          </Button>
        </aside>
      </div>
    </section>
  )
}

export default CartPage
