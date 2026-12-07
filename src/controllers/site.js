const { Booking, ContactMessage, FAQ, FleetVehicle, Rate, Testimonial } = require('../models');
const { pages, services, features, whyChoose, faqs, stats, vehicles, galleryImages } = require('../data/site');
const { sendContactEmail } = require('../services/email');

const paths = {
  '/': 'home',
  '/detroit-airport-car-service/': 'about',
  '/airport-car-service-detroit/': 'services',
  '/detroit-airport-taxi-rates/': 'rates',
  '/detroit-airport-luxury-cars/': 'fleet',
  '/detroit-airport-car-service-reviews/': 'reviews',
  '/detroit-airport-car-service-contact/': 'contact'
};

const reviewFallback = [];

function homeFleet(items) {
  const hiddenSlugs = new Set(['lincoln-continental', 'gmc-yukon-xl']);
  const aviator = items.find(item => item.slug === 'lincoln-aviator') || vehicles.find(item => item.slug === 'lincoln-aviator');
  const expedition = items.find(item => item.slug === 'ford-expedition-el-max') || vehicles.find(item => item.slug === 'ford-expedition-el-max');
  const featured = items.filter(item => !hiddenSlugs.has(item.slug) && item.slug !== 'lincoln-aviator' && item.slug !== 'ford-expedition-el-max');
  if (expedition) featured.push({
    ...expedition,
    name: 'Ford Expedition',
    image: '/images/ford-expedition-agate.webp',
    srcset: '/images/ford-expedition-agate-480.webp 480w, /images/ford-expedition-agate.webp 1200w',
    alt: 'Black Ford Expedition SUV'
  });
  if (aviator) featured.push(aviator);
  return featured;
}

async function pageData(kind) {
  if (process.env.PREVIEW_MODE === 'true') {
    return {
      page: pages[kind],
      pageKey: kind,
      fleet: vehicles,
      homeFleet: homeFleet(vehicles),
      reviews: reviewFallback,
      faqs,
      rates: [],
      services,
      features,
      whyChoose,
      stats,
      galleryImages,
      googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || '',
      stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || ''
    };
  }
  const [fleet, reviews, questions, rates] = await Promise.all([
    FleetVehicle.find({ active: true }).sort({ name: 1 }).lean(),
    Testimonial.find({ active: true }).sort({ createdAt: -1 }).lean(),
    FAQ.find({ active: true }).sort({ createdAt: 1 }).lean(),
    Rate.find({ active: true }).sort({ destination: 1 }).lean()
  ]);
  return {
    page: pages[kind],
    pageKey: kind,
    fleet: fleet.length ? fleet : vehicles,
    homeFleet: homeFleet(fleet.length ? fleet : vehicles),
    reviews: reviews.length ? reviews : reviewFallback,
    faqs: questions.length ? questions : faqs,
    rates,
    services,
    features,
    whyChoose,
    stats,
    galleryImages,
    googleMapsKey: process.env.GOOGLE_MAPS_API_KEY || '',
    stripePublishableKey: process.env.STRIPE_PUBLISHABLE_KEY || ''
  };
}

async function renderPage(req, res, next) {
  const requestedPath = req.path === '/' ? '/' : `${req.path.replace(/\/+$/, '')}/`;
  const kind = paths[requestedPath];
  if (!kind) return next();
  try {
    const data = await pageData(kind);
    res.render(`pages/${kind}`, { ...data, currentPath: requestedPath });
  } catch (error) {
    next(error);
  }
}

async function renderVehicle(req, res, next) {
  try {
    const vehicle = process.env.PREVIEW_MODE === 'true'
      ? vehicles.find(item => item.slug === req.params.slug)
      : await FleetVehicle.findOne({ slug: req.params.slug, active: true }).lean()
        || vehicles.find(item => item.slug === req.params.slug);
    if (!vehicle) return next();
    res.render('pages/vehicle', {
      page: { title: `${vehicle.name} | DTW Airport Cabs`, description: vehicle.description },
      vehicle,
      currentPath: '/detroit-airport-luxury-cars/'
    });
  } catch (error) {
    next(error);
  }
}

async function renderConfirmation(req, res, next) {
  try {
    if (process.env.PREVIEW_MODE === 'true') {
      return res.status(404).render('pages/not-found', { page: { title: 'Booking not found' } });
    }
    const booking = await Booking.findOne({ reference: req.params.reference }).lean();
    if (!booking) return res.status(404).render('pages/not-found', { page: { title: 'Booking not found' } });
    res.render('pages/confirmation', {
      page: { title: 'Booking confirmed | DTW Airport Cabs', description: 'Your ride has been confirmed.' },
      booking
    });
  } catch (error) {
    next(error);
  }
}

async function sitemap(req, res, next) {
  try {
    const origin = process.env.BASE_URL || `${req.protocol}://${req.get('host')}`;
    const urls = Object.keys(paths).map(path => `${origin}${path}`);
    const fleet = process.env.PREVIEW_MODE === 'true'
      ? vehicles
      : await FleetVehicle.find({ active: true }).select('slug').lean();
    fleet.forEach(vehicle => urls.push(`${origin}/detroit-airport-luxury-cars/${vehicle.slug}/`));
    const body = urls.map(url => `<url><loc>${escapeXml(url)}</loc></url>`).join('');
    res.type('application/xml').send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`);
  } catch (error) {
    next(error);
  }
}

async function submitContact(req, res, next) {
  try {
    const message = new ContactMessage({
      name: req.body.name,
      email: req.body.email,
      phone: req.body.phone || '',
      message: req.body.message
    });
    await message.save();
    let notificationWarning = '';
    try {
      await sendContactEmail(message);
    } catch (error) {
      console.error('Contact notification failed:', error.message);
      notificationWarning = 'Your message was saved, but email notification could not be sent. Please call us if your request is urgent.';
    }
    res.render('pages/contact-sent', {
      page: { title: 'Message received | DTW Airport Cabs', description: 'Your message has been received.' },
      notificationWarning
    });
  } catch (error) {
    next(error);
  }
}

function escapeXml(value) {
  return value.replace(/[<>&'"]/g, char => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;'
  })[char]);
}

module.exports = { renderPage, renderVehicle, renderConfirmation, sitemap, submitContact, paths };
