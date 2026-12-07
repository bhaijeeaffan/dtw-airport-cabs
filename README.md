# DTW Airport Cabs

Server-rendered Express/EJS rebuild for the Detroit Metro Airport car service website. It includes the requested SEO routes, a responsive layout, editable MongoDB content, a WordPress WXR importer, an admin area, and a Stripe Payment Element flow.

The public reference site was used to understand the page structure, vehicle names, service categories, and business contact details. This build uses replacement copy and an original vehicle illustration; it does not bundle the reference site's photos, customer quotes, rate table, or WordPress export. The importer can populate content and media when the owner supplies an authorized WXR export and its uploads archive.

## Requirements

- Node.js 20.9+
- MongoDB (local or hosted)
- Stripe account for online payments
- SMTP account for booking/contact email
- Optional public contact email (`PUBLIC_CONTACT_EMAIL`) to display on the contact page
- Google Maps JavaScript API key with Places API enabled (optional; enables Places suggestions)

## Local setup

For a read-only UI preview without MongoDB, run `PREVIEW_MODE=true npm start`. Preview mode serves the public pages with sample fleet/FAQ data; booking submission and admin changes return `503`. Configure MongoDB and the required environment variables below for a functional deployment.

1. Copy the example environment file and fill in the required values:

   ```sh
   cp .env.example .env
   ```

   Generate a session secret with `openssl rand -base64 48`. Set `ADMIN_PASSWORD` to at least 16 characters. `MONGODB_URI`, `SESSION_SECRET`, `ADMIN_USERNAME`, and `ADMIN_PASSWORD` are required to start the application.

2. Install and build:

   ```sh
   npm install
   npm run build
   npm run seed
   ```

3. Start the server:

   ```sh
   npm start
   ```

   Open `http://localhost:3000`. Admin sign-in is at `/admin/login`. The `/health` endpoint reports the database connection state.

`npm run seed` inserts the four featured vehicles and five original FAQs only when they are not already present. Rates and testimonials are not invented; add approved entries in the admin area.

## WordPress import

Export the WordPress site using **Tools → Export → All content** and separately obtain the corresponding `wp-content/uploads` directory. The import script expects the XML and uploads directory to be available locally:

```sh
WP_EXPORT_FILE=/absolute/path/to/wordpress-export.xml \
WP_UPLOADS_DIR=/absolute/path/to/wp-content/uploads \
MONGODB_URI=mongodb://127.0.0.1:27017/dtw-airport-cabs \
npm run import:wordpress
```

The importer:

- Imports WXR pages/posts and records WordPress post IDs and legacy paths for redirect lookup.
- Imports WooCommerce product entries as fleet records and maps the known vehicle slugs to the new vehicle detail path.
- Imports testimonial/review and FAQ custom post types or categorized entries where the export identifies them.
- Copies referenced attachments from the uploads directory, converts them to WebP at 480/960/1600px widths, and stores responsive image paths for fleet images.
- Reports missing media files and does not attempt to download remote assets.

Review the imported content and image mappings before DNS cutover. The importer does not guess commercial rates or convert existing reviews into synthetic entries.

## Admin

- `/admin/login`: password-protected login using `ADMIN_USERNAME` and `ADMIN_PASSWORD`.
- `/admin`: recent bookings and contact messages; booking status management.
- `/admin/fleet`, `/admin/rates`, `/admin/testimonials`, `/admin/faqs`: add, edit, activate, and hide content.
- Admin credentials are supplied through environment variables; there is no default production account.

## Booking and integrations

- Booking has three steps, including contact/vehicle details, one-way or round-trip trip data, and payment/request confirmation.
- Dates are checked in the browser and server; vehicle passenger/bag capacities are checked server-side.
- Rates are matched against an exact destination and optional vehicle entry. Without a configured destination rate, or without Stripe keys, the form stores a quote request rather than attempting a zero-dollar charge.
- With a configured fare and Stripe keys, the server creates a PaymentIntent and the browser renders Stripe Elements. Raw card details do not pass through or persist on the application server.
- Configure a Stripe webhook for `POST /webhooks/stripe` and subscribe to `payment_intent.succeeded` and `payment_intent.payment_failed`. Signature verification uses `STRIPE_WEBHOOK_SECRET`.
- Customer/admin booking mail and admin contact notifications use SMTP. If email delivery fails after the database save, the UI states that the request is stored and asks the customer to call with their reference.
- Google Places suggestions activate when `GOOGLE_MAPS_API_KEY` is set. The site also uses Google Maps embed iframes for the airport location.

## SEO, performance, and accessibility

- EJS server-rendered pages, metadata, canonical URLs, Open Graph tags, TaxiService and FAQPage JSON-LD, and Review JSON-LD when testimonials exist.
- Dynamic `/sitemap.xml`, `/robots.txt`, caching headers for static assets, gzip/Brotli compression where supported, Helmet security headers, CSRF protection, rate limits, validation, and escaped EJS output.
- Sass compiles to compressed CSS. Site images are lazy-loaded except the hero image; imported fleet media includes WebP `srcset` variants.
- Responsive navigation, labeled form controls, visible keyboard focus, reduced-motion support, accessible carousel controls, and a keyboard-dismissable gallery lightbox.

