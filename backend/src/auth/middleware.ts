import type { NextFunction, Request, Response } from 'express'
import { readSessionUserId, SESSION_COOKIE } from './session.js'

// Locals na nilalagay ng middleware pagkatapos mapatunayan ang session
export interface AuthLocals {
  userId: string
}

// Nagbabantay ng mga protected route. Kailangan ng valid na session cookie.
export async function requireAuth(req: Request, res: Response, next: NextFunction): Promise<void> {
  const token: unknown = req.cookies?.[SESSION_COOKIE]
  const userId = typeof token === 'string' ? await readSessionUserId(token) : null

  if (!userId) {
    res.status(401).json({ error: 'Please sign in first.' })
    return
  }

  res.locals.userId = userId
  next()
}
