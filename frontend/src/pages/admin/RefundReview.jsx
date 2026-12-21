import { useCallback, useEffect, useState } from 'react'
import {
  decideAdminRefundClaim,
  fetchAdminRefundClaims,
  fetchAdminRefundDashboard,
} from '../../api/adminApi.js'
import Button from '../../components/common/Button.jsx'
import EmptyState from '../../components/common/EmptyState.jsx'
import ErrorState from '../../components/common/ErrorState.jsx'
import Loader from '../../components/common/Loader.jsx'

function RefundReview() {
  const [dashboard, setDashboard] = useState(null)
  const [claims, setClaims] = useState([])
  const [status, setStatus] = useState('READY_FOR_HUMAN_REVIEW')
  const [decisions, setDecisions] = useState({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [dashboardResponse, claimsResponse] = await Promise.all([
        fetchAdminRefundDashboard(),
        fetchAdminRefundClaims({ page: 1, limit: 50, status }),
      ])
      setDashboard(dashboardResponse.data)
      setClaims(claimsResponse.data || [])
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to load admin refund queue')
    } finally {
      setLoading(false)
    }
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  const submitDecision = async (claimId, action = decisions[claimId]?.action) => {
    const decision = decisions[claimId] || {}
    const remarks = decision.remarks?.trim()
    const finalDecision = ['APPROVED', 'REJECTED'].includes(action)
    if (!action || (!remarks && !finalDecision)) {
      setError('Enter review remarks before saving this review action.')
      return
    }
    setBusy(claimId)
    setError('')
    try {
      const decisionRemarks = remarks
        || (action === 'APPROVED' ? 'Refund approved by admin.' : 'Refund rejected by admin.')
      await decideAdminRefundClaim(claimId, action, decisionRemarks)
      await load()
    } catch (requestError) {
      setError(requestError?.response?.data?.message || 'Failed to save review decision')
    } finally {
      setBusy('')
    }
  }

  return (
    <section className="customer-page container">
      <div className="section-head">
        <span className="section-eyebrow">Administration</span>
        <h1>Refund review</h1>
        <p>AI assessments are review signals only. Refund approval or rejection is decided by an admin.</p>
        <p>Decisions are recorded here; an approved claim does not trigger an automatic payment-provider refund.</p>
      </div>
      {error && <ErrorState message={error} onRetry={load} />}
      {dashboard && (
        <div className="card-grid">
          {Object.entries(dashboard.statusCounts || {}).map(([key, count]) => (
            <article className="list-card" key={key}><h3>{key.replaceAll('_', ' ')}</h3><p>{count}</p></article>
          ))}
          {Object.entries(dashboard.assessmentCounts || {}).map(([key, count]) => (
            <article className="list-card" key={key}><h3>AI: {key.replaceAll('_', ' ')}</h3><p>{count}</p></article>
          ))}
        </div>
      )}
      <div className="input-group">
        <label className="input-label" htmlFor="claim-status">Review queue</label>
        <select id="claim-status" className="input" value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="">All statuses</option>
          <option value="READY_FOR_HUMAN_REVIEW">Ready for human review</option>
          <option value="FLAGGED">Flagged</option>
          <option value="NEEDS_MORE_EVIDENCE">Needs more evidence</option>
          <option value="PENDING_AI">Pending AI</option>
        </select>
      </div>
      {loading && <Loader text="Loading claims..." />}
      {!loading && claims.length === 0 && <EmptyState title="Queue is clear" description="No claims match this review filter." />}
      {!loading && claims.length > 0 && (
        <div className="list-stack">
          {claims.map((claim) => (
            <article className="list-card" key={claim._id}>
              <div>
                <h2>{claim.customer?.firstName} {claim.customer?.lastName} · {claim.status.replaceAll('_', ' ')}</h2>
                <p>{claim.restaurant?.name} · {claim.foodItem?.name} · {claim.reason.replaceAll('_', ' ')}</p>
                <p>{claim.complaint}</p>
                <p>AI: {claim.aiAssessment?.category || 'Not assessed'} — {claim.aiAssessment?.reasoning || 'No assessment available'}</p>
                <p>
                  AI-generated image score:{' '}
                  {claim.aiAssessment?.aiGeneratedScore ?? 'Not available'}
                  {claim.aiAssessment?.aiGeneratedScore != null ? '/100' : ''}
                  {' — '}
                  {claim.aiAssessment?.aiGeneratedVerdict?.replaceAll('_', ' ') || 'INCONCLUSIVE'}
                  . This Qwen score is an estimate, not proof.
                </p>
                {claim.aiAssessment?.relevance && <p>Complaint relevance: {claim.aiAssessment.relevance}</p>}
                {claim.aiAssessment?.observations?.length > 0 && (
                  <ul>
                    {claim.aiAssessment.observations.map((observation, index) => (
                      <li key={`${claim._id}-observation-${index}`}>{observation}</li>
                    ))}
                  </ul>
                )}
                {claim.aiAssessment?.confidence !== undefined && <p>AI confidence: {Math.round(claim.aiAssessment.confidence * 100)}%</p>}
                <div className="list-stack">
                  {claim.evidence?.map((evidence) => (
                    <a key={evidence.publicId || evidence.url} href={evidence.url} target="_blank" rel="noreferrer">
                      <img src={evidence.url} alt="Customer-provided refund evidence" width="180" />
                    </a>
                  ))}
                </div>
              </div>
              {!['APPROVED', 'REJECTED'].includes(claim.status) && (
                <div className="filter-grid">
                  <div className="input-group">
                    <label className="input-label" htmlFor={`decision-${claim._id}`}>Other review action</label>
                    <select id={`decision-${claim._id}`} className="input" value={decisions[claim._id]?.action || ''} onChange={(event) => setDecisions((current) => ({ ...current, [claim._id]: { ...current[claim._id], action: event.target.value } }))}>
                      <option value="">Choose action</option>
                      <option value="REQUEST_EVIDENCE">Request more evidence</option>
                      <option value="FLAGGED">Flag for investigation</option>
                    </select>
                  </div>
                  <div className="input-group">
                    <label className="input-label" htmlFor={`remarks-${claim._id}`}>Review remarks (optional for approve/reject)</label>
                    <textarea id={`remarks-${claim._id}`} className="input" placeholder="Required for other review actions" value={decisions[claim._id]?.remarks || ''} onChange={(event) => setDecisions((current) => ({ ...current, [claim._id]: { ...current[claim._id], remarks: event.target.value } }))} />
                  </div>
                  <div className="filter-grid">
                    <Button size="sm" onClick={() => submitDecision(claim._id, 'APPROVED')} loading={busy === claim._id}>
                      Approve refund
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => submitDecision(claim._id, 'REJECTED')} loading={busy === claim._id}>
                      Reject refund
                    </Button>
                    {decisions[claim._id]?.action && (
                      <Button size="sm" variant="secondary" onClick={() => submitDecision(claim._id)} loading={busy === claim._id}>
                        Save review action
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}

export default RefundReview
