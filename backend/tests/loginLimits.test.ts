import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createLoginLimiters } from '../src/lib/loginLimits'

const RIGHT = 'right'

function buildApp() {
  const app = express()
  app.use(express.json())
  app.post('/login', ...createLoginLimiters({ perAccount: 2, perNetwork: 4 }), (req, res) => {
    res.status(req.body.password === RIGHT ? 200 : 401).end()
  })
  return async (ip: string, loginId: string, password = 'wrong') =>
    (await request(app).post('/login').set('CF-Connecting-IP', ip).send({ loginId, password })).status
}

describe('login limits', () => {
  it('stops repeated wrong passwords for one ID, whatever its letter case', async () => {
    const login = buildApp()
    expect([await login('203.0.113.1', 'asha'), await login('203.0.113.1', 'ASHA'), await login('203.0.113.1', 'asha')]).toEqual([401, 401, 429])
  })

  it('does not lock out another learner or another network', async () => {
    const login = buildApp()
    for (let n = 0; n < 3; n += 1) await login('203.0.113.1', 'asha')
    expect(await login('203.0.113.1', 'ravi', RIGHT)).toBe(200)
    expect(await login('203.0.113.2', 'asha', RIGHT)).toBe(200)
  })

  it('never counts correct logins, so a whole class can sign in', async () => {
    const login = buildApp()
    for (let n = 0; n < 12; n += 1) expect(await login('203.0.113.1', `learner${n}`, RIGHT)).toBe(200)
  })

  it('stops one network guessing across many IDs', async () => {
    const login = buildApp()
    for (let n = 0; n < 4; n += 1) await login('203.0.113.1', `learner${n}`)
    expect(await login('203.0.113.1', 'learner9')).toBe(429)
  })
})
