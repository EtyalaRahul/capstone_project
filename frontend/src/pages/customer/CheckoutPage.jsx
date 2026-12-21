import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createOrder } from '../../api/orderApi.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Input from '../../components/common/Input.jsx'
import { useAuth } from '../../context/AuthContext.jsx'
import { useCart } from '../../context/CartContext.jsx'
import { formatMoney } from '../../utils/format.js'

function CheckoutPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { cart, clearCart } = useCart()

  const [addressForm, setAddressForm] = useState({
    label: 'Home',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    landmark: '',
  })
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const subtotal = cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)

  const defaultAddress = useMemo(() => {
    return user?.addresses?.find((item) => item.isDefault) || user?.addresses?.[0] || null
  }, [user])

  const useDefaultAddress = () => {
    if (!defaultAddress) return
    setAddressForm({
      label: defaultAddress.label || 'Home',
      street: defaultAddress.street || '',
      city: defaultAddress.city || '',
      state: defaultAddress.state || '',
      postalCode: defaultAddress.postalCode || '',
      landmark: defaultAddress.landmark || '',
    })
  }

  if (!cart.items.length) {
    return (
      <section className="customer-page container">
        <EmptyState title="Your cart is empty" description="Add a dish before continuing to checkout." />
      </section>
    )
  }

  const placeOrder = async (event) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const payload = {
        restaurantId: cart.restaurantId,
        items: cart.items.map((item) => ({ foodItem: item.foodItemId, quantity: item.quantity })),
        deliveryAddress: addressForm,
        paymentMethod,
      }

      const response = await createOrder(payload)
      clearCart()
      navigate(`/orders/${response.data._id}`, {
        state: { orderPlaced: true, paymentMethod },
      })
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to place order')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="customer-page container">
      <div className="commerce-header">
        <span className="section-eyebrow">Secure checkout</span>
        <h1>Almost at your doorstep.</h1>
        <p>Confirm where your order should go.</p>
      </div>
      <form className="checkout-layout" onSubmit={placeOrder}>
        <div className="checkout-form-panel">
        <div className="checkout-section-head"><span>1</span><div><h2>Delivery address</h2><p>Used only for this order snapshot.</p></div></div>
        {defaultAddress && <Button variant="secondary" onClick={useDefaultAddress}>Use saved default address</Button>}
        <Input label="Label" value={addressForm.label} onChange={(e) => setAddressForm((p) => ({ ...p, label: e.target.value }))} required />
        <Input label="Street" value={addressForm.street} onChange={(e) => setAddressForm((p) => ({ ...p, street: e.target.value }))} required />
        <Input label="City" value={addressForm.city} onChange={(e) => setAddressForm((p) => ({ ...p, city: e.target.value }))} required />
        <Input label="State" value={addressForm.state} onChange={(e) => setAddressForm((p) => ({ ...p, state: e.target.value }))} required />
        <Input label="Postal code" value={addressForm.postalCode} onChange={(e) => setAddressForm((p) => ({ ...p, postalCode: e.target.value }))} required />
        <Input label="Landmark" value={addressForm.landmark} onChange={(e) => setAddressForm((p) => ({ ...p, landmark: e.target.value }))} />

        <div className="input-group">
          <label htmlFor="paymentMethod" className="input-label">
            Payment Method
          </label>
          <select
            id="paymentMethod"
            className="input"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
          >
            <option value="COD">Cash on Delivery</option>
            <option value="UPI">UPI (instant demo payment)</option>
          </select>
        </div>
        {paymentMethod === 'UPI' && (
          <p className="form-success" role="status">
            Demo payment only. Your order will be marked paid immediately; no money will be transferred.
          </p>
        )}
        {error && <p className="form-error">{error}</p>}
        </div>
        <aside className="checkout-summary">
          <div className="checkout-section-head"><span>2</span><div><h2>Order summary</h2><p>{cart.restaurantName}</p></div></div>
          <div className="checkout-items">{cart.items.map((item) => <div key={item.foodItemId}><span>{item.quantity} × {item.name}</span><strong>{formatMoney(item.price * item.quantity)}</strong></div>)}</div>
          <div className="checkout-total"><span>Item subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
          <p className="checkout-disclaimer">Delivery fee, tax, discounts, and final total are calculated securely by the restaurant backend.</p>
          <div className="payment-pill">
            <span>₹</span>
            <div>
              <strong>{paymentMethod === 'UPI' ? 'UPI payment (demo)' : 'Cash on delivery'}</strong>
              <small>
                {paymentMethod === 'UPI'
                  ? 'Marked successful immediately; no money is transferred'
                  : 'Pay when your order arrives'}
              </small>
            </div>
          </div>
          <Button type="submit" fullWidth loading={loading}>
            {paymentMethod === 'UPI' ? 'Pay with UPI & place order' : 'Place COD order'}
          </Button>
        </aside>
      </form>
    </section>
  )
}

export default CheckoutPage
