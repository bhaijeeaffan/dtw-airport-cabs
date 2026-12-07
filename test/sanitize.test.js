const test = require('node:test');
const assert = require('node:assert/strict');
const { sanitizeMarkup, toPlainText } = require('../src/services/sanitize');

test('imported markup removes executable content and unsafe URL schemes', () => {
  const result = sanitizeMarkup('<script>alert(1)</script><a href="javascript:alert(2)">Ride</a>');
  assert.doesNotMatch(result, /<script|javascript:/i);
  assert.match(result, /Ride/);
});

test('plain text conversion strips markup and script contents', () => {
  assert.equal(toPlainText('<p>Safe <strong>ride</strong></p><script>bad()</script>'), 'Safe ride');
});
