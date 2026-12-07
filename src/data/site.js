const pages = {
  home: {
    title: 'DTW Airport Cabs | Detroit Airport Car Service',
    description: 'Arrange a dependable ride to or from Detroit Metro Airport with professional drivers, comfortable vehicles, and convenient online booking.',
    heading: 'A better way to travel around Detroit',
    intro: 'Plan an airport transfer, business trip, or special outing with a local car service focused on clear communication and a comfortable ride.'
  },
  about: {
    title: 'About Our Detroit Airport Car Service | DTW Airport Cabs',
    description: 'Learn about our approach to airport transportation, professional service, and travel across Detroit and nearby communities.',
    heading: 'About DTW Airport Cabs',
    intro: 'We help travelers move between Detroit Metro Airport and the places that matter to them. Our team coordinates pickups with care and keeps every booking straightforward.'
  },
  services: {
    title: 'Detroit Airport Car Services | DTW Airport Cabs',
    description: 'Explore airport transfers, hourly rides, point-to-point transportation, group trips, and event service in the Detroit area.',
    heading: 'Transportation for the way you travel',
    intro: 'Choose a direct airport ride, flexible hourly service, or a coordinated trip for your group. We will help match the booking to your itinerary.'
  },
  rates: {
    title: 'Detroit Airport Taxi Rates | DTW Airport Cabs',
    description: 'Review available Detroit-area transportation rates and request a clear quote for your vehicle and destination.',
    heading: 'Rates and trip planning',
    intro: 'Trip pricing depends on your route, vehicle, and schedule. Contact us for a quote; published destination and hourly rates can be maintained by the team in the admin area.'
  },
  fleet: {
    title: 'Detroit Airport Vehicle Fleet | DTW Airport Cabs',
    description: 'Compare sedan and SUV options for airport transfers, business travel, and group transportation in Detroit.',
    heading: 'Find the right ride',
    intro: 'Our featured fleet includes refined sedans and spacious SUVs. Choose a vehicle based on your passenger and luggage needs.'
  },
  reviews: {
    title: 'Customer Reviews | DTW Airport Cabs',
    description: 'Read customer feedback about airport transfers and car service in Detroit.',
    heading: 'Customer experiences',
    intro: 'We value the feedback travelers share after a ride. Published reviews appear here when the business adds verified testimonials.'
  },
  contact: {
    title: 'Contact DTW Airport Cabs | Detroit Airport Car Service',
    description: 'Contact DTW Airport Cabs to plan a Detroit Metro Airport pickup, request a quote, or ask about local transportation.',
    heading: 'How can we help with your trip?',
    intro: 'Call our team or send a message with your travel details. We are available around the clock for booking questions.'
  }
};

const services = [
  { title: 'Airport Transfer', icon: '✈', image: '/images/hero-private-aviation.webp', srcset: '/images/hero-private-aviation-720.webp 720w, /images/hero-private-aviation.webp 1200w', text: 'Schedule a pickup or drop-off at Detroit Metro Airport, with trip timing arranged around your itinerary.' },
  { title: 'Corporate Transfer', icon: '▣', image: '/images/corporate-chauffeur.webp', srcset: '/images/corporate-chauffeur-480.webp 480w, /images/corporate-chauffeur.webp 1000w', text: 'Coordinate reliable transportation for meetings, visiting colleagues, and business travel.' },
  { title: 'Wedding Transfer', icon: '◇', image: '/images/wedding-cathedral.webp', srcset: '/images/wedding-cathedral-480.webp 480w, /images/wedding-cathedral.webp 1000w', text: 'Plan comfortable rides for the wedding party and guests between venues.' },
  { title: 'Point-to-Point', icon: '↗', image: '/images/detroit-skyline.webp', srcset: '/images/detroit-skyline-720.webp 720w, /images/detroit-skyline.webp 1200w', text: 'Travel directly between homes, hotels, offices, and other destinations across the region.' },
  { title: 'Hourly Rental', icon: '◷', image: '/images/fleet-yukon.webp', srcset: '/images/fleet-yukon-720.webp 720w, /images/fleet-yukon.webp 1200w', text: 'Keep a vehicle and driver available for a series of appointments or flexible plans.' },
  { title: 'Group Transportation', icon: '＋', image: '/images/fleet-coach-duo.webp', srcset: '/images/fleet-coach-duo-720.webp 720w, /images/fleet-coach-duo.webp 1200w', text: 'Choose a larger vehicle for family travel, airport luggage, and small groups.' }
];

