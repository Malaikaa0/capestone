import { Router, Request, Response } from 'express'
import { supabaseAdmin } from '../lib/supabase'
import { publicCors } from '../middleware/corsHandler'

const router = Router()

// Preflight for the public config endpoint. Needed as its own handler because
// router.get() does not match OPTIONS, and there is no global CORS layer.
router.options('/widget/:apiKey', publicCors)

/**
 * GET /api/widget/:apiKey - Public endpoint to fetch widget configuration
 * Used by the widget script to know which fields to render
 * 
 * Cache strategy: Short cache (60 seconds) because fields can change
 */
router.get(
  '/widget/:apiKey',
  publicCors, // Allow any origin
  async (req: Request, res: Response) => {
    try {
      const { apiKey } = req.params

      const { data: widget, error } = await supabaseAdmin
        .from('widgets')
        .select('id, name, fields')
        .eq('api_key', apiKey)
        .single()

      if (error || !widget) {
        return res.status(404).json({
          success: false,
          error: 'Widget not found'
        })
      }

      // Set short cache header - config can change
      res.set('Cache-Control', 'public, max-age=60')

      return res.status(200).json({
        success: true,
        data: {
          id: widget.id,
          name: widget.name,
          fields: widget.fields
        }
      })
    } catch (error) {
      console.error('[public] [widget]:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch widget configuration'
      })
    }
  }
)

export default router
