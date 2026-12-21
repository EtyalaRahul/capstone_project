import { useCallback, useEffect, useState } from 'react'
import {
  approveDeliveryPartner,
  fetchAdminDeliveryPartners,
  rejectDeliveryPartner,
  updateAdminUserStatus,
} from '../../api/adminApi.js'
import Loader from '../../components/common/Loader.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import Pagination from '../../components/common/Pagination.jsx'
import Button from '../../components/common/Button.jsx'
import Input from '../../components/common/Input.jsx'

function DeliveryPartners() {
  const [search, setSearch] = useState('')
  const [approvalStatus, setApprovalStatus] = useState('')
  const [data, setData] = useState([])
  const [pagination, setPagination] = useState(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rejectionReasons, setRejectionReasons] = useState({})

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const response = await fetchAdminDeliveryPartners({ page, limit: 10, search, approvalStatus })
      setData(response.data || [])
      setPagination(response.pagination || null)
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to load delivery partners')
    } finally {
      setLoading(false)
    }
  }, [page, search, approvalStatus])

  useEffect(() => {
    load()
  }, [load])

  const act = async (fn, id, arg) => {
    if (fn === rejectDeliveryPartner && !arg?.trim()) {
      setError('Enter a review reason before rejecting an application.')
      return
    }
    try {
      if (arg !== undefined) {
        await fn(id, arg)
      } else {
        await fn(id)
      }
      await load()
    } catch (err) {
      setError(err?.response?.data?.message || 'Failed to update partner')
    }
  }

  return (
    <section className="customer-page">
      <div className="section-head"><h1>Delivery Partners</h1><p>Approve, reject, activate, and deactivate partners.</p></div>
      <div className="filter-grid">
        <Input label="Search" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="input-group">
          <label htmlFor="approval-filter" className="input-label">Approval Status</label>
          <select id="approval-filter" className="input" value={approvalStatus} onChange={(e) => setApprovalStatus(e.target.value)}>
            <option value="">All</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
          </select>
        </div>
        <div style={{ alignSelf: 'end' }}><Button onClick={() => { setPage(1); load() }}>Apply</Button></div>
      </div>

      {loading && <Loader text="Loading delivery partners..." />}
      {!loading && error && <ErrorState message={error} onRetry={load} />}
      {!loading && !error && data.length === 0 && <EmptyState title="No delivery partners" />}

      {!loading && !error && data.length > 0 && (
        <>
          <div className="list-stack">
            {data.map((item) => (
              <article key={item._id} className="list-card">
                <div>
                  <h3>{item.firstName} {item.lastName}</h3>
                  <p>{item.email}</p>
                  <p>{item.phone}</p>
                  <p>Approval: {item.isApproved}</p>
                  <p>Active: {item.isActive ? 'Yes' : 'No'}</p>
                  <p>Vehicle: {item.deliveryProfile?.vehicleType} · {item.deliveryProfile?.vehicleNumber}</p>
                  <p>Service PIN codes: {(item.deliveryProfile?.serviceablePincodes || []).join(', ') || 'Not set'}</p>
                  {item.deliveryProfile?.applicationRejectionReason && (
                    <p>Previous review feedback: {item.deliveryProfile.applicationRejectionReason}</p>
                  )}
                  {item.deliveryProfile?.applicationDocuments?.map((document) => (
                    <p key={document.type}>
                      <a href={document.url} target="_blank" rel="noreferrer">
                        View {document.type === 'IDENTITY' ? 'identity document' : 'vehicle registration'} (temporary link)
                      </a>
                    </p>
                  ))}
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {item.isApproved === 'PENDING' && (
                    <>
                      <Button
                        size="sm"
                        onClick={() => act(approveDeliveryPartner, item._id)}
                      >Approve</Button>
                      <Input
                        label="Review reason"
                        value={rejectionReasons[item._id] || ''}
                        onChange={(event) => setRejectionReasons((current) => ({ ...current, [item._id]: event.target.value }))}
                      />
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => act(rejectDeliveryPartner, item._id, rejectionReasons[item._id])}
                      >Reject</Button>
                    </>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => act(updateAdminUserStatus, item._id, !item.isActive)}>
                    {item.isActive ? 'Deactivate' : 'Activate'}
                  </Button>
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

export default DeliveryPartners
