import axiosInstance from './axiosInstance'

export async function fetchOwnerDashboard() {
  const response = await axiosInstance.get('/restaurant/dashboard')
  return response.data
}

export async function fetchMyRestaurant() {
  const response = await axiosInstance.get('/restaurants/me')
  return response.data
}

export async function fetchOwnerOrders(params = {}) {
  const response = await axiosInstance.get('/restaurant/orders', { params })
  return response.data
}

export async function acceptOwnerOrder(orderId) {
  const response = await axiosInstance.patch(`/restaurant/orders/${orderId}/accept`)
  return response.data
}

export async function prepareOwnerOrder(orderId) {
  const response = await axiosInstance.patch(`/restaurant/orders/${orderId}/prepare`)
  return response.data
}

export async function readyOwnerOrder(orderId) {
  const response = await axiosInstance.patch(`/restaurant/orders/${orderId}/ready`)
  return response.data
}

export async function rejectOwnerOrder(orderId) {
  const response = await axiosInstance.patch(`/restaurant/orders/${orderId}/reject`)
  return response.data
}

export async function createRestaurant(formData) {
  const response = await axiosInstance.post('/restaurants', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function updateRestaurant(restaurantId, formData) {
  const response = await axiosInstance.patch(`/restaurants/${restaurantId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function createFood(restaurantId, formData) {
  const response = await axiosInstance.post(`/restaurants/${restaurantId}/menu`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function updateFood(foodId, formData) {
  const response = await axiosInstance.patch(`/menu/${foodId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function deleteFood(foodId) {
  const response = await axiosInstance.delete(`/menu/${foodId}`)
  return response.data
}

export async function toggleFoodAvailability(foodId, isAvailable) {
  const response = await axiosInstance.patch(`/menu/${foodId}/availability`, { isAvailable })
  return response.data
}
