require('dotenv').config();
const fs = require('node:fs/promises');
const path = require('node:path');
const mongoose = require('mongoose');
const sharp = require('sharp');
const { parseStringPromise } = require('xml2js');
const { FAQ, FleetVehicle, ImportedPage, Testimonial } = require('../src/models');
const { sanitizeMarkup, toPlainText } = require('../src/services/sanitize');

const imageExtensions = new Set(['.avif', '.gif', '.heic', '.jpeg', '.jpg', '.png', '.svg', '.tif', '.tiff', '.webp']);

const fixedPaths = {
  'home': '/',
  'detroit-airport-car-service': '/detroit-airport-car-service/',
  'airport-car-service-detroit': '/airport-car-service-detroit/',
  'detroit-airport-taxi-rates': '/detroit-airport-taxi-rates/',
  'detroit-airport-luxury-cars': '/detroit-airport-luxury-cars/',
  'detroit-airport-car-service-reviews': '/detroit-airport-car-service-reviews/',
  'detroit-airport-car-service-contact': '/detroit-airport-car-service-contact/',
  'service-rates': '/detroit-airport-taxi-rates/',
  'our-services': '/airport-car-service-detroit/'
};

function value(node) {
  if (node == null) return '';
  if (typeof node === 'string') return node;
  return node._ || '';
}

function metaValue(item, key) {
  const rawMetas = item['wp:postmeta'] || [];
  const metas = Array.isArray(rawMetas) ? rawMetas : [rawMetas];
  const found = metas.find(meta => value(meta['wp:meta_key']) === key);
  return value(found?.['wp:meta_value']);
}

