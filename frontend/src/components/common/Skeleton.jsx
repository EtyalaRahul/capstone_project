function Skeleton({ variant = 'card', count = 1 }) {
  return (
    <div className={`skeleton-grid skeleton-grid--${variant}`} role="status" aria-label="Loading content">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={`skeleton skeleton--${variant}`} aria-hidden="true">
          <span className="skeleton__media" />
          <span className="skeleton__line skeleton__line--strong" />
          <span className="skeleton__line" />
          <span className="skeleton__line skeleton__line--short" />
        </div>
      ))}
    </div>
  )
}

export default Skeleton