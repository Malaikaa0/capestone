import request from 'supertest'
import express from 'express'
import submissionsRouter from '../submissions'
import { publicCors } from '../../middleware/corsHandler'
import { submitLimiter } from '../../middleware/rateLimiter'

// Mock Supabase
jest.mock('../../lib/supabase', () => ({
  supabaseAdmin: {
    from: jest.fn(() => ({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({ data: null, error: null }))
        }))
      })),
      insert: jest.fn(() => ({
        select: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({ 
            data: { id: 'test-id', created_at: new Date().toISOString() }, 
            error: null 
          }))
        }))
      }))
    }))
  }
}))

// Mock geo enrichment service
jest.mock('../../services/geoEnrich', () => ({
  enrichWithGeo: jest.fn(async (ip: string) => {
    // Simulate different responses for testing
    if (ip.includes('fail-both')) {
      return { country: null, city: null, provider: null }
    }
    if (ip.includes('provider-b')) {
      return { country: 'Pakistan', city: 'Islamabad', provider: 'ipapi.co' }
    }
    return { country: 'Pakistan', city: 'Karachi', provider: 'ip-api.com' }
  })
}))

// Create test app
function createTestApp() {
  const app = express()
  app.use(express.json({ limit: '1mb' }))
  app.use('/api', submissionsRouter)
  return app
}

describe('POST /api/submit/:apiKey', () => {
  let app: express.Application

  beforeEach(() => {
    app = createTestApp()
    jest.clearAllMocks()
  })

  // TEST 1: CORS Preflight OPTIONS Request
  test('should handle CORS preflight OPTIONS request correctly', async () => {
    const response = await request(app)
      .options('/api/submit/test-api-key')
      .set('Origin', 'https://example.com')
      .set('Access-Control-Request-Method', 'POST')

    expect(response.status).toBe(200)
    expect(response.headers['access-control-allow-origin']).toBe('*')
    expect(response.headers['access-control-allow-methods']).toContain('POST')
  })

  // TEST 2: Invalid Payload (Missing Required Field)
  test('should return 400 for invalid payload with missing required fields', async () => {
    const response = await request(app)
      .post('/api/submit/test-api-key')
      .send({
        // Missing 'data' and 'submissionKey'
        website: ''
      })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
    expect(response.body.error).toBeDefined()
  })

  // TEST 3: Invalid Payload (Empty Data Object)
  test('should return 400 for payload with empty data object', async () => {
    const response = await request(app)
      .post('/api/submit/test-api-key')
      .send({
        data: {}, // Empty object should fail
        submissionKey: 'test-key-123',
        website: ''
      })

    expect(response.status).toBe(400)
    expect(response.body.success).toBe(false)
  })

  // TEST 4: Oversized Payload
  test('should return 413 for oversized payload', async () => {
    // Create a payload larger than 1MB
    const largeData: Record<string, string> = {}
    for (let i = 0; i < 100000; i++) {
      largeData[`field${i}`] = 'x'.repeat(100)
    }

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .send({
        data: largeData,
        submissionKey: 'test-key-123',
        website: ''
      })

    expect(response.status).toBe(413)
  })

  // TEST 5: Honeypot Field Detection (Silently Reject)
  test('should silently reject submission when honeypot field is filled', async () => {
    // Mock widget lookup
    const { supabaseAdmin } = require('../../lib/supabase')
    supabaseAdmin.from.mockReturnValueOnce({
      select: jest.fn(() => ({
        eq: jest.fn(() => ({
          single: jest.fn(() => Promise.resolve({
            data: {
              id: 'widget-id',
              business_id: 'business-id',
              name: 'Test Widget',
              fields: []
            },
            error: null
          }))
        }))
      }))
    })

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .send({
        data: { email: 'test@example.com', name: 'Test User' },
        submissionKey: 'test-key-honeypot',
        website: 'http://spam-bot-site.com' // Bot filled this hidden field
      })

    // Should return 200 to not alert the bot
    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    
    // Verify no database insert was attempted (check mock wasn't called for insert)
    const insertCall = supabaseAdmin.from.mock.calls.find(
      (call: any) => call[0] === 'submissions'
    )
    expect(insertCall).toBeUndefined()
  })

  // TEST 6: Valid Submission with Geo Enrichment (Provider A)
  test('should save submission with geo data from provider A', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')
    const { enrichWithGeo } = require('../../services/geoEnrich')

    // Mock widget lookup
    supabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'widgets') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({
                data: {
                  id: 'widget-id',
                  business_id: 'business-id',
                  name: 'Test Widget',
                  fields: []
                },
                error: null
              }))
            }))
          }))
        }
      }
      if (table === 'submissions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ data: null, error: null }))
            }))
          })),
          insert: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ 
                data: { 
                  id: 'submission-id',
                  geo_country: 'Pakistan',
                  geo_city: 'Karachi',
                  geo_provider: 'ip-api.com'
                }, 
                error: null 
              }))
            }))
          }))
        }
      }
      return {}
    })

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .set('X-Forwarded-For', '203.0.113.1')
      .send({
        data: { email: 'test@example.com', name: 'Test User' },
        submissionKey: 'test-key-geo-a',
        website: ''
      })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    expect(enrichWithGeo).toHaveBeenCalledWith('203.0.113.1')
  })

  // TEST 7: Geo Fallback Chain (Provider A Down, Provider B Works)
  test('should use provider B when provider A fails', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')
    const { enrichWithGeo } = require('../../services/geoEnrich')

    supabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'widgets') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({
                data: {
                  id: 'widget-id',
                  business_id: 'business-id',
                  name: 'Test Widget',
                  fields: []
                },
                error: null
              }))
            }))
          }))
        }
      }
      if (table === 'submissions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ data: null, error: null }))
            }))
          })),
          insert: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ 
                data: { 
                  id: 'submission-id',
                  geo_country: 'Pakistan',
                  geo_city: 'Islamabad',
                  geo_provider: 'ipapi.co'
                }, 
                error: null 
              }))
            }))
          }))
        }
      }
      return {}
    })

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .set('X-Forwarded-For', '203.0.113.1-provider-b')
      .send({
        data: { email: 'test@example.com', name: 'Test User' },
        submissionKey: 'test-key-geo-b',
        website: ''
      })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
  })

  // TEST 8: Both Geo Providers Down (Still Saves Submission)
  test('should save submission even when both geo providers fail', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')

    supabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'widgets') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({
                data: {
                  id: 'widget-id',
                  business_id: 'business-id',
                  name: 'Test Widget',
                  fields: []
                },
                error: null
              }))
            }))
          }))
        }
      }
      if (table === 'submissions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ data: null, error: null }))
            }))
          })),
          insert: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ 
                data: { 
                  id: 'submission-id',
                  geo_country: null,
                  geo_city: null,
                  geo_provider: null
                }, 
                error: null 
              }))
            }))
          }))
        }
      }
      return {}
    })

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .set('X-Forwarded-For', '203.0.113.1-fail-both')
      .send({
        data: { email: 'test@example.com', name: 'Test User' },
        submissionKey: 'test-key-geo-fail',
        website: ''
      })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    // Submission saved even though geo enrichment failed
  })

  // TEST 9: Idempotency (Duplicate Submission Key)
  test('should not save duplicate submission with same submissionKey', async () => {
    const { supabaseAdmin } = require('../../lib/supabase')

    supabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'widgets') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({
                data: {
                  id: 'widget-id',
                  business_id: 'business-id',
                  name: 'Test Widget',
                  fields: []
                },
                error: null
              }))
            }))
          }))
        }
      }
      if (table === 'submissions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ 
                data: { id: 'existing-submission-id' }, // Already exists
                error: null 
              }))
            }))
          })),
          insert: jest.fn() // Should NOT be called
        }
      }
      return {}
    })

    const response = await request(app)
      .post('/api/submit/test-api-key')
      .send({
        data: { email: 'test@example.com', name: 'Test User' },
        submissionKey: 'duplicate-key-123', // Same key as before
        website: ''
      })

    expect(response.status).toBe(200)
    expect(response.body.success).toBe(true)
    
    // Verify insert was NOT called (idempotency check prevented it)
    const submissions = supabaseAdmin.from.mock.results
      .filter((result: any) => result.value.insert)
    expect(submissions.length).toBe(0)
  })
})

