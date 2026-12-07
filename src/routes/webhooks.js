const express = require('express');
const { Booking } = require('../models');
const { stripe } = require('../services/stripe');
const { sendBookingEmails } = require('../services/email');

const router = express.Router();

router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) return res.status(503).send('Stripe webhook is not configured.');
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET);
  } catch (error) {
    console.error('Stripe webhook signature verification failed:', error.message);
    return res.status(400).send('Invalid webhook signature.');
  }

  try {
    if (event.type === 'payment_intent.succeeded') {
      const intent = event.data.object;
      const booking = await Booking.findOne({ paymentIntentId: intent.id, reference: intent.metadata.bookingReference });
      if (
        booking
        && intent.amount === Math.round(booking.amount * 100)
        && intent.currency === booking.currency
      ) {
        booking.paymentStatus = 'succeeded';
        booking.status = 'confirmed';
        await booking.save();
        if (!booking.notificationSentAt) {
          await sendBookingEmails(booking);
          booking.notificationSentAt = new Date();
          await booking.save();
        }
      }
    } else if (event.type === 'payment_intent.payment_failed') {
      const intent = event.data.object;
      await Booking.updateOne({ paymentIntentId: intent.id }, { $set: { paymentStatus: 'failed' } });
    }
    return res.json({ received: true });
  } catch (error) {
    console.error('Stripe webhook processing failed:', error.message);
    return res.status(500).send('Payment confirmation could not be completed.');
  }
});

module.exports = router;
