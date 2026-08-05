import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { widgetsApi } from '../lib/api'
import type { Field } from '../lib/types'
import '../styles/widget.css'

export default function CreateWidget() {
  const [name, setName] = useState('')
  const [fields, setFields] = useState<Field[]>([
    { name: 'name', type: 'text', label: 'Name', required: true }
  ])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  const addField = () => {
    setFields([
      ...fields,
      { name: '', type: 'text', label: '', required: false }
    ])
  }

  const removeField = (index: number) => {
    setFields(fields.filter((_, i) => i !== index))
  }

  const updateField = (index: number, updates: Partial<Field>) => {
    setFields(fields.map((field, i) => 
      i === index ? { ...field, ...updates } : field
    ))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')

    // Validate
    if (!name.trim()) {
      setError('Widget name is required')
      return
    }

    if (fields.length === 0) {
      setError('At least one field is required')
      return
    }

    for (const field of fields) {
      if (!field.name.trim() || !field.label.trim()) {
        setError('All fields must have a name and label')
        return
      }
    }

    setLoading(true)

    try {
      await widgetsApi.create({ name, fields })
      navigate('/dashboard')
    } catch (err: any) {
      setError(err.message || 'Failed to create widget')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <div className="widget-form-container">
          <div className="form-header">
            <h1>Create Widget</h1>
            <Link to="/dashboard" className="btn btn-outline">
              ← Back
            </Link>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <div className="form-card">
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Widget Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Contact Form"
                  required
                  className="form-input"
                  disabled={loading}
                />
              </div>

              <h3 className="section-title">Fields</h3>
              
              {fields.map((field, index) => (
                <div key={index} className="field-builder">
                  <div className="field-row">
                    <div className="form-group">
                      <label className="form-label">Field Name</label>
                      <input
                        type="text"
                        value={field.name}
                        onChange={(e) => updateField(index, { name: e.target.value })}
                        placeholder="email"
                        required
                        className="form-input"
                        disabled={loading}
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Label</label>
                      <input
                        type="text"
                        value={field.label}
                        onChange={(e) => updateField(index, { label: e.target.value })}
                        placeholder="Email Address"
                        required
                        className="form-input"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="field-row">
                    <div className="form-group">
                      <label className="form-label">Type</label>
                      <select
                        value={field.type}
                        onChange={(e) => updateField(index, { type: e.target.value as Field['type'] })}
                        className="form-input"
                        disabled={loading}
                      >
                        <option value="text">Text</option>
                        <option value="email">Email</option>
                        <option value="textarea">Textarea</option>
                        <option value="number">Number</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Placeholder (optional)</label>
                      <input
                        type="text"
                        value={field.placeholder || ''}
                        onChange={(e) => updateField(index, { placeholder: e.target.value })}
                        placeholder="Enter your email..."
                        className="form-input"
                        disabled={loading}
                      />
                    </div>
                  </div>

                  <div className="field-footer">
                    <label className="checkbox-label">
                      <input
                        type="checkbox"
                        checked={field.required}
                        onChange={(e) => updateField(index, { required: e.target.checked })}
                        disabled={loading}
                      />
                      Required field
                    </label>

                    {fields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeField(index)}
                        className="btn btn-danger btn-sm"
                        disabled={loading}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={addField}
                className="btn btn-outline"
                disabled={loading}
              >
                + Add Field
              </button>

              <div className="form-actions">
                <button
                  type="submit"
                  disabled={loading}
                  className="btn btn-primary"
                >
                  {loading ? 'Creating...' : 'Create Widget'}
                </button>

                <Link to="/dashboard" className="btn btn-outline">
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
