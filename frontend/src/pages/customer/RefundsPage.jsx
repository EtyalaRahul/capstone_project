import { useEffect, useMemo, useState } from 'react'
import { fetchMyOrders } from '../../api/orderApi.js'
import {
  createRefundClaim,
  fetchMyRefundClaims,
  uploadRefundEvidence,
} from '../../api/refundApi.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Loader from '../../components/common/Loader.jsx'
import Input from '../../components/common/Input.jsx'

const reasons = [
  ['DAMAGED_FOOD', 'Damaged food'],
  ['SPOILED_FOOD', 'Spoiled food'],
  ['WRONG_FOOD', 'Wrong food delivered'],
  ['MISSING_FOOD', 'Missing food'],
  ['INCORRECT_QUANTITY', 'Incorrect quantity'],
  ['DAMAGED_PACKAGING', 'Damaged packaging'],
  ['OTHER', 'Other food-quality issue'],
]

function RefundsPage() {
  const [orders, setOrders] = useState([])
  const [claims, setClaims] = useState([])
  const [orderId, setOrderId] = useState('')
  const [foodItemId, setFoodItemId] = useState('')
  const [reason, setReason] = useState(reasons[0][0])
  const [complaint, setComplaint] = useState('')
  const [files, setFiles] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const selectedOrder = useMemo(
    () => orders.find((order) => order._id === orderId),
    [orders, orderId],
  )

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [ordersResponse, claimsResponse] = await Promise.all([
        fetchMyOrders({ page: 1, limit: 100 }),
        fetchMyRefundClaims(),
      ])
      setOrders((ordersResponse.data || []).filter((order) => order.status === 'DELIVERED'))
      setClaims(claimsResponse.data || [])
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to load refund claims')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  const submitClaim = async (event) => {
    event.preventDefault()
    setBusy('create')
    setError('')
    try {
      await createRefundClaim({ orderId, foodItemId, reason, complaint })
      setComplaint('')
      setFoodItemId('')
      await load()
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not start the refund claim')
    } finally {
      setBusy('')
    }
  }

  const uploadEvidence = async (claimId, event) => {
    event.preventDefault()
    const selectedFiles = files[claimId] || []
    if (!selectedFiles.length) return
    setBusy(claimId)
    setError('')
    try {
      const result = await uploadRefundEvidence(claimId, selectedFiles)
      setFiles((current) => ({ ...current, [claimId]: [] }))
      await load()
      if (result.data?.aiStatus === 'UNAVAILABLE') {
        setError('Your evidence was saved and queued for human review; AI analysis is temporarily unavailable.')
      }
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Could not upload evidence')
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="customer-page container">
      <div className="commerce-header">
        <span className="section-eyebrow">Foodie Hub support</span>
        <h1>Refund claims</h1>
        <p>Upload an image for AI assessment. An admin reviews the evidence and makes the refund decision.</p>
      </div>

      {error && <ErrorState message={error} onRetry={load} />}
      <form className="detail-surface" onSubmit={submitClaim}>
        <h2>Start a claim</h2>
        <div className="input-group">
          <label className="input-label" htmlFor="refund-order">Delivered order</label>
          <select id="refund-order" className="input" value={orderId} onChange={(event) => {
            setOrderId(event.target.value)
            setFoodItemId('')
          }} required>
            <option value="">Select an order</option>
            {orders.map((order) => (
              <option key={order._id} value={order._id}>
                {order.restaurant?.name || 'Restaurant'} · {new Date(order.createdAt).toLocaleDateString()}
              </option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label" htmlFor="refund-item">Food item</label>
          <select id="refund-item" className="input" value={foodItemId} onChange={(event) => setFoodItemId(event.target.value)} required>
            <option value="">Select an item</option>
            {selectedOrder?.items?.map((item) => (
              <option key={item.foodItem} value={item.foodItem}>{item.name}</option>
            ))}
          </select>
        </div>
        <div className="input-group">
          <label className="input-label" htmlFor="refund-reason">Reason</label>
          <select id="refund-reason" className="input" value={reason} onChange={(event) => setReason(event.target.value)}>
            {reasons.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </div>
        <Input label="What happened?" value={complaint} onChange={(event) => setComplaint(event.target.value)} required />
        <Button type="submit" loading={busy === 'create'} disabled={!orders.length}>Start refund claim</Button>
        {!orders.length && <p>Only delivered orders can be selected for a claim.</p>}
      </form>

      <div className="section-head"><h2>Your claims</h2><p>Claim progress, evidence assessment, and team decisions.</p></div>
      {loading && <Loader text="Loading refund claims..." />}
      {!loading && !claims.length && <EmptyState title="No refund claims" description="Your submitted claims will appear here." />}
      {!loading && claims.length > 0 && (
        <div className="list-stack">
          {claims.map((claim) => (
            <article key={claim._id} className="list-card">
              <div>
                <h3>{claim.foodItem?.name || 'Food item'} · {claim.status === 'APPROVED' ? 'Refunded' : claim.status.replaceAll('_', ' ')}</h3>
                <p>{claim.complaint}</p>
                {claim.decisions?.map((decision, index) => (
                  <p key={`${decision.createdAt}-${index}`}>Team decision: {decision.action.replaceAll('_', ' ')} — {decision.remarks}</p>
                ))}
                {claim.evidence?.map((evidence) => (
                  <a key={evidence.publicId || evidence.url} href={evidence.url} target="_blank" rel="noreferrer">View uploaded evidence</a>
                ))}
              </div>
              {!['APPROVED', 'REJECTED'].includes(claim.status) && (
                <form onSubmit={(event) => uploadEvidence(claim._id, event)}>
                  <div className="input-group">
                    <label className="input-label" htmlFor={`evidence-${claim._id}`}>Supporting photographs (up to 3 per upload)</label>
                    <input id={`evidence-${claim._id}`} className="input" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={(event) => setFiles((current) => ({ ...current, [claim._id]: Array.from(event.target.files || []) }))} />
                  </div>
                  <Button size="sm" variant="secondary" type="submit" loading={busy === claim._id}>Upload image for analysis</Button>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default RefundsPage
