import axiosInstance from './axiosInstance.js'

export async function fetchNotifications() {
  const response = await axiosInstance.get('/notifications')
  return response.data
}

export async function markNotificationRead(notificationId) {
  const response = await axiosInstance.patch(`/notifications/${notificationId}/read`)
  return response.data
}
