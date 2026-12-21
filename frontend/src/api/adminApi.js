import axiosInstance from './axiosInstance'

export async function fetchAdminDashboard() {
  const response = await axiosInstance.get('/admin/dashboard')
  return response.data
}

export async function fetchAdminUsers(params = {}) {
  const response = await axiosInstance.get('/admin/users', { params })
  return response.data
}

export async function createAdminTeamMember(payload) {
  const response = await axiosInstance.post('/admin/team-members', payload)
  return response.data
}

export async function updateAdminUserStatus(userId, isActive) {
  const response = await axiosInstance.patch(`/admin/users/${userId}/status`, { isActive })
  return response.data
}

export async function fetchAdminRestaurants(params = {}) {
  const response = await axiosInstance.get('/admin/restaurants', { params })
  return response.data
}

export async function approveRestaurant(restaurantId) {
  const response = await axiosInstance.patch(`/admin/restaurants/${restaurantId}/approve`)
  return response.data
}

export async function rejectRestaurant(restaurantId, reason) {
  const response = await axiosInstance.patch(`/admin/restaurants/${restaurantId}/reject`, { reason })
  return response.data
}

export async function setAdminRestaurantActive(restaurantId, isActive) {
  const response = await axiosInstance.patch(`/admin/restaurants/${restaurantId}/status`, { isActive })
  return response.data
}

export async function fetchAdminDeliveryPartners(params = {}) {
  const response = await axiosInstance.get('/admin/delivery-partners', { params })
  return response.data
}

export async function approveDeliveryPartner(userId) {
  const response = await axiosInstance.patch(`/admin/delivery-partners/${userId}/approve`)
  return response.data
}

export async function rejectDeliveryPartner(userId, reason) {
  const response = await axiosInstance.patch(`/admin/delivery-partners/${userId}/reject`, { reason })
  return response.data
}

export async function fetchAdminOrders(params = {}) {
  const response = await axiosInstance.get('/admin/orders', { params })
  return response.data
}

export async function fetchAdminTransactions(params = {}) {
  const response = await axiosInstance.get('/admin/transactions', { params })
  return response.data
}

export async function fetchAdminAuditLogs(params = {}) {
  const response = await axiosInstance.get('/admin/audit-logs', { params })
  return response.data
}

export async function fetchAdminRefundDashboard() {
  const response = await axiosInstance.get('/admin/refunds/dashboard')
  return response.data
}

export async function fetchAdminRefundClaims(params = {}) {
  const response = await axiosInstance.get('/admin/refunds', { params })
  return response.data
}

export async function decideAdminRefundClaim(claimId, action, remarks) {
  const response = await axiosInstance.patch(`/admin/refunds/${claimId}/decision`, { action, remarks })
  return response.data
}
