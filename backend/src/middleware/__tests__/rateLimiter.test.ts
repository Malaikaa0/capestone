import request from 'supertest'
import express from 'express'
import { submitLimiter } from '../rateLimiter'

function createApp() {
  const app = express()
  app.use(express.json())
  app.post('/test', submitLimiter, (_req, res) => res.status(200).json({ ok: true }))
  return app
}

describe('submitLimiter', () => {
  it('returns 429 after the burst limit is exceeded', async () => {
    const app = createApp()

    const responses = [] as any[]
    for (let i = 0; i < 11; i += 1) {
      responses.push(await request(app).post('/test').send({ ok: true }))
    }

    const rateLimited = responses.filter((response) => response.status === 429)
    expect(rateLimited.length).toBeGreaterThan(0)
  })
})
