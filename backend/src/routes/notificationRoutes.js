const express = require('express')
const notificationController = require('../controllers/notificationController')
const { protect } = require('../middleware/authMiddleware')
const validate = require('../middleware/validationMiddleware')
const { notificationIdValidator } = require('../validators/notificationValidator')

const router = express.Router()

router.use(protect)
router.get('/', notificationController.getNotifications)
router.patch('/:notificationId/read', validate(notificationIdValidator), notificationController.markNotificationRead)

module.exports = router
