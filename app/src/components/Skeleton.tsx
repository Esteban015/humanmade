/** Bloques de carga decorativos; el estado se anuncia con un texto accesible (role="status"). */
export function Skeleton({ lines = 3, label }: { lines?: number; label: string }) {
  return (
    <div className="skeleton" role="status" aria-live="polite">
      <span className="sr-only">{label}</span>
      <div aria-hidden="true">
        {Array.from({ length: lines }, (_, i) => (
          <div key={i} className="skeleton__line" style={{ width: `${100 - i * 15}%` }} />
        ))}
      </div>
    </div>
  )
}
