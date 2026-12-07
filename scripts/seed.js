require('dotenv').config();
const mongoose = require('mongoose');
const { FAQ, FleetVehicle } = require('../src/models');
const { vehicles, faqs } = require('../src/data/site');

async function seed() {
  if (!process.env.MONGODB_URI) throw new Error('Set MONGODB_URI before seeding.');
  await mongoose.connect(process.env.MONGODB_URI);
  for (const vehicle of vehicles) {
    await FleetVehicle.updateOne({ slug: vehicle.slug }, { $setOnInsert: vehicle }, { upsert: true });
  }
  for (const faq of faqs) {
    await FAQ.updateOne({ question: faq.question }, { $setOnInsert: faq }, { upsert: true });
  }
  await mongoose.disconnect();
  console.log(`Seeded ${vehicles.length} vehicles and ${faqs.length} FAQs (existing entries were preserved).`);
}

seed().catch(async error => {
  console.error('Seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
