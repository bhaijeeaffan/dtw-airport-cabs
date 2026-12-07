const { body, validationResult } = require('express-validator');
const { Booking, Rate } = require('../models');
const { requireStripe } = require('../services/stripe');
const { sendBookingEmails } = require('../services/email');
const { calculateFareAmount, ensureCapacity, makeReference, parseLocalDate } = require('../services/booking');

const bookingValidation = [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').trim().isEmail().normalizeEmail(),
  body('phone').trim().isLength({ min: 7, max: 30 }),
  body('vehicleType').isIn(['Sedan', 'Luxury SUV', 'Minivan']),
  body('rideMode').optional().isIn(['Distance', 'Hourly', 'Flat Rate']),
  body('durationHours').optional({ checkFalsy: true }).isInt({ min: 1, max: 24 }).toInt(),
  body('pickup').trim().isLength({ min: 3, max: 250 }),
  body('dropoff').trim().isLength({ min: 3, max: 250 }),
  body('pickupDate').isISO8601({ strict: true }),
  body('pickupTime').matches(/^\d{2}:\d{2}$/),
  body('tripType').isIn(['One Way', 'Round Trip']),
  body('passengers').isInt({ min: 1, max: 20 }).toInt(),
  body('bags').isInt({ min: 0, max: 30 }).toInt(),
  body('returnPickup').optional({ checkFalsy: true }).trim().isLength({ max: 250 }),
  body('returnDropoff').optional({ checkFalsy: true }).trim().isLength({ max: 250 }),
  body('returnDate').optional({ checkFalsy: true }).isISO8601({ strict: true }),
  body('returnTime').optional({ checkFalsy: true }).matches(/^\d{2}:\d{2}$/)
];

async function createPaymentIntent(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ errors: errors.array() });
  try {
    const rideMode = req.body.rideMode || 'Distance';
    if (rideMode === 'Hourly' && !req.body.durationHours) {
      return res.status(422).json({ error: 'Choose the number of hours for hourly service.' });
    }
    const pickupDate = parseLocalDate(req.body.pickupDate, req.body.pickupTime);
    const tripType = req.body.tripType;
    let returnFields = {};
    if (tripType === 'Round Trip') {
      if (!req.body.returnPickup?.trim() || !req.body.returnDropoff?.trim() || !req.body.returnDate || !req.body.returnTime) {
        return res.status(422).json({ error: 'Complete all return-trip details.' });
      }
      returnFields = {
        returnPickup: req.body.returnPickup.trim(),
        returnDropoff: req.body.returnDropoff.trim(),
        returnDate: parseLocalDate(req.body.returnDate, req.body.returnTime),
        returnTime: req.body.returnTime
      };
    }
    if (tripType === 'Round Trip' && returnFields.returnDate < pickupDate) {
      return res.status(422).json({ error: 'Return trip must be after the outbound pickup.' });
    }
    await ensureCapacity(req.body.vehicleType, req.body.passengers, req.body.bags);

    // Use the configured route or hourly rate; otherwise request an operator quote.
    const fare = await Rate.findOne({
      destination: new RegExp(`^${escapeRegex(req.body.dropoff.trim())}$`, 'i'),
      active: true,
      $or: [{ vehicle: '' }, { vehicle: req.body.vehicleType }]
    }).sort({ vehicle: -1 }).lean();
    const amount = calculateFareAmount({
      rate: fare,
      rideMode,
      tripType,
      durationHours: req.body.durationHours
    });
    const hasConfirmedFare = amount > 0;
    let clientSecret;
    const booking = new Booking({
      ...returnFields,
      reference: makeReference(),
      name: req.body.name.trim(),
      email: req.body.email,
      phone: req.body.phone.trim(),
      vehicleType: req.body.vehicleType,
      rideMode,
      durationHours: rideMode === 'Hourly' ? req.body.durationHours : undefined,
      pickup: req.body.pickup.trim(),
      dropoff: req.body.dropoff.trim(),
      pickupDate,
      pickupTime: req.body.pickupTime,
      tripType,
      passengers: req.body.passengers,
      bags: req.body.bags,
      amount,
      currency: (process.env.STRIPE_CURRENCY || 'usd').toLowerCase(),
      paymentStatus: 'pending'
    });

    if (hasConfirmedFare && process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PUBLISHABLE_KEY) {
      const payment = requireStripe();
      const intent = await payment.paymentIntents.create({
        amount: Math.round(booking.amount * 100),
        currency: booking.currency,
        automatic_payment_methods: { enabled: true, allow_redirects: 'never' },
        metadata: { bookingReference: booking.reference }
      });
      booking.paymentIntentId = intent.id;
      clientSecret = intent.client_secret;
    }
    await booking.save();
    const paymentReady = Boolean(booking.paymentIntentId);
    let notificationWarning = '';
    if (!paymentReady) {
      try {
        await sendBookingEmails(booking, { quoteOnly: true });
      } catch (error) {
        console.error(`Quote request email failed for ${booking.reference}:`, error.message);
        notificationWarning = 'Your request was saved, but email notification could not be sent. Please call us with your reference.';
      }
      return res.json({
        quoteRequired: true,
        redirect: `/booking/confirmation/${booking.reference}/`,
        reference: booking.reference,
        notificationWarning
      });
    }
    return res.json({
      clientSecret,
      publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
      reference: booking.reference,
      amount: booking.amount,
      currency: booking.currency
    });
  } catch (error) {
    next(error);
  }

  function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

async function confirmBooking(req, res, next) {
  try {
    const payment = requireStripe();
    const { reference } = req.body;
    if (typeof reference !== 'string' || !/^DTW-[A-F0-9]{8}$/.test(reference)) {
      return res.status(400).json({ error: 'A valid booking reference is required.' });
    }
    const booking = await Booking.findOne({ reference });
    if (!booking) return res.status(404).json({ error: 'Booking was not found.' });
    if (booking.status === 'confirmed') {
      return res.json({ redirect: `/booking/confirmation/${booking.reference}/` });
    }
    const intent = await payment.paymentIntents.retrieve(booking.paymentIntentId);
    if (
      intent.status !== 'succeeded'
      || intent.metadata.bookingReference !== booking.reference
      || intent.amount !== Math.round(booking.amount * 100)
      || intent.currency !== booking.currency
    ) {
      return res.status(402).json({ error: 'Payment has not been completed.' });
    }
    booking.paymentStatus = 'succeeded';
    booking.status = 'confirmed';
    await booking.save();
    let notificationWarning = '';
    try {
      await sendBookingEmails(booking);
      booking.notificationSentAt = new Date();
      await booking.save();
    } catch (error) {
      console.error(`Booking email failed for ${booking.reference}:`, error.message);
      notificationWarning = 'Your ride is confirmed, but email notification could not be sent. Please save your booking reference.';
    }
    res.json({ redirect: `/booking/confirmation/${booking.reference}/`, notificationWarning });
  } catch (error) {
    next(error);
  }
}

module.exports = { bookingValidation, createPaymentIntent, confirmBooking };
