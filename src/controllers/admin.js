const crypto = require('node:crypto');
const { Booking, FAQ, FleetVehicle, Rate, Testimonial } = require('../models');

const contentTypes = {
  fleet: { model: FleetVehicle, title: 'Fleet', fields: ['name', 'slug', 'category', 'passengers', 'bags', 'image', 'alt', 'features', 'description', 'active'] },
  rates: { model: Rate, title: 'Rates', fields: ['destination', 'zone', 'vehicle', 'amount', 'hourlyAmount', 'notes', 'active'] },
  testimonials: { model: Testimonial, title: 'Testimonials', fields: ['author', 'quote', 'rating', 'image', 'active'] },
  faqs: { model: FAQ, title: 'FAQs', fields: ['question', 'answer', 'active'] }
};

function safeEqual(a, b) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function login(req, res) {
  res.render('admin/login', { page: { title: 'Admin sign in' }, error: '' });
}

function authenticate(req, res) {
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  if (!username || !password) {
    return res.status(503).render('admin/login', {
      page: { title: 'Admin sign in' },
      error: 'Admin login is not configured. Set ADMIN_USERNAME and ADMIN_PASSWORD.'
    });
  }
  if (safeEqual(req.body.username || '', username) && safeEqual(req.body.password || '', password)) {
    req.session.regenerate(error => {
      if (error) return res.status(500).render('admin/login', { page: { title: 'Admin sign in' }, error: 'Could not create an admin session.' });
      req.session.isAdmin = true;
      res.redirect('/admin');
    });
    return;
  }
  res.status(401).render('admin/login', { page: { title: 'Admin sign in' }, error: 'Username or password is incorrect.' });
}

async function dashboard(req, res, next) {
  try {
    const [bookings, contacts] = await Promise.all([
      Booking.find().sort({ createdAt: -1 }).limit(100).lean(),
      require('../models').ContactMessage.find().sort({ createdAt: -1 }).limit(30).lean()
    ]);
    res.render('admin/dashboard', { page: { title: 'Admin dashboard' }, bookings, contacts, contentTypes });
  } catch (error) {
    next(error);
  }
}

async function listContent(req, res, next) {
  const config = contentTypes[req.params.type];
  if (!config) return res.sendStatus(404);
  try {
    const items = await config.model.find().sort({ createdAt: -1 }).lean();
    res.render('admin/content', {
      page: { title: `Manage ${config.title}` },
      type: req.params.type,
      config,
      items
    });
  } catch (error) {
    next(error);
  }
}

async function saveContent(req, res, next) {
  const config = contentTypes[req.params.type];
  if (!config) return res.sendStatus(404);
  try {
    const data = {};
    for (const field of config.fields) {
      if (field === 'active') data[field] = req.body[field] === 'on';
      else if (field === 'features') data[field] = String(req.body[field] || '').split('\n').map(value => value.trim()).filter(Boolean);
      else if (['passengers', 'bags', 'amount', 'hourlyAmount', 'rating'].includes(field)) {
        const value = req.body[field];
        data[field] = value === '' || value === undefined ? null : Number(value);
        if (data[field] !== null && !Number.isFinite(data[field])) throw new Error(`${field} must be a number.`);
      } else if (req.body[field] !== undefined) data[field] = String(req.body[field]).trim();
    }
    if (req.body.id) {
      await config.model.findByIdAndUpdate(req.body.id, data, { runValidators: true });
    } else {
      await config.model.create(data);
    }
    res.redirect(`/admin/${req.params.type}`);
  } catch (error) {
    next(error);
  }
}

async function updateBooking(req, res, next) {
  try {
    const allowed = ['pending', 'confirmed', 'cancelled', 'completed'];
    if (!allowed.includes(req.body.status)) return res.status(422).send('Invalid booking status.');
    await Booking.findByIdAndUpdate(req.params.id, { status: req.body.status }, { runValidators: true });
    res.redirect('/admin');
  } catch (error) {
    next(error);
  }
}

function logout(req, res, next) {
  req.session.destroy(error => {
    if (error) return next(error);
    res.clearCookie('dtw.sid');
    res.redirect('/admin/login');
  });
}

module.exports = { login, authenticate, dashboard, listContent, saveContent, updateBooking, logout };
