import StatusBadge from '../common/StatusBadge.jsx'
import { formatDateTime } from '../../utils/format.js'

function OrderTimeline({ history = [], currentStatus }) {
  return (
    <ol className="order-timeline">
      {history.map((entry, index) => {
        const current = entry.status === currentStatus
        return (
          <li key={`${entry.status}-${entry.changedAt}-${index}`} className={current ? 'order-timeline__item order-timeline__item--current' : 'order-timeline__item'}>
            <span className="order-timeline__marker" aria-hidden="true">{current ? '●' : '✓'}</span>
            <div>
              <StatusBadge status={entry.status} />
              <time>{formatDateTime(entry.changedAt)}</time>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export default OrderTimeline