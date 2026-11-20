import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { ORIGIN, startTestApp } from './helpers'

const ADMIN = { loginId: 'admin', password: 'Admin-Pass-12345' }

let ctx: Awaited<ReturnType<typeof startTestApp>>

beforeAll(async () => {
  ctx = await startTestApp()
})

afterAll(async () => {
  await ctx.stop()
})

beforeEach(async () => {
  await ctx.reset()
  await ctx.models.User.create({
    loginId: ADMIN.loginId,
    displayName: 'Admin',
    passwordHash: await ctx.hashPassword(ADMIN.password),
    role: 'admin',
  })
})

const post = (agent: ReturnType<typeof request.agent>, path: string, body: object) =>
  agent.post(path).set('Origin', ORIGIN).send(body)

async function login(loginId: string, password: string) {
  const agent = request.agent(ctx.app)
  const response = await post(agent, '/api/auth/login', { loginId, password })
  return { agent, status: response.status }
}

const row = (loginId: string, displayName = 'Asha Kumar', password = 'Sheet-Pass-1') => ({ loginId, displayName, password })

describe('bulk create learners', () => {
  it('creates every valid row and the learners can log in with the sheet passwords', async () => {
    const admin = (await login(ADMIN.loginId, ADMIN.password)).agent
    const response = await post(admin, '/api/admin/users/bulk', {
      users: [row('asha.k', 'Asha', 'Asha-Pass-123'), row('ravi_s', 'Ravi', 'Ravi-Pass-123')],
    })

    expect(response.status).toBe(200)
    expect(response.body.results).toEqual([
      { ok: true, loginId: 'asha.k' },
      { ok: true, loginId: 'ravi_s' },
    ])
    expect((await login('asha.k', 'Asha-Pass-123')).status).toBe(200)
    expect((await login('ravi_s', 'wrong-password')).status).toBe(401)
  })

  it('reports each bad row without stopping the good ones', async () => {
    const admin = (await login(ADMIN.loginId, ADMIN.password)).agent
    const response = await post(admin, '/api/admin/users/bulk', {
      users: [
        row('good.one'),
        row('ab'), // ID too short
        row('has space'),
        row('no.name', '   '),
        row('short.pw', 'Name', 'abc'),
        row('good.one', 'Same again'), // twice in the sheet
        row('ADMIN'), // already exists, any capitals
        row('good.two'),
      ],
    })

    expect(response.status).toBe(200)
    const results = response.body.results as { ok: boolean; error?: string; loginId?: string }[]
    expect(results.map((result) => result.ok)).toEqual([true, false, false, false, false, false, false, true])
    expect(results[1].error).toMatch(/ID must be 3 to 64/)
    expect(results[3].error).toBe('Name is missing.')
    expect(results[4].error).toMatch(/at least 8/)
    expect(results[5].error).toMatch(/twice/)
    expect(results[6].error).toMatch(/already taken/)
    expect(await ctx.models.User.countDocuments({ role: 'learner' })).toBe(2)
  })

  it('always creates learners, whatever the sheet says', async () => {
    const admin = (await login(ADMIN.loginId, ADMIN.password)).agent
    await post(admin, '/api/admin/users/bulk', { users: [{ ...row('sneaky.one'), role: 'admin' }] })
    expect((await ctx.models.User.findOne({ loginId: 'sneaky.one' }))?.role).toBe('learner')
  })

  it('rejects an empty or oversized batch', async () => {
    const admin = (await login(ADMIN.loginId, ADMIN.password)).agent
    expect((await post(admin, '/api/admin/users/bulk', { users: [] })).status).toBe(400)
    const tooMany = Array.from({ length: 51 }, (_, index) => row(`learner${index}`))
    expect((await post(admin, '/api/admin/users/bulk', { users: tooMany })).status).toBe(400)
    expect((await post(admin, '/api/admin/users/bulk', {})).status).toBe(400)
  })

  it('is closed to anonymous visitors and learners', async () => {
    expect((await post(request.agent(ctx.app), '/api/admin/users/bulk', { users: [row('anon.one')] })).status).toBe(401)

    await ctx.models.User.create({
      loginId: 'learner1',
      displayName: 'Learner',
      passwordHash: await ctx.hashPassword('Learner-Pass-123'),
      role: 'learner',
    })
    const learner = (await login('learner1', 'Learner-Pass-123')).agent
    expect((await post(learner, '/api/admin/users/bulk', { users: [row('learn.two')] })).status).toBe(403)
    expect(await ctx.models.User.countDocuments({ loginId: 'learn.two' })).toBe(0)
  })
})
