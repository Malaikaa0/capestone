import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { widgetsApi } from '../lib/api'
import type { Widget } from '../lib/types'
import '../styles/dashboard.css'

export default function Dashboard() {
  const [widgets, setWidgets] = useState<Widget[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const { signOut } = useAuth()
  const navigate = useNavigate()

  useEffect(() => {
    loadWidgets()
  }, [])

  const loadWidgets = async () => {
    try {
      setLoading(true)
      setError('')
      const response = await widgetsApi.list()
      setWidgets(response.widgets || response.data || [])
    } catch (err: any) {
      setError(err.message || 'Failed to load widgets')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    signOut()
    navigate('/login')
  }

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this widget?')) return

    try {
      await widgetsApi.delete(id)
      setWidgets(widgets.filter(w => w.id !== id))
    } catch (err: any) {
      alert(err.message || 'Failed to delete widget')
    }
  }

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <div className="dashboard-header">
          <h1>Dashboard</h1>
          <div className="dashboard-actions">
            <Link to="/widgets/new" className="btn btn-primary">
              + Create Widget
            </Link>
            <button onClick={handleLogout} className="btn btn-outline">
              Logout
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-error">
            {error}
          </div>
        )}

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading widgets...</p>
          </div>
        ) : widgets.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <h3>No widgets yet</h3>
            <p>Create your first widget to start collecting form submissions</p>
            <Link to="/widgets/new" className="btn btn-primary">
              + Create Your First Widget
            </Link>
          </div>
        ) : (
          <>
            <div className="widget-grid">
              {widgets.map((widget) => (
                <div key={widget.id} className="widget-card">
                  <h3>{widget.name}</h3>
                  <p className="widget-meta">
                    📋 {widget.fields?.length || 0} fields
                  </p>
                  <p className="widget-date">
                    Created {new Date(widget.created_at).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}
                  </p>
                  
                  <div className="widget-actions">
                    <Link to={`/widgets/${widget.id}`} className="btn btn-primary btn-sm">
                      View
                    </Link>
                    <Link to={`/widgets/${widget.id}/submissions`} className="btn btn-secondary btn-sm">
                      Submissions
                    </Link>
                    <button onClick={() => handleDelete(widget.id)} className="btn btn-danger btn-sm">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="dashboard-footer">
              <p>Total widgets: {widgets.length}</p>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
