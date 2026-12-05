import assert from 'node:assert/strict';
import test from 'node:test';
import type { Incident, Match } from '../src/types';
import { MatchDeduplicator } from './deduplication';

const snapshot = (status: Match['status'], home: number, away: number): Pick<Match, 'status' | 'homeScore' | 'awayScore'> => ({
  status,
  homeScore: { current: home },
  awayScore: { current: away },
});

test('does not infer goals from initial snapshot; detects score increase once', () => {
  const tracker = new MatchDeduplicator();
  assert.deepEqual(tracker.compareSnapshot('evt', snapshot('1st_half', 0, 0)), []);
  assert.deepEqual(tracker.compareSnapshot('evt', snapshot('1st_half', 1, 0)), [
    { type: 'goal', side: 'home', home: 1, away: 0 },
  ]);
  assert.deepEqual(tracker.compareSnapshot('evt', snapshot('1st_half', 1, 0)), []);
});

test('detects both goals when score advances on both sides in one refresh', () => {
  const tracker = new MatchDeduplicator();
  tracker.compareSnapshot('evt', snapshot('1st_half', 1, 1));
  assert.deepEqual(tracker.compareSnapshot('evt', snapshot('2nd_half', 2, 2)), [
    { type: 'goal', side: 'home', home: 2, away: 2 },
    { type: 'goal', side: 'away', home: 2, away: 2 },
    { type: 'status', from: '1st_half', to: '2nd_half' },
  ]);
});

test('deduplicates incidents by event identity', () => {
  const tracker = new MatchDeduplicator();
  const yellow: Incident = { id: 99, type: 'yellowCard', time: 24, isHome: true, player: { name: 'Atleta' } };
  assert.equal(tracker.acceptIncident('evt', yellow), true);
  assert.equal(tracker.acceptIncident('evt', yellow), false);
  assert.equal(tracker.acceptIncident('other', yellow), true);
});

test('primes previously fetched incidents without triggering them twice', () => {
  const tracker = new MatchDeduplicator();
  const goal: Incident = { id: 'goal-1', type: 'goal', time: 12, isHome: false };
  tracker.seedIncidents('evt', [goal]);
  assert.equal(tracker.acceptIncident('evt', goal), false);
});

test('only considers explicitly live statuses eligible for frequent polling', () => {
  const tracker = new MatchDeduplicator();
  assert.equal(tracker.shouldPoll('1st_half'), true);
  assert.equal(tracker.shouldPoll('finished'), false);
  assert.equal(tracker.shouldPoll('notstarted'), false);
});
