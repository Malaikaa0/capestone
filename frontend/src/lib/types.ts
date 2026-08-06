// User type
export type User = {
  id: string
  email: string
}

// Field type for widget forms
export type Field = {
  name: string
  type: 'text' | 'email' | 'textarea' | 'number'
  label: string
  required: boolean
  placeholder?: string
}

// Widget type
export type Widget = {
  id: string
  name: string
  fields: Field[]
  api_key: string
  embed_snippet?: string
  created_at: string
}

// Submission type
export type Submission = {
  id: string
  widget_id: string
  data: Record<string, any>
  created_at: string
  origin?: string
  geo_country?: string
  geo_city?: string
}
