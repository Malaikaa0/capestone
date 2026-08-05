import axios from 'axios'
import { enrichWithGeo } from '../geoEnrich'

jest.mock('axios')
const mockedAxios = axios as jest.Mocked<typeof axios>

describe('Geo Enrichment Service', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  test('should return data from provider A when available', async () => {
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        status: 'success',
        country: 'Pakistan',
        city: 'Karachi'
      }
    })

    const result = await enrichWithGeo('203.0.113.1')

    expect(result.country).toBe('Pakistan')
    expect(result.city).toBe('Karachi')
    expect(result.provider).toBe('ip-api.com')
    expect(mockedAxios.get).toHaveBeenCalledTimes(1)
  })

  test('should fallback to provider B when provider A fails', async () => {
    // Provider A fails
    mockedAxios.get.mockRejectedValueOnce(new Error('Provider A down'))

    // Provider B succeeds
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        country_name: 'Pakistan',
        city: 'Islamabad'
      }
    })

    const result = await enrichWithGeo('203.0.113.1')

    expect(result.country).toBe('Pakistan')
    expect(result.city).toBe('Islamabad')
    expect(result.provider).toBe('ipapi.co')
    expect(mockedAxios.get).toHaveBeenCalledTimes(2) // Both providers tried
  })

  test('should return null values when both providers fail', async () => {
    // Both providers fail
    mockedAxios.get.mockRejectedValueOnce(new Error('Provider A down'))
    mockedAxios.get.mockRejectedValueOnce(new Error('Provider B down'))

    const result = await enrichWithGeo('203.0.113.1')

    expect(result.country).toBeNull()
    expect(result.city).toBeNull()
    expect(result.provider).toBeNull()
    expect(mockedAxios.get).toHaveBeenCalledTimes(2)
  })

  test('should skip enrichment for localhost IPs', async () => {
    const result = await enrichWithGeo('127.0.0.1')

    expect(result.country).toBeNull()
    expect(result.city).toBeNull()
    expect(result.provider).toBeNull()
    expect(mockedAxios.get).not.toHaveBeenCalled()
  })

  test('should skip enrichment for private network IPs', async () => {
    const result1 = await enrichWithGeo('192.168.1.1')
    const result2 = await enrichWithGeo('10.0.0.1')

    expect(result1.country).toBeNull()
    expect(result2.country).toBeNull()
    expect(mockedAxios.get).not.toHaveBeenCalled()
  })

  test('should handle provider A returning non-success status', async () => {
    // Provider A returns fail status
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        status: 'fail',
        message: 'Invalid IP'
      }
    })

    // Provider B succeeds
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        country_name: 'Pakistan',
        city: 'Lahore'
      }
    })

    const result = await enrichWithGeo('203.0.113.1')

    expect(result.country).toBe('Pakistan')
    expect(result.city).toBe('Lahore')
    expect(result.provider).toBe('ipapi.co')
  })

  test('should handle timeout gracefully', async () => {
    // Simulate timeout
    mockedAxios.get.mockRejectedValueOnce({ code: 'ECONNABORTED' })
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        country_name: 'Pakistan',
        city: 'Multan'
      }
    })

    const result = await enrichWithGeo('203.0.113.1')

    expect(result.provider).toBe('ipapi.co')
  })
})
