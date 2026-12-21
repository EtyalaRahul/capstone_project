const labels = {
  READY_FOR_PICKUP: 'Ready for pickup',
  OUT_FOR_DELIVERY: 'Out for delivery',
  RESTAURANT_OWNER: 'Restaurant owner',
  DELIVERY_PARTNER: 'Delivery partner',
}

const successStatuses = ['APPROVED', 'DELIVERED', 'PAID', 'ACTIVE', 'ONLINE', 'AVAILABLE', 'OPEN']
const warningStatuses = ['PENDING', 'PLACED', 'ACCEPTED', 'PREPARING', 'READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY']
const dangerStatuses = ['REJECTED', 'CANCELLED', 'INACTIVE', 'OFFLINE', 'UNAVAILABLE', 'CLOSED']

function StatusBadge({ status, className = '' }) {
  const normalized = String(status || 'UNKNOWN').toUpperCase()
  const tone = successStatuses.includes(normalized)
    ? 'success'
    : warningStatuses.includes(normalized)
      ? 'warning'
      : dangerStatuses.includes(normalized)
        ? 'danger'
        : 'neutral'
  const label = labels[normalized] || normalized.toLowerCase().replaceAll('_', ' ').replace(/^./, (letter) => letter.toUpperCase())

  return <span className={`status-badge status-badge--${tone} ${className}`.trim()}>{label}</span>
}

export default StatusBadge