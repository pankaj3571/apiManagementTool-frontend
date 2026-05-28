import { Link } from 'react-router-dom'
import { DashboardLayout } from '../components/layout/DashboardLayout'
import './Dashboard.css'

const stats = [
  { label: 'Total APIs', value: '24', change: '+3 this month', trend: 'up' },
  { label: 'Active Clients', value: '156', change: '+12 this week', trend: 'up' },
  { label: 'Requests Today', value: '8.4k', change: '+18% vs yesterday', trend: 'up' },
  { label: 'Error Rate', value: '0.8%', change: '-0.2% improvement', trend: 'down' },
]

const usageData = [
  { label: 'Mon', value: 40 },
  { label: 'Tue', value: 65 },
  { label: 'Wed', value: 45 },
  { label: 'Thu', value: 80 },
  { label: 'Fri', value: 55 },
  { label: 'Sat', value: 90 },
  { label: 'Sun', value: 70 },
]

const yAxisTicks = [100, 75, 50, 25, 0]

const recentRequests = [
  { endpoint: 'GET /api/users', client: 'Acme Corp', status: 200, time: '2 min ago' },
  { endpoint: 'POST /api/auth/login', client: 'Beta Ltd', status: 200, time: '5 min ago' },
  { endpoint: 'GET /api/products', client: 'Gamma Inc', status: 429, time: '8 min ago' },
  { endpoint: 'DELETE /api/session', client: 'Delta Co', status: 401, time: '12 min ago' },
  { endpoint: 'PUT /api/profile', client: 'Acme Corp', status: 200, time: '18 min ago' },
]

const maxUsage = Math.max(...usageData.map((d) => d.value))

export function Dashboard() {
  return (
    <DashboardLayout>
      <div className="dashboard">
        <header className="dashboard__header">
          <div>
            <h1 className="dashboard__title">Dashboard</h1>
            <p className="dashboard__subtitle">
              Overview of your APIs, clients, and usage metrics.
            </p>
          </div>
          <Link to="/clients/create" className="dashboard__cta">
            + New Client
          </Link>
        </header>

        <section className="dashboard__stats" aria-label="Key metrics">
          {stats.map((stat) => (
            <article key={stat.label} className="stat-card">
              <p className="stat-card__label">{stat.label}</p>
              <p className="stat-card__value">{stat.value}</p>
              <p className={`stat-card__change stat-card__change--${stat.trend}`}>
                {stat.change}
              </p>
            </article>
          ))}
        </section>

        <section className="dashboard__grid">
          <article className="panel panel--chart">
            <div className="panel__head">
              <h2 className="panel__title">API Usage</h2>
              <span className="panel__badge">Last 7 days</span>
            </div>
            <div
              className="usage-chart"
              role="img"
              aria-label="API usage bar chart for the last 7 days"
            >
              <div className="usage-chart__y-axis" aria-hidden="true">
                {yAxisTicks.map((tick) => (
                  <span key={tick}>{tick}%</span>
                ))}
              </div>
              <div className="usage-chart__plot">
                <div className="usage-chart__grid" aria-hidden="true">
                  {yAxisTicks.map((tick) => (
                    <span key={tick} className="usage-chart__grid-line" />
                  ))}
                </div>
                <div className="usage-chart__bars">
                  {usageData.map((day) => (
                    <div key={day.label} className="usage-chart__column">
                      <div className="usage-chart__bar-area">
                        <div
                          className="usage-chart__bar"
                          style={{ height: `${(day.value / maxUsage) * 100}%` }}
                          title={`${day.label}: ${day.value}%`}
                        />
                      </div>
                      <span className="usage-chart__label">{day.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </article>

          <article className="panel panel--table">
            <div className="panel__head">
              <h2 className="panel__title">Recent Requests</h2>
              <span className="panel__count">{recentRequests.length} requests</span>
            </div>
            <div className="table-wrap">
              <table className="requests-table">
                <thead>
                  <tr>
                    <th>Endpoint</th>
                    <th>Client</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRequests.map((row) => (
                    <tr key={`${row.endpoint}-${row.time}`}>
                      <td data-label="Endpoint">
                        <code>{row.endpoint}</code>
                      </td>
                      <td data-label="Client">{row.client}</td>
                      <td data-label="Status">
                        <span
                          className={`status-badge status-badge--${statusVariant(row.status)}`}
                        >
                          {row.status}
                        </span>
                      </td>
                      <td data-label="Time" className="requests-table__time">
                        {row.time}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        </section>
      </div>
    </DashboardLayout>
  )
}

function statusVariant(status: number): 'success' | 'warning' | 'danger' {
  if (status >= 200 && status < 300) return 'success'
  if (status >= 400 && status < 500) return 'warning'
  return 'danger'
}
