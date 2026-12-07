const crypto = require('node:crypto');
const { FleetVehicle } = require('../models');

function makeReference() {
  return `DTW-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

function calculateFareAmount({ rate, rideMode, tripType, durationHours }) {
  if (rideMode === 'Hourly') {
    const hourlyRate = Number(rate?.hourlyAmount);
    const hours = Number(durationHours);
    return Number.isFinite(hourlyRate) && hourlyRate > 0 && Number.isInteger(hours) && hours >= 1 && hours <= 24
      ? hourlyRate * hours
      : 0;
  }
  const amount = Number(rate?.amount);
  return tripType === 'One Way' && Number.isFinite(amount) && amount > 0 ? amount : 0;
}

function parseLocalDate(dateString, timeString) {
  const requested = Date.parse(`${dateString}T${timeString}:00Z`);
  let timestamp = requested;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Detroit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  });
  if (Number.isFinite(requested)) {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const parts = Object.fromEntries(formatter.formatToParts(new Date(timestamp)).map(part => [part.type, part.value]));
      const localAsUtc = Date.UTC(
        Number(parts.year),
        Number(parts.month) - 1,
        Number(parts.day),
        Number(parts.hour),
        Number(parts.minute),
        Number(parts.second)
      );
      timestamp = requested - (localAsUtc - timestamp);
    }
  }
  const value = new Date(timestamp);
  const actual = Number.isFinite(timestamp)
    ? Object.fromEntries(formatter.formatToParts(value).map(part => [part.type, part.value]))
    : {};
  const matchesRequestedTime = actual.year === dateString.slice(0, 4)
    && actual.month === dateString.slice(5, 7)
    && actual.day === dateString.slice(8, 10)
    && actual.hour === timeString.slice(0, 2)
    && actual.minute === timeString.slice(3, 5);
  if (!matchesRequestedTime || Number.isNaN(value.getTime()) || value.getTime() < Date.now()) {
    const error = new Error('Choose a pickup date and time that is not in the past.');
    error.status = 422;
    throw error;
  }
  return value;
}

async function ensureCapacity(vehicleType, passengers, bags) {
  const defaults = {
    Sedan: { passengers: 4, bags: 3 },
    'Luxury SUV': { passengers: 7, bags: 6 },
    Minivan: { passengers: 6, bags: 2 }
  };
  const vehicle = await FleetVehicle.findOne({ category: vehicleType, active: true }).sort({ passengers: -1 }).lean();
  const capacity = vehicle || defaults[vehicleType];
  if (!capacity) {
    const error = new Error('Choose a valid vehicle type.');
    error.status = 422;
    throw error;
  }
  if (passengers > capacity.passengers || bags > capacity.bags) {
    const error = new Error(`Selected vehicle capacity is ${capacity.passengers} passengers and ${capacity.bags} bags.`);
    error.status = 422;
    throw error;
  }
}

module.exports = { makeReference, calculateFareAmount, parseLocalDate, ensureCapacity };
