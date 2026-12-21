import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { clearStoredCart, readCart, writeCart } from '../utils/cartStorage.js'
import { useAuth } from './AuthContext.jsx'

const CartContext = createContext(null)

const emptyCart = {
  restaurantId: null,
  restaurantName: '',
  minimumOrder: 0,
  isOpen: true,
  items: [],
}

const toNumber = (value) => Number(value || 0)

export function CartProvider({ children }) {
  const { user } = useAuth()
  const ownerId = user?.role === 'CUSTOMER' ? user._id : null
  const [cart, setCart] = useState(emptyCart)

  useEffect(() => {
    setCart(ownerId ? readCart(ownerId) || emptyCart : emptyCart)
  }, [ownerId])

  const persist = useCallback((nextCart) => {
    setCart(nextCart)
    if (!nextCart.items.length) {
      clearStoredCart(ownerId)
      return
    }
    writeCart(nextCart, ownerId)
  }, [ownerId])

  const addItem = useCallback((item, options = {}) => {
    const incomingRestaurantId = String(item.restaurantId)

    if (cart.restaurantId && cart.restaurantId !== incomingRestaurantId) {
      if (typeof options.onRestaurantConflict === 'function') {
        options.onRestaurantConflict({
          currentRestaurantName: cart.restaurantName,
          incomingRestaurantName: item.restaurantName,
        })
      }
      if (!options.forceReplaceRestaurant) {
        return false
      }
    }

    const baseCart =
      cart.restaurantId && cart.restaurantId !== incomingRestaurantId
        ? {
            restaurantId: incomingRestaurantId,
            restaurantName: item.restaurantName,
            minimumOrder: toNumber(item.minimumOrder),
            isOpen: item.isOpen !== false,
            items: [],
          }
        : {
            ...cart,
            restaurantId: incomingRestaurantId,
            restaurantName: item.restaurantName,
            minimumOrder: toNumber(item.minimumOrder),
            isOpen: item.isOpen !== false,
          }

    const existingIndex = baseCart.items.findIndex((it) => it.foodItemId === item.foodItemId)
    const nextItems = [...baseCart.items]

    if (existingIndex >= 0) {
      nextItems[existingIndex] = {
        ...nextItems[existingIndex],
        quantity: nextItems[existingIndex].quantity + 1,
      }
    } else {
      nextItems.push({
        foodItemId: item.foodItemId,
        name: item.name,
        price: toNumber(item.price),
        quantity: 1,
        image: item.image || '',
      })
    }

    persist({ ...baseCart, items: nextItems })
    return true
  }, [cart, persist])

  const removeItem = useCallback((foodItemId) => {
    const nextItems = cart.items.filter((item) => item.foodItemId !== foodItemId)
    if (!nextItems.length) {
      persist(emptyCart)
      return
    }
    persist({ ...cart, items: nextItems })
  }, [cart, persist])

  const increaseQuantity = useCallback((foodItemId) => {
    const nextItems = cart.items.map((item) =>
      item.foodItemId === foodItemId ? { ...item, quantity: item.quantity + 1 } : item,
    )
    persist({ ...cart, items: nextItems })
  }, [cart, persist])

  const decreaseQuantity = useCallback((foodItemId) => {
    const target = cart.items.find((item) => item.foodItemId === foodItemId)
    if (!target) return
    if (target.quantity <= 1) {
      removeItem(foodItemId)
      return
    }

    const nextItems = cart.items.map((item) =>
      item.foodItemId === foodItemId ? { ...item, quantity: item.quantity - 1 } : item,
    )
    persist({ ...cart, items: nextItems })
  }, [cart, removeItem, persist])

  const clearCart = useCallback(() => {
    persist(emptyCart)
  }, [persist])

  const calculateSubtotal = useCallback(() => {
    return cart.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  }, [cart.items])

  const value = useMemo(
    () => ({
      cart,
      addItem,
      removeItem,
      increaseQuantity,
      decreaseQuantity,
      clearCart,
      calculateSubtotal,
    }),
    [cart, addItem, removeItem, increaseQuantity, decreaseQuantity, clearCart, calculateSubtotal],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used within CartProvider')
  }
  return context
}
