import request from 'supertest'
import express from 'express'
import authRouter from '../auth'

const signUpMock = jest.fn()
const signInWithPasswordMock = jest.fn()

jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      signUp: (...args: any[]) => signUpMock(...args),
      signInWithPassword: (...args: any[]) => signInWithPasswordMock(...args),
      signOut: jest.fn()
    }
  }
}))

function createTestApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/auth', authRouter)
  return app
}

describe('Auth routes', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('POST /api/auth/signup succeeds even when Supabase returns no session', async () => {
    signUpMock.mockResolvedValueOnce({
      data: {
        user: { id: 'user-123', email: 'test@example.com' },
        session: null
      },
      error: null
    })

    const app = createTestApp()
    const response = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'test@example.com', password: 'password123' })

    expect(response.status).toBe(201)
    expect(response.body.success).toBe(true)
    expect(response.body.data.user.email).toBe('test@example.com')
    expect(response.body.data.session).toBeNull()
    expect(response.body.data.message).toContain('Check your email')
  })

  test('POST /api/auth/signup returns a session when Supabase provides one', async () => {
    signUpMock.mockResolvedValueOnce({
      data: {
        user: { id: 'user-456', email: 'signedin@example.com' },
        session: {
          access_token: 'access-token',
          refresh_token: 'refresh-token'
        }
      },
      error: null
    })

    const app = createTestApp()
    const response = await request(app)
      .post('/api/auth/signup')
      .send({ email: 'signedin@example.com', password: 'password123' })

    expect(response.status).toBe(201)
    expect(response.body.data.session.access_token).toBe('access-token')
    expect(response.body.data.message).toBe('Signup successful')
  })
})