const BASE = import.meta.env.VITE_API_URL || ''
const TOKEN_KEY = 'interncloud_token'

export const getToken = () =>
  localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)

export const setToken = (t, remember = true) => {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)

  if (remember) localStorage.setItem(TOKEN_KEY, t)
  else sessionStorage.setItem(TOKEN_KEY, t)
}

export const clearToken = () => {
  localStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(TOKEN_KEY)
}

/** /uploads/... -> absolute URL */
export const assetUrl = (p) =>
  !p ? '' : /^(https?:|data:)/.test(p) ? p : BASE + p

async function request(path, { method = 'GET', body, form } = {}) {
  const headers = {}
  const token = getToken()

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  let payload

  if (form) {
    payload = form
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res

  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers,
      body: payload,
    })
  } catch {
    throw new Error(
      'Cannot reach the server. Check your connection and try again.'
    )
  }

  const data = await res.json().catch(() => ({}))

  if (!res.ok) {
    if (res.status === 401 && token) {
      window.dispatchEvent(new Event('auth:expired'))
    }

    const err = new Error(data.message || 'Request failed')
    err.status = res.status
    err.code = data.code

    throw err
  }

  return data
}

export const api = {
  get: (p) => request(p),

  post: (p, opts) =>
    request(p, { method: 'POST', ...opts }),

  put: (p, opts) =>
    request(p, { method: 'PUT', ...opts }),

  patch: (p, opts) =>
    request(p, { method: 'PATCH', ...opts }),

  delete: (p, opts) =>
    request(p, { method: 'DELETE', ...opts }),
}