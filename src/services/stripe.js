const Stripe = require('stripe');

const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

function requireStripe() {
  if (!stripe || !process.env.STRIPE_PUBLISHABLE_KEY) {
    const error = new Error('Online payment is not configured. Please call to arrange your booking.');
    error.status = 503;
    throw error;
  }
  return stripe;
}

module.exports = { stripe, requireStripe };