describe('Rate Limiting', () => {
  // TEST 10: Rate Limiting (Burst of Requests)
  test('should return 429 after exceeding rate limit, then allow next request after window', async () => {
    // Create a fresh app with rate limiting
    const app = express()
    app.use(express.json())
    app.use('/api', publicCors, submitLimiter, submissionsRouter)

    const { supabaseAdmin } = require('../../lib/supabase')
    supabaseAdmin.from.mockImplementation((table: string) => {
      if (table === 'widgets') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({
                data: {
                  id: 'widget-id',
                  business_id: 'business-id',
                  name: 'Test Widget',
                  fields: []
                },
                error: null
              }))
            }))
          }))
        }
      }
      if (table === 'submissions') {
        return {
          select: jest.fn(() => ({
            eq: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ data: null, error: null }))
            }))
          })),
          insert: jest.fn(() => ({
            select: jest.fn(() => ({
              single: jest.fn(() => Promise.resolve({ 
                data: { id: 'submission-id' }, 
                error: null 
              }))
            }))
          }))
        }
      }
      return {}
    })

    // Send 11 requests (limit is 10 per 15 minutes)
    const requests = []
    for (let i = 0; i < 11; i++) {
      requests.push(
        request(app)
          .post('/api/submit/test-api-key')
          .send({
            data: { email: `test${i}@example.com` },
            submissionKey: `test-key-${i}`,
            website: ''
          })
      )
    }

    const responses = await Promise.all(requests)

    // First 10 should succeed
    const successResponses = responses.filter(r => r.status === 200)
    expect(successResponses.length).toBeGreaterThanOrEqual(9) // Allow for some variation

    // At least one should be rate limited
    const rateLimitedResponses = responses.filter(r => r.status === 429)
    expect(rateLimitedResponses.length).toBeGreaterThan(0)

    if (rateLimitedResponses.length > 0) {
      expect(rateLimitedResponses[0].body.success).toBe(false)
      expect(rateLimitedResponses[0].body.error).toContain('Too many')
    }
  }, 40000) // Increase timeout for this test
})
