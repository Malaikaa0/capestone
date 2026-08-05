import { Request, Response, NextFunction } from 'express'
import { supabase } from '../lib/supabase'

// Extend Express Request to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string
        email?: string
      }
    }
  }
}

/**
 * Middleware to verify JWT token and attach user to request
 * CRITICAL: All downstream queries MUST filter by req.user.id
 * NEVER trust user ID from request body - always use JWT-verified ID
 */
export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization
    
    console.log(`[auth] ===== AUTHENTICATION CHECK =====`)
    console.log(`[auth] Path: ${req.path}`)
    console.log(`[auth] Method: ${req.method}`)
    console.log(`[auth] Auth Header Present: ${!!authHeader}`)
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('[auth] ❌ Missing or invalid authorization header')
      return res.status(401).json({
        success: false,
        error: 'Missing or invalid authorization header'
      })
    }

    const token = authHeader.substring(7) // Remove 'Bearer ' prefix
    console.log(`[auth] Token length: ${token.length}`)

    const { data: { user }, error } = await supabase.auth.getUser(token)

    if (error || !user) {
      console.log('[auth] ❌ Invalid or expired token:', error?.message)
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      })
    }

    // Attach user to request object
    // This is the ONLY source of truth for tenant ID
    req.user = {
      id: user.id,
      email: user.email
    }

    console.log(`[auth] ✅ Authenticated user: ${user.email} (${user.id})`)
    console.log(`[auth] =====================================`)

    next()
  } catch (error) {
    console.error('[auth middleware] Exception:', error)
    return res.status(500).json({
      success: false,
      error: 'Authentication failed'
    })
  }
}
