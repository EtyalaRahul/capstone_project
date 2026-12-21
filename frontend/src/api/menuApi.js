import axiosInstance from './axiosInstance'

export async function searchFoodItems(params = {}) {
  const response = await axiosInstance.get('/menu', { params })
  return response.data
}

export async function fetchRestaurantMenu(restaurantId, params = {}) {
  const response = await axiosInstance.get(`/restaurants/${restaurantId}/menu`, { params })
  return response.data
}
