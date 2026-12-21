const CART_KEY_PREFIX = 'food_delivery_cart'

const getCartKey = (ownerId) => `${CART_KEY_PREFIX}:${ownerId || 'guest'}`

export function readCart(ownerId) {
  try {
    const raw = window.localStorage.getItem(getCartKey(ownerId))
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return parsed
  } catch {
    return null
  }
}

export function writeCart(cart, ownerId) {
  if (!cart) {
    window.localStorage.removeItem(getCartKey(ownerId))
    return
  }
  window.localStorage.setItem(getCartKey(ownerId), JSON.stringify(cart))
}

export function clearStoredCart(ownerId) {
  window.localStorage.removeItem(getCartKey(ownerId))
}
