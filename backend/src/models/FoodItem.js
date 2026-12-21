const mongoose = require('mongoose')

const foodItemSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    image: { type: String, trim: true },
    price: { type: Number, required: true, min: 0 },
    category: { type: String, required: true, trim: true, index: true },
    isVegetarian: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true, index: true },
    preparationTime: { type: Number, default: 20, min: 1 },
  },
  { timestamps: true },
)

foodItemSchema.index({ restaurant: 1, name: 1 }, { unique: true })

const FoodItem = mongoose.model('FoodItem', foodItemSchema)

module.exports = FoodItem
