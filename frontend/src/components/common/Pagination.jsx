import Button from './Button.jsx'

function Pagination({ pagination, onChange }) {
  if (!pagination || pagination.totalPages <= 1) return null

  const { page, totalPages } = pagination

  return (
    <div className="pagination-row" aria-label="Pagination">
      <Button variant="secondary" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        Previous
      </Button>
      <span>
        Page {page} of {totalPages}
      </span>
      <Button variant="secondary" onClick={() => onChange(page + 1)} disabled={page >= totalPages}>
        Next
      </Button>
    </div>
  )
}

export default Pagination
