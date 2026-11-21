
import { useApi } from '../utils/useApi'
import Modal from './Modal'
import Ring from './Ring'
import GrowthGraph from './GrowthGraph'
import { ErrorBox, Loading } from './State'

function Body() {
  const { data, loading, error, reload } = useApi('/intern/ai-score')

  if (loading) return <Loading />
  if (error) return <ErrorBox message={error} onRetry={reload} />

  const overallPerformance = data.currentOverallPerformance

  return (
    <>
      <h2>AI Performance Analysis</h2>
      <p className="sub">
        Generated weekly from your task efficiency, mentor feedback and attendance.
      </p>

      {/* Weekly Performance */}
      <div className="row" style={{ gap: 28 }}>
        <div>
          <Ring value={data.score ?? 0} size={150} />
          <p style={{
            textAlign: 'center',
            fontSize: 12,
            color: 'var(--muted)',
            marginTop: 8
          }}>
            Latest weekly score
          </p>
        </div>

        <div className="sb" style={{ flex: 1, minWidth: 220 }}>
          {data.breakdown.map((b) => (
            <div key={b.label}>
              <span>
                {b.label}
                <b style={{ color: 'var(--text)' }}>{b.value}%</b>
              </span>
              <div className="bar">
                <i style={{ width: `${b.value}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Strengths and Improvements */}
      <div className="two">
        <div className="sw s-ok">
          <h5>Strengths</h5>
          <ul>
            {data.strengths.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>

        <div className="sw s-bad">
          <h5>Areas to improve</h5>
          <ul>
            {data.improvements.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
      </div>

      {/* Weekly Growth Graph */}
      <h3 style={{ fontSize: 15, marginBottom: 6 }}>
        Performance Growth
      </h3>

      <p className="sub" style={{ marginBottom: 12 }}>
        Compare your weekly score with your cumulative performance.
      </p>

      <GrowthGraph
        data={data.growth || []}
        cumulativeData={data.cumulativeGrowth || []}
      />

      {/* Current Overall Performance */}
      <div
        style={{
          marginTop: 24,
          padding: '20px 22px',
          border: '1px solid var(--border)',
          borderRadius: 14,
          background: 'var(--surface)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 16,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <div>
            <h3 style={{ fontSize: 16, margin: 0 }}>
              Current Overall Performance
            </h3>
            <p className="sub" style={{ margin: '5px 0 0' }}>
              Average of all available weekly AI scores
            </p>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div
              style={{
                fontSize: 32,
                fontWeight: 700,
                lineHeight: 1.2,
                color: '#16a34a',
              }}
            >
              {overallPerformance != null
                ? `${overallPerformance.toFixed(2)}%`
                : '--'}
            </div>
            <span style={{ fontSize: 12, color: 'var(--muted)' }}>
              Cumulative score
            </span>
          </div>
        </div>

        <div
          style={{
            height: 9,
            width: '100%',
            background: 'var(--border)',
            borderRadius: 20,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: '100%',
              width: `${Math.min(100, Math.max(0, overallPerformance ?? 0))}%`,
              background: '#16a34a',
              borderRadius: 20,
              transition: 'width 0.3s ease',
            }}
          />
        </div>

        <p
          style={{
            fontSize: 12,
            color: 'var(--muted)',
            margin: '10px 0 0',
          }}
        >
          {overallPerformance != null
            ? 'This score represents your average performance across recorded weeks.'
            : 'Overall performance will appear when weekly AI scores are available.'}
        </p>
      </div>
    </>
  )
}

export default function AiScoreDialog({ open, onClose }) {
  return (
    <Modal open={open} onClose={onClose}>
      {open && <Body />}
    </Modal>
  )
}
