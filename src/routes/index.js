const express = require('express');
const { rateLimit } = require('express-rate-limit');
const { body, validationResult } = require('express-validator');
const site = require('../controllers/site');
const booking = require('../controllers/booking');
const admin = require('../controllers/admin');
const { requireAdmin } = require('../middleware/admin');
const { csrfSynchronisedProtection } = require('../middleware/csrf');
const mongoose = require('mongoose');

const router = express.Router();
const bookingLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 8, standardHeaders: 'draft-7', legacyHeaders: false });
const contactLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false });
const loginLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false });

function requireDatabase(req, res, next) {
  if (process.env.PREVIEW_MODE === 'true') {
    return res.status(503).send('This action is unavailable in read-only preview mode.');
  }
  return next();
}

router.get('/robots.txt', (req, res) => {
  const base = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${base}/sitemap.xml\n`);
});
router.get('/sitemap.xml', site.sitemap);
router.get('/health', (req, res) => res.json({
  status: 'ok',
  database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
}));
router.get('/booking/confirmation/:reference/', site.renderConfirmation);
router.get('/detroit-airport-luxury-cars/:slug/', site.renderVehicle);
router.post('/api/bookings/payment-intent', requireDatabase, bookingLimiter, csrfSynchronisedProtection, booking.bookingValidation, booking.createPaymentIntent);
router.post('/api/bookings/confirm', requireDatabase, bookingLimiter, csrfSynchronisedProtection, body('reference').matches(/^DTW-[A-F0-9]{8}$/), booking.confirmBooking);

router.post('/contact', requireDatabase, contactLimiter, csrfSynchronisedProtection, [
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('email').trim().isEmail().normalizeEmail(),
  body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
  body('message').trim().isLength({ min: 10, max: 3000 })
], async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).render('pages/contact', {
      page: require('../data/site').pages.contact,
      errors: errors.array(),
      form: req.body,
      currentPath: '/detroit-airport-car-service-contact/'
    });
  }
  return site.submitContact(req, res, next);
});

router.get('/admin/login', admin.login);
router.post('/admin/login', requireDatabase, loginLimiter, csrfSynchronisedProtection, admin.authenticate);
router.post('/admin/logout', requireDatabase, requireAdmin, csrfSynchronisedProtection, admin.logout);
router.get('/admin', requireDatabase, requireAdmin, admin.dashboard);
router.get('/admin/:type(fleet|rates|testimonials|faqs)', requireDatabase, requireAdmin, admin.listContent);
router.post('/admin/:type(fleet|rates|testimonials|faqs)', requireDatabase, requireAdmin, csrfSynchronisedProtection, admin.saveContent);
router.post('/admin/bookings/:id', requireDatabase, requireAdmin, csrfSynchronisedProtection, admin.updateBooking);
router.get(Object.keys(site.paths), site.renderPage);

module.exports = router;
