
export default function GrowthGraph({
  data = [],
  cumulativeData = []
}) {
  const W = 560;
  const H = 230;
  const p = 36;

  const count = Math.max(
    data.length,
    cumulativeData.length,
    1
  );

  const x = (i) =>
    p + (i * (W - 2 * p)) / Math.max(1, count - 1);

  // Scores range from 0 to 100.
  const y = (value) =>
    H - p - (value / 100) * (H - 2 * p);

  const weeklyPoints = data
    .map((value, i) => `${x(i)},${y(value)}`)
    .join(' ');

  const cumulativePoints = cumulativeData
    .map((value, i) => `${x(i)},${y(value)}`)
    .join(' ');

  return (
    <div style={{ width: '100%' }}>
      {/* Graph legend */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 20,
          marginBottom: 12,
          fontSize: 12
        }}
      >
        <span style={{ color: '#3b82f6' }}>
          ● Weekly performance
        </span>

        <span style={{ color: '#22c55e' }}>
          ● Cumulative performance
        </span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Weekly and cumulative performance graph"
      >
        {/* Horizontal grid lines */}
        {[0, 20, 40, 60, 80, 100].map((value) => (
          <g key={value}>
            <line
              x1={p}
              x2={W - p}
              y1={y(value)}
              y2={y(value)}
              stroke="var(--border)"
            />

            <text
              x={p - 8}
              y={y(value) + 4}
              textAnchor="end"
              fontSize="11"
              fill="var(--muted)"
            >
              {value}
            </text>
          </g>
        ))}

        {/* Weekly performance line */}
        {data.length > 0 && (
          <polyline
            points={weeklyPoints}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Cumulative performance line */}
        {cumulativeData.length > 0 && (
          <polyline
            points={cumulativePoints}
            fill="none"
            stroke="#22c55e"
            strokeWidth="3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        )}

        {/* Weekly performance points */}
        {data.map((value, i) => (
          <g key={`weekly-${i}`}>
            <circle
              cx={x(i)}
              cy={y(value)}
              r="4.5"
              fill="var(--surface)"
              stroke="#3b82f6"
              strokeWidth="2.5"
            >
              <title>
                {`Week ${i + 1}: Weekly performance ${value}%`}
              </title>
            </circle>
          </g>
        ))}

        {/* Cumulative performance points */}
        {cumulativeData.map((value, i) => (
          <g key={`cumulative-${i}`}>
            <circle
              cx={x(i)}
              cy={y(value)}
              r="4.5"
              fill="var(--surface)"
              stroke="#22c55e"
              strokeWidth="2.5"
            >
              <title>
                {`Week ${i + 1}: Cumulative performance ${value}%`}
              </title>
            </circle>
          </g>
        ))}

        {/* Week labels */}
        {Array.from({ length: count }, (_, i) => (
          <text
            key={`label-${i}`}
            x={x(i)}
            y={H - 12}
            textAnchor="middle"
            fontSize="11"
            fill="var(--muted)"
          >
            {`W${i + 1}`}
          </text>
        ))}
      </svg>
    </div>
  );
}
