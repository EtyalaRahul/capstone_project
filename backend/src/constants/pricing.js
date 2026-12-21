const PRICING = {
  DELIVERY_FEE: Number(process.env.DELIVERY_FEE || 40),
  FREE_DELIVERY_THRESHOLD: Number(process.env.FREE_DELIVERY_THRESHOLD || 500),
  TAX_RATE: Number(process.env.TAX_RATE || 0.05),
  DISCOUNT_THRESHOLD: Number(process.env.DISCOUNT_THRESHOLD || 1000),
  DISCOUNT_AMOUNT: Number(process.env.DISCOUNT_AMOUNT || 100),
}

module.exports = PRICING
