const test = require('node:test')
const assert = require('node:assert/strict')

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost/test'
process.env.PORT = process.env.PORT || '3000'
process.env.JWT_SECRET_KEY = process.env.JWT_SECRET_KEY || 'test-secret'
process.env.CLOUDINARY_CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'test-cloud'
process.env.CLOUDINARY_API_KEY = process.env.CLOUDINARY_API_KEY || 'test-key'
process.env.CLOUDINARY_API_SECRET = process.env.CLOUDINARY_API_SECRET || 'test-secret'

const { getRefundEvidenceUrl } = require('../src/services/cloudinaryService')
const { prepareClaimForResponse } = require('../src/services/refundService')

test('authenticated refund evidence uses an expiring Cloudinary private download URL', () => {
  const now = Math.floor(Date.now() / 1000)
  const url = new URL(getRefundEvidenceUrl({
    accessType: 'authenticated',
    publicId: 'refund-evidence/claim-photo',
    format: 'jpg',
  }))

  assert.match(url.pathname, /\/image\/download$/)
  assert.equal(url.searchParams.get('public_id'), 'refund-evidence/claim-photo')
  assert.equal(url.searchParams.get('type'), 'authenticated')
  assert.ok(Number(url.searchParams.get('expires_at')) >= now + 299)
  assert.ok(Number(url.searchParams.get('expires_at')) <= now + 301)
  assert.ok(url.searchParams.get('signature'))
})

test('legacy refund evidence retains its existing URL', () => {
  const evidence = { url: 'https://example.test/legacy-image.jpg' }
  assert.equal(getRefundEvidenceUrl(evidence), evidence.url)
})

test('response URL decoration does not persist signed URLs on the claim', () => {
  const claim = {
    evidence: [{
      publicId: 'refund-evidence/claim-photo',
      format: 'jpg',
      accessType: 'authenticated',
    }],
    toObject() {
      return { evidence: this.evidence.map((item) => ({ ...item })) }
    },
  }

  const responseClaim = prepareClaimForResponse(claim)

  assert.match(responseClaim.evidence[0].url, /\/image\/download\?/)
  assert.equal(claim.evidence[0].url, undefined)
})
