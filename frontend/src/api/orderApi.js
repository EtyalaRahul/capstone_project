import axiosInstance from './axiosInstance'

export async function createOrder(payload) {
  const response = await axiosInstance.post('/orders', payload)
  return response.data
}

export async function fetchMyOrders(params = {}) {
  const response = await axiosInstance.get('/orders/my-orders', { params })
  return response.data
}

export async function fetchOrderById(orderId) {
  const response = await axiosInstance.get(`/orders/${orderId}`)
  return response.data
}

export async function cancelOrder(orderId) {
  const response = await axiosInstance.patch(`/orders/${orderId}/cancel`)
  return response.data
}
