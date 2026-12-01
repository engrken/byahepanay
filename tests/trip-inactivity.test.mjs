import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  AUTO_INACTIVE_AFTER_MS,
  getAutoInactiveCutoff,
  isAutoInactiveDue,
} from '../src/lib/trip-inactivity.ts';

const now = new Date('2026-12-01T12:00:00.000Z');

test('automatic inactivation threshold is exactly five hours', () => {
  assert.equal(AUTO_INACTIVE_AFTER_MS, 5 * 60 * 60 * 1000);
  assert.equal(getAutoInactiveCutoff(now), '2026-12-01T07:00:00.000Z');
});

test('a trip is not automatically inactive one millisecond before five hours', () => {
  const lastConfirmed = new Date(now.getTime() - AUTO_INACTIVE_AFTER_MS + 1).toISOString();
  assert.equal(isAutoInactiveDue(lastConfirmed, '2026-12-01T00:00:00.000Z', now), false);
});

test('a trip becomes eligible exactly at five hours without a confirmed checkpoint', () => {
  const lastConfirmed = new Date(now.getTime() - AUTO_INACTIVE_AFTER_MS).toISOString();
  assert.equal(isAutoInactiveDue(lastConfirmed, '2026-12-01T00:00:00.000Z', now), true);
});

test('a recent confirmed checkpoint takes precedence over an old departure time', () => {
  const lastConfirmed = new Date(now.getTime() - 60 * 60 * 1000).toISOString();
  const oldDeparture = new Date(now.getTime() - 8 * 60 * 60 * 1000).toISOString();
  assert.equal(isAutoInactiveDue(lastConfirmed, oldDeparture, now), false);
});

test('departure time is the fallback when no checkpoint has ever been confirmed', () => {
  const oldDeparture = new Date(now.getTime() - 6 * 60 * 60 * 1000).toISOString();
  const recentDeparture = new Date(now.getTime() - 4 * 60 * 60 * 1000).toISOString();
  assert.equal(isAutoInactiveDue(null, oldDeparture, now), true);
  assert.equal(isAutoInactiveDue(undefined, recentDeparture, now), false);
});

test('invalid timestamps never qualify for automatic inactivation', () => {
  assert.equal(isAutoInactiveDue('not-a-date', 'also-not-a-date', now), false);
});
