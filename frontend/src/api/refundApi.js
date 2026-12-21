import axiosInstance from './axiosInstance'

export async function createRefundClaim(payload) {
  const response = await axiosInstance.post('/refunds', payload)
  return response.data
}

export async function fetchMyRefundClaims() {
  const response = await axiosInstance.get('/refunds/my-claims')
  return response.data
}

export async function fetchMyRefundClaim(claimId) {
  const response = await axiosInstance.get(`/refunds/${claimId}`)
  return response.data
}

export async function uploadRefundEvidence(claimId, files) {
  const formData = new FormData()
  files.forEach((file) => formData.append('evidence', file))
  const response = await axiosInstance.post(`/refunds/${claimId}/evidence`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}

export async function fetchTeamRestaurantApplications(params = {}) {
  const response = await axiosInstance.get('/team/restaurants', { params })
  return response.data
}

export async function reviewTeamRestaurant(restaurantId, action, reason = '') {
  const response = await axiosInstance.patch(`/team/restaurants/${restaurantId}/${action}`, { reason })
  return response.data
}
