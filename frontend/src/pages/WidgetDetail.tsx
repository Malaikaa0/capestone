import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { widgetsApi } from '../lib/api'
import type { Widget } from '../lib/types'
import '../styles/widget.css'

export default function WidgetDetail() {
  const { id } = useParams<{ id: string }>()
  const [widget, setWidget] = useState<Widget | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const navigate = useNavigate()

  useEffect(() => {
    loadWidget()
  }, [id])

  const loadWidget = async () => {
    if (!id) return

    try {
      setLoading(true)
      setError('')
      const response = await widgetsApi.get(id)
      setWidget(response.widget)
    } catch (err: any) {
      setError(err.message || 'Failed to load widget')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!id || !confirm('Are you sure you want to delete this widget?')) return

    try {
      await widgetsApi.delete(id)
      navigate('/dashboard')
    } catch (err: any) {
      alert(err.message || 'Failed to delete widget')
    }
  }

  const embedCode = widget?.embed_snippet || (widget
    ? `<script src="${window.location.origin}/widget.v1.js?id=${widget.id}"></script>`
    : '')

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dashboard-container">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading widget...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error || !widget) {
    return (
      <div className="dashboard">
        <div className="dashboard-container">
          <div className="alert alert-error">
            {error || 'Widget not found'}
          </div>
          <Link to="/dashboard" className="btn btn-outline">
            Back to Dashboard
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <div className="widget-detail-container">
          <div className="form-header">
            <h1>{widget.name}</h1>
            <Link to="/dashboard" className="btn btn-outline">
              ← Back
            </Link>
          </div>

          <div className="detail-card">
            <h3>Widget Information</h3>
            <div className="info-row">
              <strong>API Key:</strong>
              <code className="api-key">{widget.api_key}</code>
            </div>
            <div className="info-row">
              <strong>Created:</strong>
              <span>{new Date(widget.created_at).toLocaleString()}</span>
            </div>
          </div>

          <div className="detail-card">
            <h3>Fields</h3>
            <div className="fields-table">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Label</th>
                    <th>Type</th>
                    <th>Required</th>
                  </tr>
                </thead>
                <tbody>
                  {widget.fields?.map((field, index) => (
                    <tr key={index}>
                      <td><code>{field.name}</code></td>
                      <td>{field.label}</td>
                      <td>{field.type}</td>
                      <td>{field.required ? 'Yes' : 'No'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="detail-card">
            <h3>Embed Code</h3>
            <p className="embed-description">
              Copy and paste this code into your website to embed the form:
            </p>
            <pre className="code-block">
              <code>{embedCode}</code>
            </pre>
          </div>

          <div className="detail-actions">
            <Link
              to={`/widgets/${id}/submissions`}
              className="btn btn-secondary"
            >
              View Submissions
            </Link>

            <button
              onClick={handleDelete}
              className="btn btn-danger"
            >
              Delete Widget
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
