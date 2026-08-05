/**
 * API Client - Communicates ONLY with backend
 * NO Supabase on frontend!
 */

const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'

// Get JWT token from localStorage
export function getToken(): string | null {
  return localStorage.getItem('token')
}

// Save JWT token to localStorage
export function saveToken(token: string): void {
  localStorage.setItem('token', token)
}

// Remove JWT token from localStorage
export function removeToken(): void {
  localStorage.removeItem('token')
}

// Generic API request function
async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken()

  const headers = new Headers(options.headers)
  headers.set('Content-Type', 'application/json')
  
  // Add JWT token if available
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }
  
  const response = await fetch(`${BACKEND_URL}${endpoint}`, {
    ...options,
    headers,
  })
  
  if (!response.ok) {
    const errorData = await response.json().catch(() => null)
    const errorMessage = errorData?.error || `Request failed with status ${response.status}`
    throw new Error(errorMessage)
  }
  
  return response.json()
}

// Auth API
export const authApi = {
  signup: async (email: string, password: string) => {
    const response = await apiRequest<{ 
      success: boolean
      data: { 
        user: { id: string; email: string }
        session: { access_token: string; refresh_token: string } | null
        message?: string
      }
    }>(
      '/api/auth/signup',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    )
    if (response.data?.session?.access_token) {
      saveToken(response.data.session.access_token)
    }
    return response.data
  },
  
  login: async (email: string, password: string) => {
    const response = await apiRequest<{ 
      success: boolean
      data: { 
        user: { id: string; email: string }
        session: { access_token: string; refresh_token: string }
      }
    }>(
      '/api/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    )
    if (response.data?.session?.access_token) {
      saveToken(response.data.session.access_token)
    }
    return response.data
  },
  
  logout: () => {
    removeToken()
  },
}

// Widgets API
export const widgetsApi = {
  list: async () => {
    return apiRequest<{ success: boolean; widgets: any[] }>('/api/widgets')
  },
  
  get: async (id: string) => {
    return apiRequest<{ success: boolean; widget: any }>(`/api/widgets/${id}`)
  },
  
  create: async (data: { name: string; fields: any[] }) => {
    return apiRequest<{ success: boolean; widget: any }>('/api/widgets', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  },
  
  delete: async (id: string) => {
    return apiRequest<{ success: boolean }>(`/api/widgets/${id}`, {
      method: 'DELETE',
    })
  },
}

// Submissions API
export const submissionsApi = {
  list: async (widgetId: string) => {
    return apiRequest<{ success: boolean; data: any[] }>(
      `/api/submissions/${widgetId}`
    )
  },
}
