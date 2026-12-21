const multer = require('multer')

const storage = multer.memoryStorage()

const allowedMimeTypes = ['image/jpeg', 'image/png', 'image/webp']

const fileFilter = (req, file, cb) => {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    const error = new Error('Only JPEG, PNG, and WEBP images are allowed')
    error.statusCode = 400
    return cb(error)
  }

  return cb(null, true)
}

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
})

module.exports = upload
