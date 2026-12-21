const cloudinary = require('../config/cloudinary')

const uploadBufferToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) return reject(error)
        return resolve(result)
      },
    )

    stream.end(buffer)
  })
}

const uploadAuthenticatedImageToCloudinary = (buffer, folder) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        type: 'authenticated',
      },
      (error, result) => {
        if (error) return reject(error)
        return resolve(result)
      },
    )

    stream.end(buffer)
  })
}

const getAuthenticatedImageUrl = (evidence) => {
  if (evidence.accessType !== 'authenticated' || !evidence.publicId || !evidence.format) {
    return evidence.url
  }

  return cloudinary.utils.private_download_url(evidence.publicId, evidence.format, {
    resource_type: 'image',
    type: 'authenticated',
    expires_at: Math.floor(Date.now() / 1000) + 300,
  })
}

const uploadRefundEvidenceToCloudinary = (buffer) => (
  uploadAuthenticatedImageToCloudinary(buffer, 'refund-evidence')
)

const getRefundEvidenceUrl = getAuthenticatedImageUrl

module.exports = {
  uploadBufferToCloudinary,
  uploadAuthenticatedImageToCloudinary,
  getAuthenticatedImageUrl,
  uploadRefundEvidenceToCloudinary,
  getRefundEvidenceUrl,
}