function slugify(input) {
  return input.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function categoryFromTitle(title) {
  return /yukon|expedition|suburban|navigator|suv/i.test(title) ? 'Luxury SUV' : 'Sedan';
}

function vehicleCapacity(category, title) {
  if (/minivan|van|flex/i.test(title)) return { category: 'Minivan', passengers: 6, bags: 2 };
  if (category === 'Luxury SUV') return { category, passengers: 7, bags: 6 };
  return { category: 'Sedan', passengers: 4, bags: 3 };
}

async function findMediaFile(uploadRoot, relativePath) {
  const resolvedRoot = path.resolve(uploadRoot);
  const candidate = path.resolve(resolvedRoot, relativePath);
  if (!candidate.startsWith(`${resolvedRoot}${path.sep}`)) throw new Error(`Unsafe media path in export: ${relativePath}`);
  try {
    await fs.access(candidate);
    return candidate;
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

async function convertMedia(item, uploadRoot, outputRoot) {
  const attachmentId = value(item['wp:post_id']);
  const relativePath = metaValue(item, '_wp_attached_file');
  const url = value(item['wp:attachment_url']);
  if (!attachmentId || !relativePath) return null;
  if (!imageExtensions.has(path.extname(relativePath).toLowerCase())) return null;
  const source = await findMediaFile(uploadRoot, relativePath);
  if (!source) {
    console.warn(`Media file missing from upload archive: ${relativePath}`);
    return { id: attachmentId, originalUrl: url, image: '', srcset: '' };
  }

  const base = `${slugify(path.parse(relativePath).name)}-${attachmentId}`;
  const variants = [];
  for (const width of [480, 960, 1600]) {
    const filename = `${base}-${width}.webp`;
    await sharp(source).resize({ width, withoutEnlargement: true }).webp({ quality: 82 }).toFile(path.join(outputRoot, filename));
    variants.push(`/uploads/${filename} ${width}w`);
  }
  return {
    id: attachmentId,
    originalUrl: url,
    image: `/uploads/${base}-960.webp`,
    srcset: variants.join(', ')
  };
}

function rewriteMediaUrls(content, mediaByUrl) {
  let updated = content;
  for (const media of mediaByUrl.values()) {
    if (!media.originalUrl || !media.image) continue;
    const extension = path.extname(new URL(media.originalUrl).pathname);
    if (!extension) continue;
    const stem = media.originalUrl.slice(0, -extension.length).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const suffix = extension.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    updated = updated.replace(new RegExp(`${stem}(?:-\\d+x\\d+)?${suffix}`, 'g'), media.image);
  }
  return updated;
}

async function importWordPress() {
  const exportFile = process.env.WP_EXPORT_FILE;
  const uploadsDir = process.env.WP_UPLOADS_DIR;
  if (!process.env.MONGODB_URI || !exportFile || !uploadsDir) {
    throw new Error('Set MONGODB_URI, WP_EXPORT_FILE, and WP_UPLOADS_DIR (WordPress uploads directory).');
  }

  const xml = await fs.readFile(exportFile, 'utf8');
  const parsed = await parseStringPromise(xml, { explicitArray: false, trim: true, explicitRoot: false });
  const channel = parsed.channel || parsed;
  const items = channel.item ? (Array.isArray(channel.item) ? channel.item : [channel.item]) : [];
  const uploadRoot = path.resolve(uploadsDir);
  const outputRoot = path.resolve(__dirname, '../src/public/uploads');
  await fs.mkdir(outputRoot, { recursive: true });
  await mongoose.connect(process.env.MONGODB_URI);

  const mediaById = new Map();
  const mediaByUrl = new Map();
  for (const item of items.filter(entry => value(entry['wp:post_type']) === 'attachment')) {
    const media = await convertMedia(item, uploadRoot, outputRoot);
    if (!media) continue;
    mediaById.set(media.id, media);
    if (media.originalUrl) mediaByUrl.set(media.originalUrl, media);
  }

  let pageCount = 0;
  let fleetCount = 0;
  let reviewCount = 0;
  let faqCount = 0;
  for (const item of items) {
    const type = value(item['wp:post_type']);
    if (!['page', 'post', 'product', 'testimonial', 'review', 'faq'].includes(type)) continue;
    const title = value(item.title);
    const slug = value(item['wp:post_name']) || slugify(title);
    const id = value(item['wp:post_id']);
    const rawBody = value(item['content:encoded']);
    const body = sanitizeMarkup(rewriteMediaUrls(rawBody, mediaByUrl));
    const legacyPath = type === 'product'
      ? `/detroit-airport-luxury-cars/${slug}/`
      : fixedPaths[slug] || `/${slug}/`;
    await ImportedPage.updateOne(
      { legacyId: id },
      { $set: { title, slug, body, legacyId: id, legacyPath, type } },
      { upsert: true }
    );
    pageCount += 1;

    if (type === 'product') {
      const featuredId = metaValue(item, '_thumbnail_id');
      const media = mediaById.get(featuredId);
      const category = categoryFromTitle(title);
      const capacity = vehicleCapacity(category, title);
      await FleetVehicle.updateOne({ slug }, {
        $set: {
          name: title,
          slug,
          ...capacity,
          image: media?.image || '/images/vehicle-placeholder.svg',
          srcset: media?.srcset || '',
          alt: title,
          description: toPlainText(body),
          legacyPath: `/product/${slug}/`,
          legacyId: id,
          active: true
        }
      }, { upsert: true, runValidators: true });
      fleetCount += 1;
      continue;
    }

    const terms = item.category ? (Array.isArray(item.category) ? item.category : [item.category]) : [];
    const termNames = terms.map(term => value(term['wp:term_name'])).join(' ').toLowerCase();
    if (type === 'testimonial' || type === 'review' || /testimonial|review/.test(termNames)) {
      const quote = toPlainText(body);
      if (quote) {
        await Testimonial.updateOne({ legacyId: id }, {
          $set: { author: title, quote, image: '', active: true, legacyId: id }
        }, { upsert: true });
        reviewCount += 1;
      }
    }
    if (type === 'faq' || /faq/.test(termNames)) {
      const plain = toPlainText(body);
      if (title && plain) {
        await FAQ.updateOne({ legacyId: id }, {
          $set: { question: title, answer: plain, active: true, legacyId: id }
        }, { upsert: true });
        faqCount += 1;
      }
    }
  }

  await mongoose.disconnect();
  console.log(`Imported ${pageCount} pages/posts, ${fleetCount} fleet items, ${reviewCount} testimonials, ${faqCount} FAQs.`);
  console.log(`Converted media assets to WebP in ${outputRoot}.`);
}

importWordPress().catch(async error => {
  console.error('WordPress import failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
