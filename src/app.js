require('dotenv').config();
const path = require('node:path');
const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const morgan = require('morgan');
const mongoose = require('mongoose');
const session = require('express-session');
const MongoStore = require('connect-mongo');
const { redirectLegacy } = require('./middleware/redirects');
const { generateToken } = require('./middleware/csrf');
const routes = require('./routes');

const app = express();
const isProduction = process.env.NODE_ENV === 'production';
const isPreviewMode = process.env.PREVIEW_MODE === 'true';
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', isProduction ? 1 : false);
app.disable('x-powered-by');

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://js.stripe.com', 'https://maps.googleapis.com', 'https://maps.gstatic.com'],
      frameSrc: ["'self'", 'https://js.stripe.com', 'https://hooks.stripe.com', 'https://www.google.com'],
      connectSrc: ["'self'", 'https://api.stripe.com', 'https://maps.googleapis.com', 'https://maps.gstatic.com', 'https://q.stripe.com'],
      imgSrc: ["'self'", 'data:', 'https://maps.gstatic.com'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:']
    }
  },
  crossOriginEmbedderPolicy: false
}));
app.use(compression());
app.use(morgan(isProduction ? 'combined' : 'dev'));
app.use('/webhooks', require('./routes/webhooks'));
app.use(express.urlencoded({ extended: false, limit: '25kb' }));
app.use(express.json({ limit: '25kb' }));
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: isProduction ? '7d' : 0,
  etag: true
}));
app.use(session({
  name: 'dtw.sid',
  secret: process.env.SESSION_SECRET || 'development-only-secret-change-this',
  resave: false,
  saveUninitialized: false,
  store: !isPreviewMode && process.env.MONGODB_URI ? MongoStore.create({ mongoUrl: process.env.MONGODB_URI, collectionName: 'sessions' }) : undefined,
  cookie: { httpOnly: true, sameSite: 'lax', secure: isProduction, maxAge: 8 * 60 * 60 * 1000 }
}));

app.use((req, res, next) => {
  res.locals.csrfToken = generateToken(req);
  res.locals.currentPath = req.path;
  res.locals.mapsKey = process.env.GOOGLE_MAPS_API_KEY || '';
  next();
});
app.use(redirectLegacy);
app.use(routes);

app.use((req, res) => res.status(404).render('pages/not-found', {
  page: { title: 'Page not found | DTW Airport Cabs', description: 'The requested page could not be found.' }
}));
app.use((error, req, res, next) => {
  console.error(error);
  if (res.headersSent) return next(error);
  const status = error.status || 500;
  if (req.path.startsWith('/api/')) return res.status(status).json({ error: status === 500 ? 'Something went wrong. Please try again or call us.' : error.message });
  res.status(status).render('pages/error', {
    page: { title: 'Something went wrong | DTW Airport Cabs', description: 'The request could not be completed.' },
    message: status === 500 ? 'We could not complete that request. Please try again or call our team.' : error.message
  });
});

async function start() {
  if (!isPreviewMode && !process.env.MONGODB_URI) throw new Error('MONGODB_URI is required. Copy .env.example to .env and configure MongoDB.');
  if (!isPreviewMode && (!process.env.SESSION_SECRET || process.env.SESSION_SECRET.length < 32)) {
    throw new Error('SESSION_SECRET must be set to a random value of at least 32 characters.');
  }
  if (!isPreviewMode && (!process.env.ADMIN_USERNAME || !process.env.ADMIN_PASSWORD || process.env.ADMIN_PASSWORD.length < 16)) {
    throw new Error('Set ADMIN_USERNAME and an ADMIN_PASSWORD of at least 16 characters.');
  }
  if (!isPreviewMode) await mongoose.connect(process.env.MONGODB_URI);
  const port = Number(process.env.PORT || 3000);
  app.listen(port, () => console.log(`DTW Airport Cabs ${isPreviewMode ? 'preview ' : ''}listening on port ${port}`));
}

if (require.main === module) {
  start().catch(error => {
    console.error('Application startup failed:', error.message);
    process.exitCode = 1;
  });
}

module.exports = { app, start };
