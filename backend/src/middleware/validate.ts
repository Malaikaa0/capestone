import { Request, Response, NextFunction } from 'express'
import { z, ZodSchema } from 'zod'

// Middleware factory for validating request body with Zod schema
export const validate = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse(req.body)
      next()
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          error: 'Invalid request data',
          details: error.flatten()
        })
      }
      next(error)
    }
  }
}
