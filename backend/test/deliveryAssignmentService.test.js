const test = require('node:test')
const assert = require('node:assert/strict')
const {
  PincodeDeliveryAssignment,
} = require('../src/services/deliveryAssignmentService')

const strategy = new PincodeDeliveryAssignment()

const approvedPartner = {
  role: 'DELIVERY_PARTNER',
  isActive: true,
  isApproved: 'APPROVED',
  deliveryProfile: {
    isAvailable: true,
    serviceablePincodes: ['520001', '520002'],
  },
}

test('eligible partner must be approved, active, online, and serve the delivery pincode', () => {
  assert.equal(strategy.isPartnerEligible(approvedPartner, '520001'), true)
  assert.equal(strategy.isPartnerEligible({ ...approvedPartner, isApproved: 'PENDING' }, '520001'), false)
  assert.equal(strategy.isPartnerEligible({ ...approvedPartner, isActive: false }, '520001'), false)
  assert.equal(
    strategy.isPartnerEligible({
      ...approvedPartner,
      deliveryProfile: { ...approvedPartner.deliveryProfile, isAvailable: false },
    }, '520001'),
    false,
  )
  assert.equal(strategy.isPartnerEligible(approvedPartner, '999999'), false)
})

test('assigned delivery progress does not require the partner to remain online', () => {
  const offlinePartner = {
    ...approvedPartner,
    deliveryProfile: { ...approvedPartner.deliveryProfile, isAvailable: false },
  }

  assert.equal(
    strategy.isPartnerEligible(offlinePartner, '520001', { requireAvailable: false }),
    true,
  )
})

test('available order filter includes unaccepted assigned and pending serviceable orders', () => {
  const partnerId = 'partner-id'
  assert.deepEqual(strategy.buildAvailableOrderFilter([' 520001 ', '', '520002'], partnerId), {
    status: 'READY_FOR_PICKUP',
    $or: [
      {
        deliveryPartner: { $ne: null },
        deliveryAssignmentStatus: 'ASSIGNED',
        'deliveryAddress.postalCode': {
          $in: ['520001', '520002', /^\s*520001\s*$/, /^\s*520002\s*$/],
        },
        rejectedDeliveryPartners: { $ne: partnerId },
      },
      {
        deliveryPartner: null,
        deliveryAssignmentStatus: 'PENDING',
        'deliveryAddress.postalCode': {
          $in: ['520001', '520002', /^\s*520001\s*$/, /^\s*520002\s*$/],
        },
        rejectedDeliveryPartners: { $ne: partnerId },
      },
    ],
  })
})

test('partner database filter matches approved active online partners by customer pincode', () => {
  assert.deepEqual(strategy.buildPartnerFilter(' 520001 '), {
    role: 'DELIVERY_PARTNER',
    isActive: true,
    isApproved: 'APPROVED',
    'deliveryProfile.serviceablePincodes': '520001',
    'deliveryProfile.isAvailable': true,
  })
})

test('workload assignment prefers the least-loaded eligible partner', () => {
  const partners = [{ _id: 'partner-c' }, { _id: 'partner-b' }, { _id: 'partner-a' }]
  const workload = new Map([
    ['partner-a', 2],
    ['partner-b', 1],
    ['partner-c', 0],
  ])

  assert.equal(strategy.selectPartnerByWorkload(partners, workload)._id, 'partner-c')
})

test('workload ties are resolved by stable partner id ordering', () => {
  const partners = [{ _id: 'partner-z' }, { _id: 'partner-a' }]
  const workload = new Map([
    ['partner-a', 1],
    ['partner-z', 1],
  ])

  assert.equal(strategy.selectPartnerByWorkload(partners, workload)._id, 'partner-a')
})

test('pincode filters match normalized values and values padded with whitespace', () => {
  assert.deepEqual(strategy.buildPendingAssignmentFilter(' 052001 '), {
    status: 'READY_FOR_PICKUP',
    deliveryPartner: null,
    deliveryAssignmentStatus: 'PENDING',
    'deliveryAddress.postalCode': { $in: ['052001', /^\s*052001\s*$/] },
  })
  const paddedPinPattern = strategy.buildPostalCodeFilter(['052001'])
    ['deliveryAddress.postalCode'].$in[1]
  assert.equal(paddedPinPattern.test(' 052001 '), true)
})