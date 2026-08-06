import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { supabaseAdmin } from '../lib/supabase'
import { authenticate } from '../middleware/auth'
import { validate } from '../middleware/validate'
import { generateApiKey } from '../utils/crypto'

const router = Router()

// All routes require authentication
router.use(authenticate)

// Field schema for widget configuration
const FieldSchema = z.object({
  name: z.string().trim().min(1, 'Field name is required'),
  label: z.string().trim().min(1, 'Field label is required'),
  type: z.enum(['text', 'email', 'textarea', 'number']),
  required: z.boolean().default(false),
  placeholder: z.string().optional()
})

const CreateWidgetSchema = z.object({
  name: z.string().trim().min(1, 'Widget name is required').max(100),
  fields: z.array(FieldSchema).min(1, 'At least one field is required')
})

function buildEmbedSnippet(req: Request, widgetId: string): string {
  const origin = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`
  return `<script src="${origin}/widget.v1.js?id=${widgetId}"></script>`
}

function serializeWidget(req: Request, widget: any) {
  return {
    id: widget.id,
    name: widget.name,
    fields: widget.fields || [],
    api_key: widget.api_key,
    embed_snippet: buildEmbedSnippet(req, widget.id),
    created_at: widget.created_at
  }
}

// POST /api/widgets - Create new widget
router.post('/', validate(CreateWidgetSchema), async (req: Request, res: Response) => {
  try {
    const { name, fields } = req.body
    const businessId = req.user!.id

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

    const widgetPayload = serializeWidget(req, data)

    return res.status(201).json({
      success: true,
      data: widgetPayload,
      widget: widgetPayload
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
  try {
    const businessId = req.user!.id

    const { data, error } = await supabaseAdmin
      .from('widgets')
      .select('id, name, fields, api_key, created_at')
      .eq('business_id', businessId)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('[widgets] [list] Database error:', error)
      return res.status(500).json({
        success: false,
        error: 'Failed to fetch widgets'
      })
    }

    const widgets = (data || []).map((widget: any) => serializeWidget(req, widget))

    return res.status(200).json({
      success: true,
      data: widgets,
      widgets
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
    const businessId = req.user!.id

    const { data, error } = await supabaseAdmin
      .from('widgets')
      .select('*')
      .eq('id', id)
      .eq('business_id', businessId)
      .single()

    if (error || !data) {
      console.log(`[widgets] [get] Widget not found: ${id} for user: ${businessId}`)
      return res.status(404).json({
        success: false,
        error: 'Widget not found'
      })
    }

    return res.status(200).json({
      success: true,
      data: serializeWidget(req, data),
      widget: serializeWidget(req, data)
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
    const businessId = req.user!.id

    const { error } = await supabaseAdmin
      .from('widgets')
      .delete()
      .eq('id', id)
      .eq('business_id', businessId)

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
