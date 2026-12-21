import axiosInstance from './axiosInstance'

export async function fetchRestaurants(params = {}) {
  const response = await axiosInstance.get('/restaurants', { params })
  return response.data
}

export async function fetchRestaurantById(restaurantId) {
  const response = await axiosInstance.get(`/restaurants/${restaurantId}`)
  return response.data
}
