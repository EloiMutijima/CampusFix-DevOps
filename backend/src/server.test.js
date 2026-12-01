const test = require('node:test');
const assert = require('node:assert/strict');
const app = require('./server');

test('CampusFix backend module loads', () => {
  assert.equal(typeof app, 'function');
});
