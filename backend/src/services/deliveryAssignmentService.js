const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const normalizePincode = (value) => String(value || '').trim()
const escapeRegExp = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const ACTIVE_DELIVERY_STATUSES = ['READY_FOR_PICKUP', 'PICKED_UP', 'OUT_FOR_DELIVERY']

class PincodeDeliveryAssignment {
  buildPartnerFilter(customerPincode, { requireAvailable = true } = {}) {
    const customerCode = normalizePincode(customerPincode)
    if (!customerCode) return null

    const filter = {
      role: ROLES.DELIVERY_PARTNER,
      isActive: true,
      isApproved: APPROVAL_STATUS.APPROVED,
      'deliveryProfile.serviceablePincodes': customerCode,
    }

    if (requireAvailable) {
      filter['deliveryProfile.isAvailable'] = true
    }

    return filter
  }

  buildPostalCodeFilter(postalCodes) {
    const pincodes = (postalCodes || []).map(normalizePincode).filter(Boolean)

    return {
      'deliveryAddress.postalCode': {
        $in: [
          ...pincodes,
          ...pincodes.map((pincode) => new RegExp(`^\\s*${escapeRegExp(pincode)}\\s*$`)),
        ],
      },
    }
  }

  buildAvailableOrderFilter(serviceablePincodes, deliveryPartnerId) {
    const pincodes = (serviceablePincodes || []).map(normalizePincode).filter(Boolean)
    const postalCodeFilter = this.buildPostalCodeFilter(pincodes)

    return {
      status: 'READY_FOR_PICKUP',
      $or: [
        {
          ...postalCodeFilter,
          deliveryPartner: { $ne: null },
          deliveryAssignmentStatus: 'ASSIGNED',
          rejectedDeliveryPartners: { $ne: deliveryPartnerId },
        },
        {
          ...postalCodeFilter,
          deliveryPartner: null,
          deliveryAssignmentStatus: 'PENDING',
          rejectedDeliveryPartners: { $ne: deliveryPartnerId },
        },
      ],
    }
  }

  selectPartnerByWorkload(partners, workloadByPartner = new Map()) {
    return [...partners].sort((first, second) => {
      const firstWorkload = workloadByPartner.get(first._id.toString()) || 0
      const secondWorkload = workloadByPartner.get(second._id.toString()) || 0
      if (firstWorkload !== secondWorkload) return firstWorkload - secondWorkload
      return first._id.toString().localeCompare(second._id.toString())
    })[0] || null
  }

  buildPendingAssignmentFilter(postalCode) {
    return {
      status: 'READY_FOR_PICKUP',
      deliveryPartner: null,
      deliveryAssignmentStatus: 'PENDING',
      ...this.buildPostalCodeFilter([postalCode]),
    }
  }

  isActiveDeliveryStatus(status) {
    return ACTIVE_DELIVERY_STATUSES.includes(status)
  }

  isPartnerEligible(partner, customerPincode, { requireAvailable = true } = {}) {
    const customerCode = normalizePincode(customerPincode)
    const serviceablePincodes = partner?.deliveryProfile?.serviceablePincodes || []

    return Boolean(
      customerCode
      && partner?.role === ROLES.DELIVERY_PARTNER
      && partner?.isActive
      && partner?.isApproved === APPROVAL_STATUS.APPROVED
      && (!requireAvailable || partner?.deliveryProfile?.isAvailable)
      && serviceablePincodes.map(normalizePincode).includes(customerCode)
    )
  }
}

const pincodeDeliveryAssignment = new PincodeDeliveryAssignment()

module.exports = {
  PincodeDeliveryAssignment,
  pincodeDeliveryAssignment,
}
