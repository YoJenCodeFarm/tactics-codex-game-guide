/**
 * Zero-dependency, OWASP-safe inline SVG Data Visualization Components
 * Theme-aware via CSS custom properties, WCAG AA contrast, tabular numerals.
 */

export interface BarDatum {
  label: string;
  value: number;
  displayValue?: string;
  subLabel?: string;
  accent?: 'primary' | 'ok' | 'warn' | 'danger' | 'info';
}

const ACCENT_VAR: Record<NonNullable<BarDatum['accent']>, string> = {
  primary: 'var(--accent-active)',
  ok: 'var(--status-ok)',
  warn: 'var(--status-warn)',
  danger: 'var(--status-danger)',
  info: 'var(--status-info)',
};

export function HorizontalBarChart({
  title,
  subtitle,
  data,
  maxValue,
}: {
  title: string;
  subtitle?: string;
  data: BarDatum[];
  maxValue?: number;
}) {
  const peak = maxValue ?? Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="chart-surface">
      <div>
        <h3 className="chart-title">{title}</h3>
        {subtitle && <p className="muted-note" style={{ fontSize: '12px', marginTop: 2 }}>{subtitle}</p>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {data.map((item) => {
          const pct = Math.max(2, Math.min(100, (item.value / peak) * 100));
          const fill = ACCENT_VAR[item.accent ?? 'primary'];
          return (
            <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', fontSize: '12px' }}>
                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                  {item.label}
                  {item.subLabel && (
                    <span style={{ color: 'var(--text-muted)', fontWeight: 400, marginLeft: '6px' }}>
                      {item.subLabel}
                    </span>
                  )}
                </span>
                <span className="mono" style={{ fontWeight: 700, color: fill }}>
                  {item.displayValue ?? item.value.toLocaleString()}
                </span>
              </div>
              <svg width="100%" height="12" role="img" aria-label={`${item.label}: ${item.displayValue ?? item.value}`}>
                <rect x="0" y="1" width="100%" height="10" rx="5" fill="var(--bg-subtle)" />
                <rect x="0" y="1" width={`${pct}%`} height="10" rx="5" fill={fill} />
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export interface RadarAxis {
  label: string;
  value: number; // 0 - 100
  rawText?: string;
}

export function StatRadarChart({
  title,
  axes,
  size = 240,
}: {
  title: string;
  axes: RadarAxis[];
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.34;
  const n = Math.max(3, axes.length);

  const pointAt = (idx: number, ratio: number) => {
    const angle = (Math.PI * 2 * idx) / n - Math.PI / 2;
    return {
      x: cx + Math.cos(angle) * radius * ratio,
      y: cy + Math.sin(angle) * radius * ratio,
    };
  };

  const ringPolygons = [0.25, 0.5, 0.75, 1].map((r) =>
    axes
      .map((_, i) => {
        const p = pointAt(i, r);
        return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
      })
      .join(' ')
  );

  const dataPoints = axes
    .map((a, i) => {
      const clamped = Math.max(8, Math.min(100, a.value)) / 100;
      const p = pointAt(i, clamped);
      return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="chart-surface" style={{ alignItems: 'center' }}>
      <h3 className="chart-title" style={{ alignSelf: 'flex-start' }}>{title}</h3>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        role="img"
        aria-label={title}
        style={{ maxWidth: '100%', height: 'auto' }}
      >
        {ringPolygons.map((pts, idx) => (
          <polygon
            key={idx}
            points={pts}
            fill="none"
            stroke="var(--border-strong)"
            strokeOpacity={idx === 3 ? 0.65 : 0.35}
            strokeWidth={1}
          />
        ))}
        {axes.map((a, i) => {
          const outer = pointAt(i, 1);
          const lbl = pointAt(i, 1.24);
          return (
            <g key={a.label}>
              <line
                x1={cx}
                y1={cy}
                x2={outer.x}
                y2={outer.y}
                stroke="var(--border-subtle)"
                strokeWidth={1}
              />
              <text
                x={lbl.x}
                y={lbl.y}
                textAnchor="middle"
                dominantBaseline="central"
                fill="var(--text-secondary)"
                fontSize="11"
                fontWeight="600"
              >
                {a.label}
              </text>
            </g>
          );
        })}
        <polygon
          points={dataPoints}
          fill="var(--accent-active)"
          fillOpacity={0.22}
          stroke="var(--accent-active)"
          strokeWidth={2}
        />
        {axes.map((a, i) => {
          const clamped = Math.max(8, Math.min(100, a.value)) / 100;
          const p = pointAt(i, clamped);
          return (
            <circle
              key={`dot-${a.label}`}
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill="var(--accent-active)"
            />
          );
        })}
      </svg>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', justifyContent: 'center' }}>
        {axes.map((a) => (
          <span key={`leg-${a.label}`} className="badge badge-neutral mono">
            {a.label} {a.rawText ?? `${Math.round(a.value)}%`}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DonutCoverageChart({
  title,
  owned,
  total,
  accent = 'var(--accent-active)',
  subLabel,
}: {
  title: string;
  owned: number;
  total: number;
  accent?: string;
  subLabel?: string;
}) {
  const safeTotal = Math.max(1, total);
  const clampedOwned = Math.min(safeTotal, Math.max(0, owned));
  const pct = Math.round((clampedOwned / safeTotal) * 100);
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const dash = (clampedOwned / safeTotal) * circumference;

  return (
    <div className="stat-box" style={{ flexDirection: 'row', alignItems: 'center', gap: '14px' }}>
      <svg width="88" height="88" viewBox="0 0 88 88" role="img" aria-label={`${title} ${pct}%`}>
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke="var(--bg-subtle)"
          strokeWidth="9"
        />
        <circle
          cx="44"
          cy="44"
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${dash.toFixed(1)} ${circumference.toFixed(1)}`}
          transform="rotate(-90 44 44)"
        />
        <text
          x="44"
          y="44"
          textAnchor="middle"
          dominantBaseline="central"
          fill="var(--text-primary)"
          fontSize="15"
          fontWeight="700"
          className="mono"
        >
          {pct}%
        </text>
      </svg>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', minWidth: 0 }}>
        <strong style={{ fontSize: '14px' }}>{title}</strong>
        <span className="mono" style={{ fontSize: '13px', color: accent, fontWeight: 700 }}>
          已持有 {clampedOwned} / 全圖鑑 {total}
        </span>
        {subLabel && <span className="stat-sub">{subLabel}</span>}
      </div>
    </div>
  );
}

export interface SpeedRngUnit {
  name: string;
  speed: number;
  isEnemy?: boolean;
}

export function SpeedRngRangeChart({
  title,
  units,
}: {
  title: string;
  units: SpeedRngUnit[];
}) {
  const valid = units.filter((u) => u.speed > 0);
  if (valid.length === 0) return null;

  const maxEffective = Math.max(...valid.map((u) => u.speed / 0.95), 320);
  const minEffective = Math.max(0, Math.min(...valid.map((u) => u.speed)) - 25);
  const span = Math.max(20, maxEffective - minEffective);

  return (
    <div className="chart-surface">
      <div>
        <h3 className="chart-title">{title}</h3>
        <p className="muted-note" style={{ fontSize: '12px', marginTop: 2 }}>
          條狀區間代表開場 0%～5% 隨機速攻值等效速度（[面板速, 面板速 ÷ 0.95]）；區間重疊即代表存在亂速超車風險。
        </p>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
        {valid.map((u) => {
          const minEff = u.speed;
          const maxEff = Math.round((u.speed / 0.95) * 10) / 10;
          const leftPct = Math.max(0, ((minEff - minEffective) / span) * 100);
          const widthPct = Math.max(3, ((maxEff - minEff) / span) * 100);
          const color = u.isEnemy ? 'var(--status-danger)' : 'var(--accent-active)';
          return (
            <div key={`${u.name}-${u.speed}-${u.isEnemy ? 'e' : 'a'}`} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px' }}>
                <span style={{ fontWeight: 600 }}>
                  {u.isEnemy ? '敵方｜' : '我方｜'}
                  {u.name}
                </span>
                <span className="mono" style={{ color }}>
                  面板 {u.speed} 速 → 亂速區間 [{minEff} ～ {maxEff}]
                </span>
              </div>
              <div className="timeline-track">
                <div
                  className="timeline-bar"
                  style={{
                    left: `${leftPct.toFixed(1)}%`,
                    width: `${widthPct.toFixed(1)}%`,
                    background: color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
