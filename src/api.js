export const TOKEN_KEY = 'token'

async function request(path, options) {
  const token = localStorage.getItem(TOKEN_KEY)
  const res = await fetch(path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
  })
  if (res.status === 204) return null
  const body = await res.json().catch(() => null)
  if (!res.ok) {
    const err = new Error(body?.message ?? `요청 실패 (${res.status})`)
    err.status = res.status
    err.code = body?.code
    err.seatIds = body?.seatIds ?? []
    throw err
  }
  return body
}

export const signup = (loginId, password) =>
  request('/api/users/signup', { method: 'POST', body: JSON.stringify({ loginId, password }) })
export const login = (loginId, password) =>
  request('/api/users/login', { method: 'POST', body: JSON.stringify({ loginId, password }) })
export const getEvents = () => request('/api/events')
export const getSeats = (eventId) => request(`/api/events/${eventId}/seats`)
export const reserve = (eventId, userId, seatIds) =>
  request('/api/reservations', {
    method: 'POST',
    body: JSON.stringify({ eventId, userId, seatIds }),
  })
export const holdSeat = (eventId, seatId, userId) =>
  request(`/api/events/${eventId}/seats/${seatId}/hold?userId=${encodeURIComponent(userId)}`, { method: 'POST' })
export const releaseSeat = (eventId, seatId, userId) =>
  request(`/api/events/${eventId}/seats/${seatId}/hold?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' })
export const getMyReservations = (userId) =>
  request(`/api/reservations?userId=${encodeURIComponent(userId)}`)
export const cancelReservation = (id, userId) =>
  request(`/api/reservations/${id}?userId=${encodeURIComponent(userId)}`, { method: 'DELETE' })
export const getMyHolds = (eventId, userId) =>
    request(`/api/events/${eventId}/myHolds?userId=${encodeURIComponent(userId)}`)