import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { submissionsApi, widgetsApi } from '../lib/api'
import type { Widget, Submission } from '../lib/types'
import '../styles/widget.css'

export default function Submissions() {
  const { id } = useParams<{ id: string }>()
  const [widget, setWidget] = useState<Widget | null>(null)
  const [submissions, setSubmissions] = useState<Submission[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    if (!id) return

    try {
      setLoading(true)
      setError('')
      
      const [widgetResponse, submissionsResponse] = await Promise.all([
        widgetsApi.get(id),
        submissionsApi.list(id)
      ])

      setWidget(widgetResponse.widget)
      setSubmissions(submissionsResponse.data || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load submissions')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="dashboard">
        <div className="dashboard-container">
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading submissions...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="dashboard">
        <div className="dashboard-container">
          <div className="alert alert-error">
            {error}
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
        <div className="submissions-container">
          <div className="form-header">
            <h1>Submissions: {widget?.name}</h1>
            <div className="header-actions">
              <Link to={`/widgets/${id}`} className="btn btn-outline">
                Widget Details
              </Link>
              <Link to="/dashboard" className="btn btn-outline">
                Dashboard
              </Link>
            </div>
          </div>

          {submissions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <h3>No submissions yet</h3>
              <p>When users submit your form, their responses will appear here</p>
            </div>
          ) : (
            <>
              <div className="submissions-table-card">
                <div className="table-responsive">
                  <table className="submissions-table">
                    <thead>
                      <tr>
                        <th>Submitted At</th>
                        {widget?.fields?.map((field) => (
                          <th key={field.name}>{field.label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {submissions.map((submission) => (
                        <tr key={submission.id}>
                          <td className="date-cell">
                            {new Date(submission.created_at).toLocaleString()}
                          </td>
                          {widget?.fields?.map((field) => (
                            <td key={field.name}>
                              {submission.data[field.name] || '-'}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="submissions-footer">
                <p>Total submissions: <strong>{submissions.length}</strong></p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
