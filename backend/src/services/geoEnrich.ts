import axios from 'axios'

export interface GeoData {
  country: string | null
  city: string | null
  provider: string | null
}

// Provider A: ip-api.com
async function fetchFromProviderA(ip: string): Promise<GeoData | null> {
  try {
    const providerUrl = process.env.GEO_PROVIDER_A || 'http://ip-api.com/json'
    const response = await axios.get(`${providerUrl}/${ip}`, {
      timeout: 3000 // 3 second timeout
    })

    if (response.data.status === 'success') {
      return {
        country: response.data.country || null,
        city: response.data.city || null,
        provider: 'ip-api.com'
      }
    }
    return null
  } catch (error) {
    console.error('[geoEnrich] [providerA] failed:', error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

// Provider B: ipapi.co
async function fetchFromProviderB(ip: string): Promise<GeoData | null> {
  try {
    const providerUrl = process.env.GEO_PROVIDER_B || 'https://ipapi.co'
    const response = await axios.get(`${providerUrl}/${ip}/json`, {
      timeout: 3000 // 3 second timeout
    })

    if (response.data.country_name || response.data.city) {
      return {
        country: response.data.country_name || null,
        city: response.data.city || null,
        provider: 'ipapi.co'
      }
    }
    return null
  } catch (error) {
    console.error('[geoEnrich] [providerB] failed:', error instanceof Error ? error.message : 'Unknown error')
    return null
  }
}

/**
 * Enriches submission with geo data using fallback chain
 * Try Provider A → if fails, try Provider B → if both fail, return null
 * This function NEVER throws - it always returns a GeoData object (with nulls if all fail)
 */
export async function enrichWithGeo(ip: string): Promise<GeoData> {
  // Skip enrichment for localhost/private IPs
  if (!ip || ip === '::1' || ip === '127.0.0.1' || ip.startsWith('192.168.') || ip.startsWith('10.')) {
    return { country: null, city: null, provider: null }
  }

  // Try Provider A first
  const geoA = await fetchFromProviderA(ip)
  if (geoA) {
    return geoA
  }

  // Provider A failed, try Provider B
  const geoB = await fetchFromProviderB(ip)
  if (geoB) {
    return geoB
  }

  // Both failed - return null values but don't throw
  console.warn(`[geoEnrich] Both providers failed for IP: ${ip}`)
  return { country: null, city: null, provider: null }
}
