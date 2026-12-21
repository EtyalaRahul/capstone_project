const mongoose = require('mongoose')

const createFoodValidator = (req) => {
  const errors = []
  const { name, price, category } = req.body

  if (!name) errors.push('name is required')
  if (price === undefined || price === null) errors.push('price is required')
  if (!category) errors.push('category is required')

  const numericPrice = Number(price)
  if (Number.isNaN(numericPrice) || numericPrice < 0) {
    errors.push('price must be a non-negative number')
  }

  return { isValid: errors.length === 0, errors }
}

const foodIdValidator = (req) => {
  const errors = []
  if (!mongoose.Types.ObjectId.isValid(req.params.foodId)) {
    errors.push('invalid foodId')
  }
  return { isValid: errors.length === 0, errors }
}

module.exports = {
  createFoodValidator,
  foodIdValidator,
}
