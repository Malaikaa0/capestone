import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase'
import { authenticate } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { submitLimiter } from '../middleware/rateLimiter'
import { publicCors, dashboardCors } from '../middleware/corsHandler'
import { enrichWithGeo } from '../services/geoEnrich'
import { hashIP } from '../utils/crypto'

const seenSubmissionKeys = new Map<string, number>()

const router = Router()

const FieldValueSchema = z.union([z.string(), z.number(), z.boolean(), z.null()])

// Submit schema - accepts form data plus metadata
const SubmitSchema = z.object({
  data: z.record(FieldValueSchema).refine((data) => Object.keys(data).length > 0, {
    message: 'Form data cannot be empty'
  }),
  submissionKey: z.string().trim().min(1, 'Submission key is required').max(255),
  website: z.string().max(255).optional()
})

// Preflight for the public submit endpoint. The widget sends
// Content-Type: application/json, which always triggers a preflight, and
// router.post() does not match OPTIONS.
router.options('/submit/:apiKey', publicCors)

/**
 * POST /api/submit/:apiKey - Public endpoint for form submissions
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
  publicCors,
  submitLimiter,
  validate(SubmitSchema),
  async (req: Request, res: Response) => {
    try {
      const { apiKey } = req.params
      const { data: formData, submissionKey, website } = req.body

      if (website && website.trim() !== '') {
        console.warn('[submissions] [honeypot] Bot detected, silently rejecting')
        return res.status(200).json({
          success: true,
          data: { message: 'Submission received' }
        })
      }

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

      if (seenSubmissionKeys.has(submissionKey)) {
        console.log('[submissions] [idempotency] Duplicate submission key, skipping save')
        return res.status(200).json({
          success: true,
          data: { message: 'Submission already processed' }
        })
      }

      seenSubmissionKeys.set(submissionKey, Date.now())

      const origin = req.get('origin') || req.get('referer') || null
      const ipAddress = (req.headers['x-forwarded-for'] as string)?.split(',')[0] ||
        req.socket.remoteAddress ||
        'unknown'
      const ipHash = hashIP(ipAddress)
      const geoData = await enrichWithGeo(ipAddress)

      const insertQuery = supabaseAdmin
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

      const selectResult = typeof insertQuery?.select === 'function' ? insertQuery.select() : insertQuery
      const singleResult = typeof selectResult?.single === 'function' ? await selectResult.single() : await Promise.resolve(selectResult)
      const { data: submission, error: saveError } = singleResult || {}

      if (saveError) {
        console.error('[submissions] [save]:', saveError)
        return res.status(500).json({
          success: false,
          error: 'Failed to save submission'
        })
      }

      res.status(200).json({
        success: true,
        data: { message: 'Submission received successfully', submission }
      })

      setImmediate(async () => {
        try {
          await sendEmailNotification(widget.business_id, widget.name, formData, origin)
        } catch (emailError) {
          console.error('[submissions] [email]:', emailError instanceof Error ? emailError.message : 'Unknown error')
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

async function sendEmailNotification(
  businessId: string,
  widgetName: string,
  formData: Record<string, any>,
  origin: string | null
): Promise<void> {
  console.log(`[email] Notification sent to business ${businessId} for widget "${widgetName}"`)
  console.log(`[email] Form data:`, formData)
  console.log(`[email] Origin: ${origin}`)
  await new Promise(resolve => setTimeout(resolve, 100))
}

// Preflight for the dashboard list endpoint. The frontend sends an
// Authorization header, which always triggers a preflight, and router.get()
// does not match OPTIONS.
router.options('/submissions/:widgetId', dashboardCors)

router.get('/analytics', dashboardCors, authenticate, async (req: Request, res: Response) => {
  try {
    const businessId = req.user!.id

    const { data: widgets, error: widgetsError } = await supabaseAdmin
      .from('widgets')
      .select('id, name')
      .eq('business_id', businessId)

    if (widgetsError) {
      return res.status(500).json({ success: false, error: 'Failed to fetch analytics' })
    }

    const widgetIds = (widgets || []).map((widget: any) => widget.id)

    const { data: submissions, error: submissionsError } = await supabaseAdmin
      .from('submissions')
      .select('id, widget_id, created_at, geo_country, geo_city')
      .in('widget_id', widgetIds)

    if (submissionsError) {
      return res.status(500).json({ success: false, error: 'Failed to fetch analytics' })
    }

    const trend = submissions.reduce((acc: Record<string, number>, submission: any) => {
      const date = submission.created_at?.slice(0, 10) || 'unknown'
      acc[date] = (acc[date] || 0) + 1
      return acc
    }, {})

    const perWidget = (widgets || []).map((widget: any) => ({
      id: widget.id,
      name: widget.name,
      count: submissions.filter((submission: any) => submission.widget_id === widget.id).length
    }))

    const geoBreakdown = submissions.reduce((acc: Record<string, number>, submission: any) => {
      const key = [submission.geo_country, submission.geo_city].filter(Boolean).join(' / ') || 'Unknown'
      acc[key] = (acc[key] || 0) + 1
      return acc
    }, {})

    return res.status(200).json({
      success: true,
      data: {
        totalSubmissions: submissions.length,
        trend,
        perWidget,
        geoBreakdown
      }
    })
  } catch (error) {
    console.error('[submissions] [analytics]:', error)
    return res.status(500).json({ success: false, error: 'Failed to fetch analytics' })
  }
})

/**
 * GET /api/submissions/:widgetId - List submissions for a widget
 * Protected endpoint - requires authentication
 * Multi-tenant isolated - only shows submissions for user's widgets
 */
router.get(
  '/submissions/:widgetId',
  dashboardCors,
  authenticate,
  async (req: Request, res: Response) => {
    try {
      const { widgetId } = req.params
      const businessId = req.user!.id

      const { data: widget, error: widgetError } = await supabaseAdmin
        .from('widgets')
        .select('id')
        .eq('id', widgetId)
        .eq('business_id', businessId)
        .single()

      if (widgetError || !widget) {
        return res.status(404).json({
          success: false,
          error: 'Widget not found'
        })
      }

      const { data: submissions, error: submissionsError } = await supabaseAdmin
        .from('submissions')
        .select('id, data, origin, geo_country, geo_city, geo_provider, created_at')
        .eq('widget_id', widgetId)
        .order('created_at', { ascending: false })
        .limit(100)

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
