const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateFareAmount, makeReference, parseLocalDate } = require('../src/services/booking');

test('booking reference uses a short uppercase identifier', () => {
  assert.match(makeReference(), /^DTW-[A-F0-9]{8}$/);
});

test('pickup parser rejects past dates', () => {
  assert.throws(() => parseLocalDate('2000-01-01', '12:00'), /not in the past/);
});

test('pickup parser accepts a future local date and time', () => {
  const pickup = parseLocalDate('2099-12-31', '14:30');
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Detroit',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).format(pickup);
  assert.equal(formatted, '2099-12-31, 14:30');
});

test('pickup parser rejects nonexistent Detroit daylight-saving time', () => {
  assert.throws(() => parseLocalDate('2099-03-08', '02:30'), /not in the past/);
});

test('hourly fare multiplies the configured hourly rate by the selected duration', () => {
  assert.equal(calculateFareAmount({
    rate: { hourlyAmount: 85 },
    rideMode: 'Hourly',
    durationHours: 3
  }), 255);
});

test('distance fare uses a configured one-way destination rate only', () => {
  const rate = { amount: 72 };
  assert.equal(calculateFareAmount({ rate, rideMode: 'Distance', tripType: 'One Way' }), 72);
  assert.equal(calculateFareAmount({ rate, rideMode: 'Distance', tripType: 'Round Trip' }), 0);
});