## Deployment

### GitHub Pages static preview

Pushing to `main` runs `.github/workflows/pages.yml`, which renders the public pages in read-only preview mode, prefixes site paths for the project URL, and deploys the result to GitHub Pages. The preview URL is `https://bhaijeeaffan.github.io/dtw-airport-cabs/`. Booking and contact submissions are disabled because GitHub Pages serves static files and does not run the Express server.

### Public read-only preview on Render

This repository includes a `render.yaml` Blueprint for a public preview. After pushing the repository to GitHub, create a Blueprint in Render and select this repository. Render builds the assets and starts the app in `PREVIEW_MODE`, without MongoDB or payment/email credentials. Booking submissions and admin changes remain disabled in this mode. Render will provide a public `onrender.com` URL when the deploy is live.

### Render or Railway

1. Create a Node web service from this directory; use `npm ci` as the install command and `npm run build` as the build step.
2. Set the start command to `npm start`.
3. Provision MongoDB and set the variables in `.env.example` in the host's secret/environment settings. Use a random `SESSION_SECRET`, strong admin password, production Stripe keys, SMTP credentials, and a production `BASE_URL` without a trailing slash.
4. Configure the Stripe webhook URL as `https://your-domain.example/webhooks/stripe`.
5. Run `npm run seed` once against the production database, then check `/health`, the canonical pages, admin login, email delivery, Stripe test/live payment flow, and sitemap.

### VPS with PM2 and Nginx

1. Install Node.js 20.9+, MongoDB (or use a managed database), and Nginx. Deploy the project directory and run `npm ci` followed by `npm run build`.
2. Store environment values in a protected `.env` file outside source control (`chmod 600 .env`); configure `NODE_ENV=production`, `BASE_URL`, database, session, admin, Stripe, SMTP, and Maps values.
3. Run `npm run seed` once, then start with PM2, for example:

   ```sh
   pm2 start src/app.js --name dtw-airport-cabs
   pm2 save
   pm2 startup
   ```

4. Configure Nginx to proxy HTTPS traffic to the Node port, forward `Host`, `X-Forwarded-For`, and `X-Forwarded-Proto`, and enable TLS. The application trusts one proxy hop in production.
5. Monitor PM2 logs and `/health`; configure a process restart policy and MongoDB backups.

## Redirects configured

301 redirects are applied before page routing:

| Old path | New path |
| --- | --- |
| `/service-rates/` | `/detroit-airport-taxi-rates/` |
| `/our-services/` | `/airport-car-service-detroit/` |
| `/product/gmc-yukon-xl/` | `/detroit-airport-luxury-cars/gmc-yukon-xl/` |
| `/product/ford-expedition-el-max/` | `/detroit-airport-luxury-cars/ford-expedition-el-max/` |
| `/product/lincoln-continental/` | `/detroit-airport-luxury-cars/lincoln-continental/` |
| `/product/cadillac-xts/` | `/detroit-airport-luxury-cars/cadillac-xts/` |
| `/product/cadillac-ct6/` | `/detroit-airport-luxury-cars/cadillac-ct6/` |
| `/product/chevrolet-suburban-suv/` | `/detroit-airport-luxury-cars/chevrolet-suburban-suv/` |
| `/product/chrysler-300/` | `/detroit-airport-luxury-cars/chrysler-300/` |
| `/product/lincoln-navigator-suv/` | `/detroit-airport-luxury-cars/lincoln-navigator-suv/` |
| `/product/black-lincoln-mkt/` | `/detroit-airport-luxury-cars/black-lincoln-mkt/` |
| `/product/lincoln-mks-sedan/` | `/detroit-airport-luxury-cars/lincoln-mks-sedan/` |
| `/product/{unknown-slug}/` | `/detroit-airport-luxury-cars/` |
| `/?p={WordPress post ID}` and `/?page_id={WordPress page ID}` | Imported page's mapped path; unknown IDs go to `/` |

Imported product slugs are also resolved dynamically from the fleet collection and redirected to their new detail paths.

## DNS cutover checklist

- [ ] Confirm every migrated page, vehicle, rate, policy, and image with the site owner.
- [ ] Confirm all real destination/hourly rates and only approved customer reviews are published.
- [ ] Run booking, quote-only, round-trip capacity, contact, SMTP, Stripe success/failure, and admin tests.
- [ ] Verify Stripe webhook signing and live-mode credentials; confirm no card data is logged or stored.
- [ ] Validate 301 responses, canonical tags, `robots.txt`, sitemap, structured data, and analytics.
- [ ] Issue TLS for `dtwairportcabs.com` and `www.dtwairportcabs.com`; select one canonical hostname and redirect the other.
- [ ] Lower DNS TTL before cutover, point A/AAAA or CNAME records at the production host, and retain the prior WordPress site for rollback.
- [ ] After propagation, crawl old URLs and monitor 404s, application logs, emails, and booking records.
- [ ] Keep backups of MongoDB, the WP export, and uploads archive before decommissioning WordPress.
