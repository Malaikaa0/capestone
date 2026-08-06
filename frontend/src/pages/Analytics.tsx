import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

export default function Analytics() {
  const [data, setData] = useState<any>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      try {
        const token = localStorage.getItem('token')
        const response = await fetch(`${import.meta.env.VITE_BACKEND_URL || 'http://localhost:3001'}/api/submissions/analytics`, {
          headers: {
            Authorization: `Bearer ${token}`
          }
        })
        const payload = await response.json()
        if (!response.ok) throw new Error(payload.error || 'Failed to load analytics')
        setData(payload.data)
      } catch (err: any) {
        setError(err.message || 'Failed to load analytics')
      }
    }

    load()
  }, [])

  return (
    <div className="dashboard">
      <div className="dashboard-container">
        <div className="form-header">
          <h1>Analytics</h1>
          <Link to="/dashboard" className="btn btn-outline">← Back</Link>
        </div>
        {error ? <div className="alert alert-error">{error}</div> : null}
        {data ? (
          <div className="detail-card">
            <p>Total submissions: <strong>{data.totalSubmissions}</strong></p>
            <h3>Trend</h3>
            <pre>{JSON.stringify(data.trend, null, 2)}</pre>
            <h3>Per widget</h3>
            <pre>{JSON.stringify(data.perWidget, null, 2)}</pre>
            <h3>Geo breakdown</h3>
            <pre>{JSON.stringify(data.geoBreakdown, null, 2)}</pre>
          </div>
        ) : null}
      </div>
    </div>
  )
}
