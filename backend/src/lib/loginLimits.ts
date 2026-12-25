import { isIP } from 'node:net'
import type { Request, RequestHandler } from 'express'
import { ipKeyGenerator, rateLimit } from 'express-rate-limit'

const WINDOW_MS = 15 * 60 * 1000
const TOO_MANY = { error: 'Too many attempts. Try again later.' }

interface LoginLimits {
  perAccount: number
  perNetwork: number
}

// The live API sits behind Cloudflare, so req.ip is a Cloudflare address shared by many learners.
// Cloudflare sets CF-Connecting-IP to the real visitor and overwrites any value the visitor sends.
export function visitorKey(req: Request): string {
  const visitor = req.get('cf-connecting-ip')
  return ipKeyGenerator(visitor && isIP(visitor) ? visitor : (req.ip ?? 'unknown'))
}

function accountKey(req: Request): string {
  const loginId: unknown = req.body?.loginId
  return `${visitorKey(req)}|${typeof loginId === 'string' ? loginId.trim().toLowerCase().slice(0, 64) : ''}`
}

// Only failed logins count, so a class sharing one network can all log in, while password guessing is still stopped.
export function createLoginLimiters({ perAccount, perNetwork }: LoginLimits): RequestHandler[] {
  const shared = {
    windowMs: WINDOW_MS,
    skipSuccessfulRequests: true,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: TOO_MANY,
  } as const
  return [
    rateLimit({ ...shared, limit: perNetwork, keyGenerator: visitorKey }),
    rateLimit({ ...shared, limit: perAccount, keyGenerator: accountKey }),
  ]
}
