const User = require('../models/User')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const ensureDefaultAdmin = async () => {
  const email = process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.DEFAULT_ADMIN_PASSWORD
  const phone = process.env.DEFAULT_ADMIN_PHONE?.trim()

  if (!email || !password || !phone) {
    console.log('Default admin bootstrap skipped: credentials are not configured')
    return
  }

  const existingAdmin = await User.findOne({
    email,
  })

  if (!existingAdmin) {
    await User.create({
      firstName: 'Default',
      lastName: 'Admin',
      email,
      phone,
      password,
      role: ROLES.ADMIN,
      isActive: true,
      isApproved: APPROVAL_STATUS.APPROVED,
    })

    console.log(`Default admin created: ${email}`)
    return
  }

  console.log(`Default admin already exists: ${email}`)
}

module.exports = {
  ensureDefaultAdmin,
}