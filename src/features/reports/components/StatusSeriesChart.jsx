const SERIES = [
  { key: 'completed', label: 'Atendidas', color: 'fill-emerald-500' },
  { key: 'cancelled', label: 'Canceladas', color: 'fill-slate-400' },
  { key: 'noShow', label: 'No asistidas', color: 'fill-rose-400' },
  { key: 'open', label: 'Por atender', color: 'fill-amber-400' },
]

const WIDTH = 640
const HEIGHT = 260
const PADDING = { top: 16, right: 16, bottom: 36, left: 40 }

// Paso del eje: 1, 2 o 5 por una potencia de 10, para unas 5 líneas como máximo (nunca menos de 1 cita)
function axisStep(maxTotal) {
  const raw = maxTotal / 5
  const magnitude = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 5, 10].map((factor) => factor * magnitude).find((value) => value >= raw)
  return Math.max(1, step)
}

/**
 * Barras apiladas por estado, una por semana o por mes, en SVG puro (sin librerías).
 * `data`: [{ key, label, rangeLabel, completed, cancelled, noShow, open }]; `title`: texto para lectores de pantalla.
 */
function StatusSeriesChart({ data, title }) {
  if (data.length === 0) return null

  const innerWidth = WIDTH - PADDING.left - PADDING.right
  const innerHeight = HEIGHT - PADDING.top - PADDING.bottom
  const totals = data.map((bucket) => SERIES.reduce((sum, serie) => sum + (bucket[serie.key] ?? 0), 0))
  const maxTotal = Math.max(...totals, 1)
  const step = axisStep(maxTotal)
  const axisMax = Math.ceil(maxTotal / step) * step
  const ticks = Array.from({ length: axisMax / step + 1 }, (_, index) => index * step)
  const slot = innerWidth / data.length
  const barWidth = Math.min(slot * 0.55, 56)
  const y = (value) => PADDING.top + innerHeight - (value / axisMax) * innerHeight

  return (
    <div>
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={title} className="h-auto w-full">
        {ticks.map((tick) => (
          <g key={tick}>
            <line x1={PADDING.left} x2={WIDTH - PADDING.right} y1={y(tick)} y2={y(tick)} className="stroke-slate-200" strokeDasharray={tick === 0 ? undefined : '3 3'} />
            <text x={PADDING.left - 8} y={y(tick) + 4} textAnchor="end" className="fill-slate-400 text-[11px]">
              {tick}
            </text>
          </g>
        ))}
        {data.map((bucket, index) => {
          const x = PADDING.left + slot * index + (slot - barWidth) / 2
          let cursor = 0
          return (
            <g key={bucket.key}>
              {SERIES.map((serie) => {
                const value = bucket[serie.key] ?? 0
                const top = y(cursor + value)
                const height = y(cursor) - top
                cursor += value
                return (
                  <rect key={serie.key} x={x} y={top} width={barWidth} height={height} className={serie.color} rx={2}>
                    <title>{`${bucket.rangeLabel ?? bucket.label} · ${serie.label}: ${value}`}</title>
                  </rect>
                )
              })}
              <text x={x + barWidth / 2} y={HEIGHT - PADDING.bottom + 18} textAnchor="middle" className="fill-slate-500 text-[11px]">
                {bucket.label}
              </text>
            </g>
          )
        })}
      </svg>
      <div className="mt-2 flex flex-wrap gap-4 text-xs text-slate-600">
        {SERIES.map((serie) => (
          <span key={serie.key} className="inline-flex items-center gap-1.5">
            <svg width="12" height="12" aria-hidden="true">
              <rect width="12" height="12" rx="2" className={serie.color} />
            </svg>
            {serie.label}
          </span>
        ))}
      </div>
    </div>
  )
}

export default StatusSeriesChart
