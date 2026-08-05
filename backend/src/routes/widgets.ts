import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase'
import { authenticate } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { generateApiKey } from '../utils/crypto'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Debug middleware to confirm we reach here after auth
router.use((req, res, next) => {
  console.log(`[widgets] [MIDDLEWARE] ✅ Reached widgets router after auth`)
  console.log(`[widgets] [MIDDLEWARE] Path: ${req.path}, Method: ${req.method}`)
  next()
})

// Field schema for widget configuration
const FieldSchema = z.object({
  name: z.string().min(1, 'Field name is required'),
  type: z.enum(['text', 'email', 'textarea', 'number']),
  required: z.boolean().default(false),
  placeholder: z.string().optional()
})

const CreateWidgetSchema = z.object({
  name: z.string().min(1, 'Widget name is required').max(100),
  fields: z.array(FieldSchema).min(1, 'At least one field is required')
})

// POST /api/widgets - Create new widget
router.post('/', validate(CreateWidgetSchema), async (req: Request, res: Response) => {
  try {
    const { name, fields } = req.body
    const businessId = req.user!.id // From JWT, not request body

    console.log(`[widgets] [create] User ID: ${businessId}, Widget name: ${name}`)

    // Generate unique API key
    const apiKey = generateApiKey()

    const { data, error } = await supabaseAdmin
      .from('widgets')
      .insert({
        business_id: businessId,
        name,
        fields,
        api_key: apiKey
      })
      .select()
      .single()

    if (error) {
      console.error('[widgets] [create] Database error:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to create widget'
      })
    }

    console.log(`[widgets] [create] Created widget: ${data.id}`)

    return res.status(201).json({
      success: true,
      widget: { // Changed from 'data' to 'widget'
        id: data.id,
        name: data.name,
        fields: data.fields,
        api_key: data.api_key,
        created_at: data.created_at
      }
    })
  } catch (error) {
    console.error('[widgets] [create] Exception:', error)
    return res.status(500).json({
      success: false,
      error: 'Failed to create widget'
    })
  }
})

// GET /api/widgets - List all widgets for logged-in business
router.get('/', async (req: Request, res: Response) => {
  console.log(`[widgets] [list] ⭐ ROUTE HANDLER CALLED ⭐`)
  try {
    const businessId = req.user!.id // Multi-tenant isolation

    console.log(`[widgets] [list] ================================`)
    console.log(`[widgets] [list] User ID: ${businessId}`)
    console.log(`[widgets] [list] Request method: ${req.method}`)
    console.log(`[widgets] [list] Request path: ${req.path}`)
    console.log(`[widgets] [list] Request URL: ${req.originalUrl}`)

    const { data, error } = await supabaseAdmin
      .from('widgets')
      .select('id, name, fields, api_key, created_at')
      .eq('business_id', businessId) // CRITICAL: filter by JWT user ID
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[widgets] [list] Database error:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch widgets'
      })
    }

    console.log(`[widgets] [list] Found ${data?.length || 0} widgets for user ${businessId}`)
    if (data && data.length > 0) {
      console.log(`[widgets] [list] Widget IDs:`, data.map(w => w.id))
    }
    console.log(`[widgets] [list] ================================`)

    // IMPORTANT: Return empty array if no widgets, don't return error
    return res.status(200).json({
      success: true,
      widgets: data || [] // Changed from 'data' to 'widgets' to match frontend
    })
  } catch (error) {
    console.error('[widgets] [list] Exception:', error)
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch widgets'
    })
  }
})

// GET /api/widgets/:id - Get single widget detail
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const businessId = req.user!.id // Multi-tenant isolation

    console.log(`[widgets] [get] User ID: ${businessId}, Widget ID: ${id}`)

    const { data, error } = await supabaseAdmin
      .from('widgets')
      .select('*')
      .eq('id', id)
      .eq('business_id', businessId) // CRITICAL: ensure widget belongs to this business
      .single()

    if (error) {
      console.error('[widgets] [get] Database error:', error)
    }

    if (!data) {
      console.log(`[widgets] [get] Widget not found: ${id} for user: ${businessId}`)
      return res.status(404).json({  // Changed from 400 to 404
        success: false,
        error: 'Widget not found'
      })
    }

    console.log(`[widgets] [get] Found widget: ${data.name}`)

    return res.status(200).json({
      success: true,
      widget: data // Changed from 'data' to 'widget' to match frontend
    })
  } catch (error) {
    console.error('[widgets] [get] Exception:', error)
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch widget'
    })
  }
})

// DELETE /api/widgets/:id - Delete widget
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params
    const businessId = req.user!.id // Multi-tenant isolation

    const { error } = await supabaseAdmin
      .from('widgets')
      .delete()
      .eq('id', id)
      .eq('business_id', businessId) // CRITICAL: only delete if owned by this business

    if (error) {
      console.error('[widgets] [delete]:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to delete widget'
      })
    }

    return res.status(200).json({
      success: true,
      data: { message: 'Widget deleted successfully' }
    })
  } catch (error) {
    console.error('[widgets] [delete]:', error)
    return res.status(500).json({
      success: false,
      error: 'Failed to delete widget'
    })
  }
})

export default router
