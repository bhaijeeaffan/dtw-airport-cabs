const nodemailer = require('nodemailer');

function createTransporter() {
  const { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) return null;
  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: SMTP_SECURE === 'true',
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD }
  });
}

const transporter = createTransporter();

async function sendBookingEmails(booking, { quoteOnly = false } = {}) {
  if (!transporter || !process.env.EMAIL_FROM || !process.env.ADMIN_EMAIL) {
    throw new Error('Booking email is not configured. Set SMTP and email address variables.');
  }
  const text = [
    `Booking reference: ${booking.reference}`,
    `Name: ${booking.name}`,
    `Email: ${booking.email}`,
    `Phone: ${booking.phone}`,
    `Vehicle: ${booking.vehicleType}`,
    `Service mode: ${booking.rideMode || 'Distance'}${booking.rideMode === 'Hourly' ? ` · ${booking.durationHours} hour(s)` : ''}`,
    `Pickup: ${booking.pickup} on ${booking.pickupDate.toISOString()} at ${booking.pickupTime}`,
    `Drop-off: ${booking.dropoff}`,
    `Trip: ${booking.tripType}`,
    `Passengers: ${booking.passengers}; bags: ${booking.bags}`
  ].join('\n');

  const intro = quoteOnly
    ? 'We have received your trip request. Our team will confirm availability and pricing with you.'
    : 'Thank you for booking with DTW Airport Cabs.';
  await Promise.all([
    transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: booking.email,
      subject: `${quoteOnly ? 'Trip request' : 'Booking'} ${booking.reference} | DTW Airport Cabs`,
      text: `${intro}\n\n${text}`
    }),
    transporter.sendMail({
      from: process.env.EMAIL_FROM,
      to: process.env.ADMIN_EMAIL,
      subject: `New ${quoteOnly ? 'trip request' : 'confirmed booking'} ${booking.reference}`,
      text: `${quoteOnly ? 'Quote requested — follow up to confirm the fare.\n\n' : ''}${text}`
    })
  ]);
}

async function sendContactEmail(message) {
  if (!transporter || !process.env.EMAIL_FROM || !process.env.ADMIN_EMAIL) {
    throw new Error('Contact email is not configured. Set SMTP and email address variables.');
  }
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: process.env.ADMIN_EMAIL,
    replyTo: message.email,
    subject: `Website contact from ${message.name}`,
    text: `${message.message}\n\n${message.name}\n${message.email}\n${message.phone || 'No phone provided'}`
  });
}

module.exports = { sendBookingEmails, sendContactEmail };
