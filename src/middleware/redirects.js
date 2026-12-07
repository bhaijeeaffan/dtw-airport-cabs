const { FleetVehicle, ImportedPage } = require('../models');

const fixedRedirects = new Map([
  ['/service-rates', '/detroit-airport-taxi-rates/'],
  ['/our-services', '/airport-car-service-detroit/']
]);

const productRedirects = new Map([
  ['gmc-yukon-xl', 'gmc-yukon-xl'],
  ['ford-expedition-el-max', 'ford-expedition-el-max'],
  ['lincoln-continental', 'lincoln-continental'],
  ['cadillac-xts', 'cadillac-xts'],
  ['cadillac-ct6', 'cadillac-ct6'],
  ['chevrolet-suburban-suv', 'chevrolet-suburban-suv'],
  ['chrysler-300', 'chrysler-300'],
  ['lincoln-navigator-suv', 'lincoln-navigator-suv'],
  ['black-lincoln-mkt', 'black-lincoln-mkt'],
  ['lincoln-mks-sedan', 'lincoln-mks-sedan']
]);

async function redirectLegacy(req, res, next) {
  const path = req.path.replace(/\/+$/, '') || '/';
  if (fixedRedirects.has(path)) return res.redirect(301, fixedRedirects.get(path));

  if (path.startsWith('/product/')) {
    const slug = path.split('/')[2];
    if (productRedirects.has(slug)) {
      return res.redirect(301, `/detroit-airport-luxury-cars/${productRedirects.get(slug)}/`);
    }
    if (process.env.PREVIEW_MODE === 'true') return res.redirect(301, '/detroit-airport-luxury-cars/');
    try {
      const vehicle = await FleetVehicle.findOne({ slug }).select('slug').lean();
      const knownSlug = vehicle?.slug;
      return res.redirect(301, knownSlug
        ? `/detroit-airport-luxury-cars/${knownSlug}/`
        : '/detroit-airport-luxury-cars/');
    } catch (error) {
      return next(error);
    }
  }

  const oldId = req.query.p || req.query.page_id;
  if (oldId) {
    if (process.env.PREVIEW_MODE === 'true') return res.redirect(301, '/');
    try {
      const imported = await ImportedPage.findOne({ legacyId: String(oldId) }).lean();
      if (imported?.legacyPath) return res.redirect(301, imported.legacyPath);
      return res.redirect(301, '/');
    } catch (error) {
      return next(error);
    }
  }
  next();
}

module.exports = { redirectLegacy, fixedRedirects, productRedirects };
