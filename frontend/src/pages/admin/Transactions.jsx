import { useCallback, useEffect, useState } from 'react'
import { fetchAdminTransactions } from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'

function Transactions() {
  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminTransactions({ page, limit: 10 })
      setData(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load transactions')
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    load()
  }, [load])

  return (
    <section className="customer-page">
      <div className="section-head">
        <h1>Transactions</h1>
        <p>Payment and order transaction records.</p>
      </div>

      {loading && <Loader text="Loading transactions..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && data.length === 0 && <EmptyState title="No transactions" />}

      {!loading && !error && data.length > 0 && (
        <>
          <div className="list-stack">
            {data.map((item) => (
              <article key={item._id} className="list-card">
                <div>
                  <h3>Order #{item._id.slice(-8).toUpperCase()}</h3>
                  <p>Restaurant: {item.restaurant?.name}</p>
                  <p>Customer: {item.customer?.firstName} {item.customer?.lastName}</p>
                  <p>Payment Method: {item.payment?.method}</p>
                  <p>Payment Status: {item.payment?.status}</p>
                  <p>Amount: Rs {item.pricing?.grandTotal?.toFixed?.(2) || '0.00'}</p>
                </div>
              </article>
            ))}
          </div>
          <Pagination pagination={pagination} onChange={setPage} />
        </>
      )}
    </section>
  )
}

export default Transactions
