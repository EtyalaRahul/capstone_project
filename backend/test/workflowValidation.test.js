const test = require('node:test')
const assert = require('node:assert/strict')
const {
  changePasswordValidator,
  resetPasswordValidator,
  deliveryApplicationValidator,
} = require('../src/validators/authValidator')
const { deliveryPartnerRejectionValidator } = require('../src/validators/adminValidator')
const { updateRestaurantStatusValidator } = require('../src/validators/restaurantValidator')
const { validateUploadedImageSignatures } = require('../src/middleware/imageSignatureMiddleware')

test('password reset and change validators enforce token and password requirements', () => {
  assert.equal(resetPasswordValidator({ body: { token: 'a'.repeat(64), password: 'long-password' } }).isValid, true)
  assert.equal(resetPasswordValidator({ body: { token: 'bad', password: 'short' } }).isValid, false)
  assert.equal(changePasswordValidator({
    body: { currentPassword: 'current-password', newPassword: 'current-password' },
  }).isValid, false)
})

test('delivery applications require valid vehicle, service PINs, and both documents', () => {
  const files = {
    identityDocument: [{ buffer: Buffer.from('identity') }],
    vehicleDocument: [{ buffer: Buffer.from('registration') }],
  }
  const valid = deliveryApplicationValidator({
    body: {
      vehicleType: 'BIKE',
      vehicleNumber: 'KA01AB1234',
      serviceablePincodes: '560001, 560002',
    },
    files,
  })
  const invalid = deliveryApplicationValidator({
    body: { vehicleType: 'PLANE', vehicleNumber: '', serviceablePincodes: '123' },
    files: {},
  })
  assert.equal(valid.isValid, true)
  assert.equal(invalid.isValid, false)
})

test('delivery partner rejection requires a review reason', () => {
  assert.equal(deliveryPartnerRejectionValidator({ body: { reason: 'Unreadable document' } }).isValid, true)
  assert.equal(deliveryPartnerRejectionValidator({ body: { reason: ' ' } }).isValid, false)
})

test('restaurant review status accepts only approval or rejection decisions', () => {
  assert.equal(updateRestaurantStatusValidator({
    body: { approvalStatus: 'APPROVED' },
  }).isValid, true)
  assert.equal(updateRestaurantStatusValidator({
    body: { approvalStatus: 'REJECTED', rejectionReason: 'Missing documents' },
  }).isValid, true)
  assert.equal(updateRestaurantStatusValidator({
    body: { approvalStatus: 'PENDING' },
  }).isValid, false)
})

test('image signature validation supports multipart fields and rejects mismatched content', () => {
  const validPng = {
    mimetype: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  }
  let nextCalled = false
  validateUploadedImageSignatures({ files: { identityDocument: [validPng] } }, {}, (error) => {
    assert.equal(error, undefined)
    nextCalled = true
  })
  assert.equal(nextCalled, true)

  let uploadError
  validateUploadedImageSignatures({
    files: { identityDocument: [{ mimetype: 'image/png', buffer: Buffer.from('not png') }] },
  }, {}, (error) => {
    uploadError = error
  })
  assert.equal(uploadError.statusCode, 400)
})