const features = [
  'Simple online booking',
  'Professional drivers',
  'Airport transfers',
  'Comfortable vehicle choices',
  'Business and event travel',
  'Convenient payment options'
];

const whyChoose = [
  ['24/7 availability', 'Arrange transportation at any hour, including early flights and late arrivals.'],
  ['Clean vehicles', 'Vehicles are prepared for a comfortable trip.'],
  ['Straightforward booking', 'Share your itinerary and vehicle preference in a few simple steps.'],
  ['Professional drivers', 'Your ride is handled by a courteous driver familiar with local travel.'],
  ['On-time service', 'We plan pickups around the schedule you provide.'],
  ['Detroit-area coverage', 'Request a ride across Detroit and surrounding communities.']
];

const faqs = [
  { question: 'Can I book a ride at any time?', answer: 'Yes. The service is available 24 hours a day. Advance booking is recommended when your trip has a fixed departure time.' },
  { question: 'How far ahead should I reserve?', answer: 'Book as soon as your travel plans are known. For an immediate ride or a complex itinerary, call the booking team.' },
  { question: 'Which areas do you serve?', answer: 'Service is available in Detroit and surrounding communities, with longer-distance trips arranged by request.' },
  { question: 'What vehicle should I choose?', answer: 'Review passenger and luggage capacities on the fleet page, then select the vehicle that fits your group.' },
  { question: 'Can I arrange transportation for business travel?', answer: 'Yes. Point-to-point and hourly options can be arranged for meetings, airport transfers, and business itineraries.' }
];

const stats = [
  { value: 30, suffix: '+', label: 'Years of experience' },
  { value: 24, suffix: '/7', label: 'Booking availability' },
  { value: 10, suffix: '', label: 'Featured vehicles' }
];

function fleetImage(name, widths) {
  const path = width => `/images/fleet/${name}-${width}.webp`;
  return {
    image: path(widths[widths.length - 1]),
    srcset: widths.map(width => `${path(width)} ${width}w`).join(', ')
  };
}

