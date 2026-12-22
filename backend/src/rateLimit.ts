import { rateLimit } from 'express-rate-limit'

// Limits how many requests one IP address can make in a time window. Without these, anyone can
// flood the sign-in, the saves (each one writes megabytes to the database), or the admin login.
// The numbers are per IP and generous on purpose: many people at an event may share one wifi address.
function limiter(max: number, windowMinutes: number, message: string) {
  return rateLimit({
    windowMs: windowMinutes * 60_000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { error: message },
  })
}

const TRY_LATER = 'Too many requests. Please wait a few minutes and try again.'

// Every /api request
export const apiLimiter = limiter(2000, 15, TRY_LATER)
// Google sign-in
export const signInLimiter = limiter(100, 15, TRY_LATER)
// Admin email and password login
export const adminLoginLimiter = limiter(10, 15, TRY_LATER)
// Saving a strip, since each save writes several megabytes
export const saveLimiter = limiter(200, 60, 'You are saving too fast. Please wait a little and try again.')
// Public share and gallery pictures
export const publicLimiter = limiter(600, 15, TRY_LATER)
