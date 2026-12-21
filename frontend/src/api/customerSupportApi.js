import axiosInstance from './axiosInstance'

export async function sendCustomerSupportMessage(message, conversation) {
  const response = await axiosInstance.post('/support/chat', { message, conversation })
  return response.data
}

export async function uploadSupportIssueImage(file, caption) {
  const formData = new FormData()
  formData.append('image', file)
  formData.append('caption', caption)
  const response = await axiosInstance.post('/support/issues', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return response.data
}
