const mongoose = require('mongoose');

const { Schema } = mongoose;

const fleetSchema = new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, index: true },
  category: { type: String, enum: ['Sedan', 'Luxury SUV', 'Minivan'], required: true },
  passengers: { type: Number, required: true, min: 1 },
  bags: { type: Number, required: true, min: 0 },
  image: { type: String, default: '/images/vehicle-placeholder.svg' },
  srcset: { type: String, default: '' },
  alt: { type: String, default: '' },
  features: { type: [String], default: [] },
  description: { type: String, default: '' },
  active: { type: Boolean, default: true },
  legacyPath: String,
  legacyId: String
}, { timestamps: true });

const rateSchema = new Schema({
  destination: { type: String, required: true, trim: true },
  zone: { type: String, default: '' },
  vehicle: { type: String, default: '' },
  amount: { type: Number, min: 0, default: null },
  hourlyAmount: { type: Number, min: 0, default: null },
  notes: { type: String, default: '' },
  active: { type: Boolean, default: true }
}, { timestamps: true });

const testimonialSchema = new Schema({
  author: { type: String, required: true, trim: true },
  quote: { type: String, required: true },
  rating: { type: Number, min: 1, max: 5, default: 5 },
  image: { type: String, default: '' },
  active: { type: Boolean, default: true },
  legacyId: String
}, { timestamps: true });

const faqSchema = new Schema({
  question: { type: String, required: true, trim: true },
  answer: { type: String, required: true },
  active: { type: Boolean, default: true },
  legacyId: String
}, { timestamps: true });

const bookingSchema = new Schema({
  reference: { type: String, required: true, unique: true, index: true },
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, required: true },
  vehicleType: { type: String, enum: ['Sedan', 'Luxury SUV', 'Minivan'], required: true },
  rideMode: { type: String, enum: ['Distance', 'Hourly', 'Flat Rate'], default: 'Distance' },
  durationHours: { type: Number, min: 1, max: 24 },
  pickup: { type: String, required: true },
  dropoff: { type: String, required: true },
  pickupDate: { type: Date, required: true },
  pickupTime: { type: String, required: true },
  tripType: { type: String, enum: ['One Way', 'Round Trip'], required: true },
  returnPickup: String,
  returnDropoff: String,
  returnDate: Date,
  returnTime: String,
  passengers: { type: Number, required: true, min: 1 },
  bags: { type: Number, required: true, min: 0 },
  amount: { type: Number, required: true, min: 0 },
  currency: { type: String, required: true },
  paymentIntentId: { type: String, unique: true, sparse: true },
  paymentStatus: { type: String, enum: ['pending', 'succeeded', 'failed', 'refunded'], default: 'pending' },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  notificationSentAt: Date
}, { timestamps: true });

const contactSchema = new Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, lowercase: true },
  phone: { type: String, default: '' },
  message: { type: String, required: true },
  status: { type: String, enum: ['new', 'read', 'closed'], default: 'new' }
}, { timestamps: true });

const pageSchema = new Schema({
  title: { type: String, required: true },
  slug: { type: String, required: true, index: true },
  body: { type: String, default: '' },
  legacyId: { type: String, index: true },
  legacyPath: String,
  type: { type: String, default: 'page' }
}, { timestamps: true });

module.exports = {
  FleetVehicle: mongoose.model('FleetVehicle', fleetSchema),
  Rate: mongoose.model('Rate', rateSchema),
  Testimonial: mongoose.model('Testimonial', testimonialSchema),
  FAQ: mongoose.model('FAQ', faqSchema),
  Booking: mongoose.model('Booking', bookingSchema),
  ContactMessage: mongoose.model('ContactMessage', contactSchema),
  ImportedPage: mongoose.model('ImportedPage', pageSchema)
};
