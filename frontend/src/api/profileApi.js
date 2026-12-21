import axiosInstance from './axiosInstance'

export async function updateProfile(payload, isMultipart = false) {
  const config = isMultipart
    ? { headers: { 'Content-Type': 'multipart/form-data' } }
    : undefined

  const response = await axiosInstance.patch('/auth/profile', payload, config)
  return response.data
}
