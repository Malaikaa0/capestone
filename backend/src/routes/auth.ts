import { Router, Request, Response } from 'express'
import { z } from 'zod'
import { supabase } from '../lib/supabase'
import { validate } from '../middleware/validate'

const router = Router()

// Zod schemas
const SignupSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(8, 'Password must be at least 8 characters')
})

const LoginSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z.string().min(1, 'Password is required')
})

// POST /api/auth/signup
router.post('/signup', validate(SignupSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body

    const { data, error } = await supabase.auth.signUp({
      email,
      password
    })

    if (error) {
      return res.status(400).json({
        success: false,
        error: error.message
      })
    }

    if (!data.user) {
      return res.status(400).json({
        success: false,
        error: 'Signup failed - please try again'
      })
    }

    return res.status(201).json({
      success: true,
      data: {
        user: {
          id: data.user.id,
          email: data.user.email
        },
        session: data.session
          ? {
              access_token: data.session.access_token,
              refresh_token: data.session.refresh_token
            }
          : null,
        message: data.session
          ? 'Signup successful'
          : 'Account created. Check your email to verify your account before signing in.'
      }
    })
  } catch (error) {
    console.error('[auth] [signup]:', error)
    return res.status(500).json({
      success: false,
      error: 'Signup failed'
    })
  }
})

// POST /api/auth/login
router.post('/login', validate(LoginSchema), async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (error) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password'
      })
    }

    if (!data.user || !data.session) {
      return res.status(401).json({
        success: false,
        error: 'Login failed'
      })
    }

    return res.status(200).json({
      success: true,
      data: {
        user: {
          id: data.user.id,
          email: data.user.email
        },
        session: {
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        }
      }
    })
  } catch (error) {
    console.error('[auth] [login]:', error)
    return res.status(500).json({
      success: false,
      error: 'Login failed'
    })
  }
})

// POST /api/auth/logout
router.post('/logout', async (req: Request, res: Response) => {
  try {
    const authHeader = req.headers.authorization
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7)
      await supabase.auth.signOut()
    }

    return res.status(200).json({
      success: true,
      data: { message: 'Logged out successfully' }
    })
  } catch (error) {
    console.error('[auth] [logout]:', error)
    return res.status(500).json({
      success: false,
      error: 'Logout failed'
    })
  }
})

export default router
