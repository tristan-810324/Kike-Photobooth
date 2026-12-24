// Maliit na wrapper sa fetch para sa /api. Ang session ay nasa httpOnly cookie,
// kaya hindi natin ito hinahawakan dito.

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  // JSON for text bodies. A FormData body sets its own multipart header, with the boundary, so leave that alone.
  if (typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json')

  const response = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    // Session answers change on their own (sign-in, expiry), so a browser must never reuse an old one
    cache: 'no-store',
    headers,
  })

  const data: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data && typeof data.error === 'string'
        ? data.error
        : 'Something went wrong. Please try again.'
    throw new ApiError(response.status, message)
  }

  return data as T
}
