import request from 'supertest'
import express from 'express'
import widgetsRouter from '../widgets'
import { dashboardCors } from '../../middleware/corsHandler'

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getUser: jest.fn((token: string) => {
        if (token === 'valid-token') {
          return Promise.resolve({
            data: {
              user: {
                id: 'user-123',
                email: 'test@example.com'
              }
            },
            error: null
          })
        }
        return Promise.resolve({
          data: { user: null },
          error: { message: 'Invalid token' }
        })
      })
    }
  },
  supabaseAdmin: {
    from: jest.fn(() => ({
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({
            data: {
              id: 'widget-123',
              name: 'Test Widget',
              fields: [],
              api_key: 'test-api-key',
              created_at: new Date().toISOString()
            },
            error: null
          }))
        }))
      })),
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          order: jest.fn(() => Promise.resolve({
            data: [],
            error: null
          })),
          single: jest.fn(() => Promise.resolve({
            data: {
              id: 'widget-123',
              name: 'Test Widget',
              fields: [],
              api_key: 'test-api-key'
            },
            error: null
          }))
        }))
      })),
      delete: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => Promise.resolve({ error: null }))
        }))
      }))
    }))
  }
}))

// Mock crypto utils
jest.mock('../../utils/crypto', () => ({
  generateApiKey: jest.fn(() => 'test-api-key-' + Date.now())
}))

function createTestApp() {
  const app = express()
  app.use(express.json())
  app.use('/api/widgets', dashboardCors, widgetsRouter)
  return app
}

describe('Widget Routes - Authentication', () => {
  let app: express.Application

  beforeEach(() => {
    app = createTestApp()
    jest.clearAllMocks()
  })

  test('POST /api/widgets should require authentication', async () => {
    const response = await request(app)
      .post('/api/widgets')
      .send({
        name: 'Test Widget',
        fields: [{ name: 'email', type: 'email', required: true }]
      })

    expect(response.status).toBe(401)
    expect(response.body.success).toBe(false)
    expect(response.body.error).toContain('authorization')
  })

  test('POST /api/widgets should work with valid token', async () => {
    const response = await request(app)
      .post('/api/widgets')
      .set('Authorization', 'Bearer valid-token')
      .send({
        name: 'Test Widget',
        fields: [{ name: 'email', type: 'email', required: true }]
      })

    expect(response.status).toBe(201)
    expect(response.body.success).toBe(true)
    expect(response.body.data).toHaveProperty('api_key')
  })

  test('GET /api/widgets should require authentication', async () => {
    const response = await request(app)
      .get('/api/widgets')

    expect(response.status).toBe(401)
  })

  test('GET /api/widgets should return empty array for user with no widgets', async () => {
    const response = await request(app)
      .get('/api/widgets')
      .set('Authorization', 'Bearer valid-token')

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(Array.isArray(response.body.data)).toBe(true)
  })
})

describe('Widget Routes - Multi-Tenant Isolation', () => {
  let app: express.Application

  beforeEach(() => {
    app = createTestApp()
    jest.clearAllMocks()
  })

  test('should filter widgets by authenticated user ID', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')
    
    // Mock to verify the business_id filter is applied
    const eqMock = jest.fn(() => ({
      order: jest.fn(() => Promise.resolve({
        data: [],
        error: null
      }))
    }))
    
    supabaseAdmin.from.mockReturnValueOnce({
      select: jest.fn(() => ({
        eq: eqMock
      }))
    })

    await request(app)
      .get('/api/widgets')
      .set('Authorization', 'Bearer valid-token')

    // Verify that eq was called with business_id and the JWT user ID
    expect(eqMock).toHaveBeenCalledWith('business_id', 'user-123')
  })

  test('should prevent accessing other users widgets', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')
    
    // Mock widget belonging to different user
    supabaseAdmin.from.mockReturnValueOnce({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          eq: jest.fn(() => ({
            single: jest.fn(() => Promise.resolve({
              data: null, // Widget not found (doesn't belong to this user)
              error: { message: 'Not found' }
            }))
          }))
        }))
      }))
    })

    const response = await request(app)
      .get('/api/widgets/other-user-widget-id')
      .set('Authorization', 'Bearer valid-token')

    expect(response.status).toBe(404)
    expect(response.body.success).toBe(false)
  })
})

describe('Widget Routes - Validation', () => {
  let app: express.Application

  beforeEach(() => {
    app = createTestApp()
  })

  test('should validate required fields on create', async () => {
    const response = await request(app)
      .post('/api/widgets')
      .set('Authorization', 'Bearer valid-token')
      .send({
        // Missing 'name' and 'fields'
      })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  test('should require at least one field', async () => {
    const response = await request(app)
      .post('/api/widgets')
      .set('Authorization', 'Bearer valid-token')
      .send({
        name: 'Test Widget',
        fields: [] // Empty fields array
      })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  test('should validate field types', async () => {
    const response = await request(app)
      .post('/api/widgets')
      .set('Authorization', 'Bearer valid-token')
      .send({
        name: 'Test Widget',
        fields: [
          { name: 'email', type: 'invalid-type', required: true } // Invalid type
        ]
      })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })
})
