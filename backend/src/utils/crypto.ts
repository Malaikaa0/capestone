import crypto from 'crypto'

/**
 * Hash an IP address for privacy
 * We don't store raw IPs - we hash them so they can't be reverse-engineered
 */
export function hashIP(ip: string): string {
  return crypto.createHash('sha256').update(ip).digest('hex')
}

/**
 * Generate a random API key for widgets
 */
export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex')
}
