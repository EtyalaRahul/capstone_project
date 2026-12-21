import axiosInstance from './axiosInstance'

export async function submitDeliveryApplication(payload) {
  const formData = new FormData()
  formData.append('vehicleType', payload.vehicleType)
  formData.append('vehicleNumber', payload.vehicleNumber)
  formData.append('serviceablePincodes', payload.serviceablePincodes)
  formData.append('identityDocument', payload.identityDocument)
  formData.append('vehicleDocument', payload.vehicleDocument)
  const response = await axiosInstance.post('/delivery/profile/application', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function fetchDeliveryDashboard() {
  const response = await axiosInstance.get('/delivery/dashboard')
  return response.data
}

export async function fetchAvailableDeliveryOrders(params = {}) {
  const response = await axiosInstance.get('/delivery/orders/available', { params })
  return response.data
}

export async function fetchAssignedDeliveryOrders(params = {}) {
  const response = await axiosInstance.get('/delivery/orders/assigned', { params })
  return response.data
}

export async function acceptDeliveryOrder(orderId) {
  const response = await axiosInstance.patch(`/delivery/orders/${orderId}/accept`)
  return response.data
}

export async function rejectDeliveryOrder(orderId, reason = '') {
  const response = await axiosInstance.patch(`/delivery/orders/${orderId}/reject`, { reason })
  return response.data
}

export async function pickupDeliveryOrder(orderId) {
  const response = await axiosInstance.patch(`/delivery/orders/${orderId}/pickup`)
  return response.data
}

export async function outForDeliveryOrder(orderId) {
  const response = await axiosInstance.patch(`/delivery/orders/${orderId}/out-for-delivery`)
  return response.data
}

export async function markDeliveredOrder(orderId) {
  const response = await axiosInstance.patch(`/delivery/orders/${orderId}/delivered`)
  return response.data
}