const vehicles = [
  { name: 'GMC Yukon XL', slug: 'gmc-yukon-xl', category: 'Luxury SUV', passengers: 7, bags: 6, ...fleetImage('detroit-car-fleet', [480, 1200]), alt: 'Detroit fleet lineup with a full-size SUV and executive vehicles', features: ['Spacious cabin', 'Comfortable seating', 'Airport luggage space'], description: 'A full-size SUV option for families and small groups traveling to or from Detroit Metro Airport.' },
  { name: 'Ford Expedition EL/Max', slug: 'ford-expedition-el-max', category: 'Luxury SUV', passengers: 7, bags: 6, image: '/images/ford-expedition-agate.webp', srcset: '/images/ford-expedition-agate-480.webp 480w, /images/ford-expedition-agate.webp 1200w', alt: 'Black Ford Expedition SUV', features: ['Large passenger cabin', 'Group-friendly layout', 'Airport transfers'], description: 'A roomy SUV choice for group travel, airport pickups, and trips that need additional cabin space.' },
  { name: 'Lincoln Aviator', slug: 'lincoln-aviator', category: 'Luxury SUV', passengers: 5, bags: 4, ...fleetImage('cad-suv-2', [480, 611]), alt: 'Black luxury SUV', features: ['Comfortable SUV cabin', 'Airport luggage space', 'Private group travel'], description: 'A comfortable luxury SUV for airport transfers and private travel around Detroit.' },
  { name: 'Lincoln Continental', slug: 'lincoln-continental', category: 'Sedan', passengers: 4, bags: 3, ...fleetImage('sedan-airport', [480, 1200]), alt: 'Black executive sedan at a private aviation terminal', features: ['Private sedan travel', 'Comfortable interior', 'Business-friendly'], description: 'A refined sedan for private airport transfers, business trips, and travel around Detroit.' },
  { name: 'Cadillac XTS', slug: 'cadillac-xts', category: 'Sedan', passengers: 4, bags: 3, ...fleetImage('cadillacsedan', [480, 495]), alt: 'Black Cadillac luxury sedan', features: ['Executive sedan', 'Comfortable interior', 'Direct airport trips'], description: 'A comfortable executive sedan for airport journeys and private transportation.' },
  { name: 'Mercedes-Benz Sprinter Executive', slug: 'mercedes-sprinter-executive', category: 'Sprinter Van', passengers: 14, bags: 14, ...fleetImage('sprinter', [480, 513]), alt: 'Black executive passenger van for group airport transfers', features: ['High-roof stand-up cabin', 'Executive seating for 14', 'Dedicated luggage bay'], description: 'An executive Mercedes-Benz Sprinter van ideal for corporate teams, family groups, and airport transfers with heavy luggage.' },
  { name: 'Ford Transit Passenger Van', slug: 'ford-transit-passenger-van', category: 'Sprinter Van', passengers: 12, bags: 12, studio: true, ...fleetImage('van', [480, 506]), alt: 'Black passenger van for airport group shuttles', features: ['Spacious 12-passenger seating', 'Tinted privacy glass', 'Smooth highway ride'], description: 'A versatile black Ford Transit van suited for airport group shuttles, conferences, and Detroit-area outings.' },
  { name: 'Lincoln Stretch Limousine', slug: 'lincoln-stretch-limousine', category: 'Stretch Limo', passengers: 8, bags: 6, studio: true, ...fleetImage('limo2', [480, 502]), alt: 'Black Lincoln stretch limousine', features: ['Perimeter leather seating', 'Privacy divider & ambient lighting', 'Weddings & VIP arrivals'], description: 'A classic black stretch limousine for weddings, proms, corporate VIPs, and special Detroit celebrations.' },
  { name: 'Executive Shuttle Mini-Bus', slug: 'executive-shuttle-minibus', category: 'Shuttle Bus', passengers: 28, bags: 28, studio: true, ...fleetImage('minibus', [480, 502]), alt: 'Black executive shuttle minibus', features: ['28-passenger capacity', 'Rear luggage storage', 'Ideal for corporate events'], description: 'A 28-passenger black executive shuttle bus for conference groups, wedding guests, and large airport transfers.' },
  { name: 'White Executive Shuttle Bus', slug: 'white-executive-shuttle-bus', category: 'Shuttle Bus', passengers: 24, bags: 20, studio: true, ...fleetImage('partybus', [461]), alt: 'White passenger bus for group transportation', features: ['24-passenger capacity', 'Wedding-ready white exterior', 'Climate-controlled cabin'], description: 'A clean white shuttle bus popular for bridal parties, guest shuttles, and coordinated group transportation.' },
  { name: 'Luxury Motor Coach', slug: 'luxury-motor-coach', category: 'Motor Coach', passengers: 56, bags: 56, studio: true, ...fleetImage('motorcoach', [476]), alt: 'Black luxury motor coach for group transportation', features: ['56-passenger charter seating', 'Underfloor luggage bays', 'Long-distance & charter travel'], description: 'A full-size black luxury motor coach for large corporate charters, sports teams, and conventions.' }
];

const galleryImages = [
  { image: '/images/hero-private-aviation.webp', srcset: '/images/hero-private-aviation-720.webp 720w, /images/hero-private-aviation.webp 1200w', alt: 'Black executive sedan at a private aviation terminal' },
  { image: '/images/cabin-interior.webp', srcset: '/images/cabin-interior-720.webp 720w, /images/cabin-interior.webp 1200w', alt: 'Luxury leather rear passenger cabin' },
  { image: '/images/fleet-yukon.webp', srcset: '/images/fleet-yukon-720.webp 720w, /images/fleet-yukon.webp 1200w', alt: 'GMC Yukon XL at an airport terminal' },
  { image: '/images/service-chauffeur.webp', srcset: '/images/service-chauffeur-720.webp 720w, /images/service-chauffeur.webp 1200w', alt: 'Chauffeur welcoming a passenger at the airport' },
  { image: '/images/fleet-expedition.webp', srcset: '/images/fleet-expedition-720.webp 720w, /images/fleet-expedition.webp 1200w', alt: 'Ford Expedition SUV outside an airport terminal' },
  { image: '/images/fleet-cadillac.webp', srcset: '/images/fleet-cadillac-720.webp 720w, /images/fleet-cadillac.webp 1200w', alt: 'Black Cadillac executive sedan' },
  { image: '/images/fleet-sprinter-exec.webp', srcset: '/images/fleet-sprinter-exec-720.webp 720w, /images/fleet-sprinter-exec.webp 1200w', alt: 'Mercedes-Benz Sprinter executive van' }
];

module.exports = { pages, services, features, whyChoose, faqs, stats, vehicles, galleryImages };
