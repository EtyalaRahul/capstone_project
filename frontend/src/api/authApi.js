import axiosInstance from './axiosInstance'

export async function registerUser(payload) {
  const response = await axiosInstance.post('/auth/register', payload)
  return response.data
}

export async function loginUser(payload) {
  const response = await axiosInstance.post('/auth/login', payload)
  return response.data
}

export async function getCurrentUser() {
  const response = await axiosInstance.get('/auth/me')
  return response.data
}

export async function updateProfile(payload) {
  const response = await axiosInstance.patch('/auth/profile', payload)
  return response.data
}

export async function requestPasswordReset(email) {
  const response = await axiosInstance.post('/auth/password/forgot', { email })
  return response.data
}

export async function resetPassword(token, password) {
  const response = await axiosInstance.post('/auth/password/reset', { token, password })
  return response.data
}

export async function changePassword(currentPassword, newPassword) {
  const response = await axiosInstance.patch('/auth/password', { currentPassword, newPassword })
  return response.data
}
