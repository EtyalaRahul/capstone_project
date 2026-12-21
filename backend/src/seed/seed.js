require('../config/env')
const connectDB = require('../config/db')
const User = require('../models/User')
const Restaurant = require('../models/Restaurant')
const FoodItem = require('../models/FoodItem')
const Order = require('../models/Order')
const ROLES = require('../constants/roles')
const APPROVAL_STATUS = require('../constants/approvalStatus')

const seed = async () => {
  await connectDB()

  await Promise.all([
    Order.deleteMany({}),
    User.deleteMany({}),
    Restaurant.deleteMany({}),
    FoodItem.deleteMany({}),
  ])

  const admin = await User.create({
    firstName: 'Admin',
    lastName: 'User',
    email: 'admin@example.com',
    phone: '9000000001',
    password: 'Password123',
    role: ROLES.ADMIN,
    isApproved: APPROVAL_STATUS.APPROVED,
  })

  const customer = await User.create({
    firstName: 'Customer',
    lastName: 'User',
    email: 'customer@example.com',
    phone: '9000000002',
    password: 'Password123',
    role: ROLES.CUSTOMER,
    addresses: [
      {
        label: 'Home',
        street: '101 Residency Road',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560001',
        landmark: 'Near Central Mall',
        isDefault: true,
      },
    ],
    isApproved: APPROVAL_STATUS.APPROVED,
  })

  const owners = await Promise.all([
    User.create({
      firstName: 'Spice',
      lastName: 'Owner',
      email: 'owner@example.com',
      phone: '9000000003',
      password: 'Password123',
      role: ROLES.RESTAURANT_OWNER,
      isApproved: APPROVAL_STATUS.APPROVED,
    }),
    User.create({
      firstName: 'Pasta',
      lastName: 'Owner',
      email: 'pasta.owner@example.com',
      phone: '9000000005',
      password: 'Password123',
      role: ROLES.RESTAURANT_OWNER,
      isApproved: APPROVAL_STATUS.APPROVED,
    }),
    User.create({
      firstName: 'Pending',
      lastName: 'Owner',
      email: 'pending.owner@example.com',
      phone: '9000000006',
      password: 'Password123',
      role: ROLES.RESTAURANT_OWNER,
      isApproved: APPROVAL_STATUS.APPROVED,
    }),
  ])

  const deliveryPartner = await User.create({
    firstName: 'Delivery',
    lastName: 'Partner',
    email: 'delivery@example.com',
    phone: '9000000004',
    password: 'Password123',
    role: ROLES.DELIVERY_PARTNER,
    deliveryProfile: {
      vehicleType: 'BIKE',
      vehicleNumber: 'KA01AB1234',
      serviceablePincodes: ['560001', '560002', '560003'],
      isAvailable: true,
    },
    isApproved: APPROVAL_STATUS.APPROVED,
  })

  const restaurants = await Restaurant.insertMany([
    {
      owner: owners[0]._id,
      name: 'Spice Garden',
      description: 'Indian cuisine and tandoor specialties',
      cuisineTypes: ['Indian', 'North Indian'],
      address: {
        street: '12 Main Street',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560001',
      },
      location: { type: 'Point', coordinates: [77.5946, 12.9716] },
      phone: '9000000011',
      openingTime: '09:00',
      closingTime: '23:00',
      rating: 4.3,
      deliveryTime: 35,
      minimumOrder: 150,
      isOpen: true,
      approvalStatus: APPROVAL_STATUS.APPROVED,
      isActive: true,
    },
    {
      owner: owners[1]._id,
      name: 'Pasta Place',
      description: 'Italian comfort meals and pasta bowls',
      cuisineTypes: ['Italian'],
      address: {
        street: '45 Lake Road',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560002',
      },
      location: { type: 'Point', coordinates: [77.602, 12.98] },
      phone: '9000000012',
      openingTime: '10:00',
      closingTime: '22:30',
      rating: 4.1,
      deliveryTime: 30,
      minimumOrder: 200,
      isOpen: true,
      approvalStatus: APPROVAL_STATUS.APPROVED,
      isActive: true,
    },
    {
      owner: owners[2]._id,
      name: 'Pending Kitchen',
      description: 'Restaurant waiting for admin review',
      cuisineTypes: ['Fusion'],
      address: {
        street: '78 Market Lane',
        city: 'Bangalore',
        state: 'Karnataka',
        postalCode: '560003',
      },
      location: { type: 'Point', coordinates: [77.61, 12.99] },
      phone: '9000000013',
      openingTime: '11:00',
      closingTime: '23:00',
      rating: 0,
      deliveryTime: 40,
      minimumOrder: 100,
      isOpen: true,
      approvalStatus: APPROVAL_STATUS.PENDING,
      isActive: true,
    },
  ])

  await FoodItem.insertMany([
    {
      restaurant: restaurants[0]._id,
      name: 'Paneer Tikka',
      description: 'Grilled cottage cheese with spices',
      price: 250,
      category: 'Starters',
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 20,
    },
    {
      restaurant: restaurants[0]._id,
      name: 'Butter Chicken',
      description: 'Classic rich tomato gravy chicken',
      price: 320,
      category: 'Main Course',
      isVegetarian: false,
      isAvailable: true,
      preparationTime: 25,
    },
    {
      restaurant: restaurants[1]._id,
      name: 'Arrabbiata Pasta',
      description: 'Spicy red sauce pasta',
      price: 280,
      category: 'Pasta',
      isVegetarian: true,
      isAvailable: true,
      preparationTime: 18,
    },
    {
      restaurant: restaurants[1]._id,
      name: 'Chicken Lasagna',
      description: 'Layered baked lasagna with chicken',
      price: 350,
      category: 'Baked',
      isVegetarian: false,
      isAvailable: true,
      preparationTime: 30,
    },
  ])

  console.log('Seed completed successfully')
  console.log('Admin: admin@example.com / Password123')
  console.log('Customer: customer@example.com / Password123')
  console.log('Owner: owner@example.com / Password123')
  console.log('Delivery: delivery@example.com / Password123')

  process.exit(0)
}

seed().catch((error) => {
  console.error('Seed failed')
  process.exit(1)
})
