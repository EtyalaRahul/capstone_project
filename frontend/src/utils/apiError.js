export function getApiErrorMessage(error, fallback = 'Something went wrong. Please try again.') {
  if (!error) return fallback

  if (error.response) {
    const status = error.response.status
    const data = error.response.data || {}
    const backendMessage = data.message

    if (status === 401) return 'Invalid email or password.'
    if (status === 403) return backendMessage || 'You are not authorized to perform this action.'
    if (status === 409) return backendMessage || 'This account already exists.'
    if (status === 422) {
      const firstValidationError = Array.isArray(data.errors) ? data.errors[0] : null
      return firstValidationError || backendMessage || 'Please check the entered details.'
    }

    return backendMessage || fallback
  }

  if (error.request) {
    return 'Unable to reach server. Please check your connection.'
  }

  return fallback
}
