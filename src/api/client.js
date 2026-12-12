const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || ''

function getErrorMessage(data, response) {
  if (!data) {
    return response.statusText || 'Unknown API error.'
  }

  if (typeof data === 'string') {
    try {
      const parsed = JSON.parse(data)
      return getErrorMessage(parsed, response)
    } catch {
      return data
    }
  }

  if (Array.isArray(data)) {
    return data.map((item) => getErrorMessage(item, response)).join(' ')
  }

  if (typeof data === 'object' && data !== null) {
    if (data.detail) return getErrorMessage(data.detail, response)
    if (data.message) return getErrorMessage(data.message, response)
    if (data.non_field_errors) return getErrorMessage(data.non_field_errors, response)

    const firstKey = Object.keys(data)[0]
    if (firstKey) {
      return getErrorMessage(data[firstKey], response)
    }
  }

  return String(data)
}

function buildApiUrl(path) {
  const base = API_BASE_URL.replace(/\/+$/, '')
  let trimmedPath = path.replace(/^\/+/, '')

  if (base.endsWith('/api') && trimmedPath.startsWith('api/')) {
    trimmedPath = trimmedPath.replace(/^api\//, '')
  }

  if (!base) {
    return `/${trimmedPath}`
  }

  return `${base}/${trimmedPath}`
}

async function getCsrfToken() {
  const response = await fetch(buildApiUrl('/api/auth/csrf/'), {
    credentials: 'include',
  })
  const data = await response.json().catch(() => null)

  if (!response.ok || !data?.csrfToken) {
    throw new Error(getErrorMessage(data, response))
  }

  return data.csrfToken
}

async function fetchJSON(path, options = {}) {
  const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
  const defaultHeaders = isFormData ? {} : { 'Content-Type': 'application/json' }
  const method = (options.method || 'GET').toUpperCase()
  const headers = {
    ...defaultHeaders,
    ...(options.headers || {}),
  }

  if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method)) {
    headers['X-CSRFToken'] = await getCsrfToken()
  }

  const response = await fetch(buildApiUrl(path), {
    credentials: 'include',
    ...options,
    method,
    headers,
  })

  const contentType = response.headers.get('content-type') || ''
  let data
  try {
    if (contentType.includes('application/json')) {
      data = await response.json()
    } else {
      data = await response.text()
    }
  } catch {
    data = await response.text().catch(() => null)
  }

  if (!response.ok) {
    const error = new Error(getErrorMessage(data, response))
    error.data = data
    error.status = response.status
    throw error
  }

  return data
}

export function getCategories() {
  return fetchJSON('/api/categories/')
}

export function getItems(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') {
      query.append(key, value)
    }
  })
  return fetchJSON(`/api/items/?${query.toString()}`)
}

export function createRentalItem(formData) {
  return fetchJSON('/api/items/create/', {
    method: 'POST',
    body: formData,
  })
}

export function getMyListings() {
  return fetchJSON('/api/items/my-listings/').then((data) => data.results || data)
}

export function updateRentalItem(slug, formData) {
  return fetchJSON(`/api/items/${encodeURIComponent(slug)}/update/`, {
    method: 'PATCH',
    body: formData,
  })
}

export function deleteRentalItem(slug) {
  return fetchJSON(`/api/items/${encodeURIComponent(slug)}/delete/`, {
    method: 'DELETE',
  })
}

export function getItem(id) {
  return fetchJSON(`/api/items/${id}/`)
}

export function createBooking(data) {
  return fetchJSON('/api/bookings/create/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getMyRentals() {
  return fetchJSON('/api/bookings/my-rentals/')
}

export function updateBookingStatus(id, status) {
  return fetchJSON(`/api/bookings/${id}/status/`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}

export function getNotifications() {
  return fetchJSON('/api/notifications/')
}

export function markNotificationsRead() {
  return fetchJSON('/api/notifications/mark-read/', {
    method: 'POST',
    body: JSON.stringify({}),
  })
}

export function getAdminUsers() {
  return fetchJSON('/api/admin/users/')
}

export function getAdminVerificationRequests() {
  return fetchJSON('/api/admin/verification-requests/').then((data) => data.results || data)
}

export function approveVerificationRequest(id) {
  return fetchJSON(`/api/admin/verification-requests/${id}/approve/`, {
    method: 'POST',
  })
}

export function rejectVerificationRequest(id) {
  return fetchJSON(`/api/admin/verification-requests/${id}/reject/`, {
    method: 'POST',
  })
}

export function getAdminCategories() {
  return fetchJSON('/api/admin/categories/')
}

export function createAdminCategory(data) {
  return fetchJSON('/api/admin/categories/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function updateAdminCategory(id, data) {
  return fetchJSON(`/api/admin/categories/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function getAdminItems() {
  return fetchJSON('/api/admin/items/')
}

export function updateAdminItem(id, data) {
  return fetchJSON(`/api/admin/items/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function getAdminBookings() {
  return fetchJSON('/api/admin/bookings/')
}

export function updateAdminBooking(id, data) {
  return fetchJSON(`/api/admin/bookings/${id}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export function signup(data) {
  return fetchJSON('/api/auth/signup/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function login(data) {
  return fetchJSON('/api/auth/login/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function verifyEmail(data) {
  return fetchJSON('/api/auth/verify-email/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function submitIdentityVerification(formData) {
  return fetchJSON('/api/auth/verify-identity/', {
    method: 'POST',
    body: formData,
  })
}

export function resendVerificationCode(data) {
  return fetchJSON('/api/auth/resend-verification-code/', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

export function getCurrentUser() {
  return fetchJSON('/api/auth/me/')
}

export function logout() {
  return fetchJSON('/api/auth/logout/', {
    method: 'POST',
  })
}
