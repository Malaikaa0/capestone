import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase'
import { authenticate } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { submitLimiter } from '../middleware/rateLimiter'
import { publicCors, dashboardCors } from '../middleware/corsHandler'
import { enrichWithGeo } from '../services/geoEnrich'
import { hashIP } from '../utils/crypto'

const router = Router()

// Submit schema - accepts any form data plus metadata
const SubmitSchema = z.object({
  data: z.record(z.any()).refine((data) => Object.keys(data).length > 0, {
    message: 'Form data cannot be empty'
  }),
  submissionKey: z.string().min(1, 'Submission key is required'),
  website: z.string().optional() // Honeypot field
})

// Preflight for the public submit endpoint. The widget sends
// Content-Type: application/json, which always triggers a preflight, and
// router.post() does not match OPTIONS.
router.options('/submit/:apiKey', publicCors)

/**
 * POST /api/submit/:apiKey - Public endpoint for form submissions
 * This is the core endpoint that widgets use
 * 
 * Features:
 * - Rate limited (10 per 15min per IP)
 * - Honeypot spam detection
 * - Idempotency (duplicate submission prevention)
 * - Geo enrichment with fallback chain
 * - Background email notification
 * - Graceful degradation (submission always saves)
 */
router.post(
  '/submit/:apiKey',
  publicCors, // Allow any origin
  submitLimiter, // Rate limiting
  validate(SubmitSchema),
  async (req: Request, res: Response) => {
    try {
      const { apiKey } = req.params
      const { data: formData, submissionKey, website } = req.body

      // 1. HONEYPOT CHECK - Silent rejection if filled
      // Bots fill hidden fields, humans don't see them
      if (website && website.trim() !== '') {
        console.warn('[submissions] [honeypot] Bot detected, silently rejecting')
        // Return 200 to not alert the bot
        return res.status(200).json({
          success: true,
          data: { message: 'Submission received' }
        })
      }

      // 2. LOOKUP WIDGET BY API KEY
      const { data: widget, error: widgetError } = await supabaseAdmin
        .from('widgets')
        .select('id, business_id, name, fields')
        .eq('api_key', apiKey)
        .single()

      if (widgetError || !widget) {
        return res.status(404).json({
          success: false,
          error: 'Invalid widget key'
        })
      }

      // 3. IDEMPOTENCY CHECK - Prevent duplicate submissions
      const { data: existingSubmission } = await supabaseAdmin
        .from('submissions')
        .select('id')
        .eq('submission_key', submissionKey)
        .single()

      if (existingSubmission) {
        console.log('[submissions] [idempotency] Duplicate submission key, skipping save')
        // Return 200 - already processed
        return res.status(200).json({
          success: true,
          data: { message: 'Submission already processed' }
        })
      }

      // 4. EXTRACT VISITOR INFO
      const origin = req.get('origin') || req.get('referer') || null
      const ipAddress = (req.headers['x-forwarded-for'] as string)?.split(',')[0] || 
                        req.socket.remoteAddress || 
                        'unknown'
      const ipHash = hashIP(ipAddress)

      // 5. GEO ENRICHMENT WITH FALLBACK CHAIN
      // This never throws - returns null values if both providers fail
      const geoData = await enrichWithGeo(ipAddress)

      // 6. SAVE SUBMISSION (CORE - MUST ALWAYS SUCCEED)
      const { data: submission, error: saveError } = await supabaseAdmin
        .from('submissions')
        .insert({
          widget_id: widget.id,
          data: formData,
          origin,
          ip_hash: ipHash,
          submission_key: submissionKey,
          geo_country: geoData.country,
          geo_city: geoData.city,
          geo_provider: geoData.provider
        })
        .select()
        .single()

      if (saveError) {
        console.error('[submissions] [save]:', saveError)
        return res.status(500).json({
          success: false,
          error: 'Failed to save submission'
        })
      }

      // 7. RESPOND IMMEDIATELY - Don't wait for email
      res.status(200).json({
        success: true,
        data: { message: 'Submission received successfully' }
      })

      // 8. BACKGROUND JOB - Send email notification (fire and forget)
      // Uses setImmediate to run after response is sent
      // If this fails, submission is already saved
      setImmediate(async () => {
        try {
          await sendEmailNotification(widget.business_id, widget.name, formData, origin)
        } catch (emailError) {
          console.error('[submissions] [email]:', emailError instanceof Error ? emailError.message : 'Unknown error')
          // Don't throw - submission is already saved and response sent
        }
      })

    } catch (error) {
      console.error('[submissions] [submit]:', error)
      return res.status(500).json({
        success: false,
        error: 'Submission failed'
      })
    }
  }
)

/**
 * Background email notification function
 * This is a placeholder - real implementation would use an email service
 */
async function sendEmailNotification(
  businessId: string,
  widgetName: string,
  formData: Record<string, any>,
  origin: string | null
): Promise<void> {
  // In production, this would:
  // 1. Fetch business email from auth.users
  // 2. Send via SendGrid/Mailgun/etc
  // 3. Log the result
  
  console.log(`[email] Notification sent to business ${businessId} for widget "${widgetName}"`)
  console.log(`[email] Form data:`, formData)
  console.log(`[email] Origin: ${origin}`)
  
  // Simulate email service call
  await new Promise(resolve => setTimeout(resolve, 100))
}

// Preflight for the dashboard list endpoint. The frontend sends an
// Authorization header, which always triggers a preflight, and router.get()
// does not match OPTIONS.
router.options('/submissions/:widgetId', dashboardCors)

/**
 * GET /api/submissions/:widgetId - List submissions for a widget
 * Protected endpoint - requires authentication
 * Multi-tenant isolated - only shows submissions for user's widgets
 */
router.get(
  '/submissions/:widgetId',
  dashboardCors, // Dashboard-only: not a public widget endpoint
  authenticate,
  async (req: Request, res: Response) => {
    try {
      const { widgetId } = req.params
      const businessId = req.user!.id // From JWT

      // First verify widget belongs to this business (multi-tenant isolation)
      const { data: widget, error: widgetError } = await supabaseAdmin
        .from('widgets')
        .select('id')
        .eq('id', widgetId)
        .eq('business_id', businessId) // CRITICAL: verify ownership
        .single()

      if (widgetError || !widget) {
        return res.status(404).json({
          success: false,
          error: 'Widget not found'
        })
      }

      // Fetch submissions for this widget
      const { data: submissions, error: submissionsError } = await supabaseAdmin
        .from('submissions')
        .select('id, data, origin, geo_country, geo_city, geo_provider, created_at')
        .eq('widget_id', widgetId)
        .order('created_at', { ascending: false })
        .limit(100) // Pagination for performance

      if (submissionsError) {
        console.error('[submissions] [list]:', submissionsError)
        return res.status(500).json({
          success: false,
          error: 'Failed to fetch submissions'
        })
      }

      return res.status(200).json({
        success: true,
        data: submissions || []
      })
    } catch (error) {
      console.error('[submissions] [list]:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch submissions'
      })
    }
  }
)

export default router
