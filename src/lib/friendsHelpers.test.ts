import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  computeTodaySharedSubjects,
  formatCompactStudyTime,
  formatFriendDisplayStats,
  generateFriendCode,
  getSortedFriendshipId,
  normalizeUsername,
  parseFriendLookupInput,
} from './friendsHelpers';
import type { PublicProfile } from '../types/friends';
import type { StudySession } from '../types/planner';

describe('friendsHelpers', () => {
  it('generates valid deterministic friend codes from seed UID', () => {
    const a = generateFriendCode('uid-12345');
    const b = generateFriendCode('uid-12345');
    const c = generateFriendCode('uid-99999');
    assert.match(a, /^PULSE-[A-Z0-9]{6}$/);
    assert.equal(a, b);
    assert.notEqual(a, c);
  });

  it('normalizes display names into valid lowercase usernames', () => {
    assert.equal(normalizeUsername(' @Riya Sharma!! '), 'riya_sharma');
    assert.equal(normalizeUsername('A', 'uid9876'), 'a_uid9876');
    const long = normalizeUsername('VeryLongStudentUsernameWithManyCharacters12345');
    assert.equal(long.length, 24);
  });

  it('parses invite URLs, raw friend codes, and usernames', () => {
    assert.deepEqual(
      parseFriendLookupInput('https://pulse.app/?invite=PULSE-7K4M9A'),
      { kind: 'code', value: 'PULSE-7K4M9A' }
    );
    assert.deepEqual(parseFriendLookupInput('pulse-abcd12'), {
      kind: 'code',
      value: 'PULSE-ABCD12',
    });
    assert.deepEqual(parseFriendLookupInput('@riya_s'), {
      kind: 'username',
      value: 'riya_s',
    });
    assert.equal(parseFriendLookupInput('  '), null);
    assert.equal(parseFriendLookupInput('x'), null);
  });

  it('aggregates only today subjects sorted descending and capped at 12', () => {
    const sessions: StudySession[] = [
      { id: '1', subjectId: 'm', subjectName: 'Maths', startedAt: 0, endedAt: 0, durationSeconds: 3600, date: '2026-12-21' },
      { id: '2', subjectId: 'p', subjectName: 'Physics', startedAt: 0, endedAt: 0, durationSeconds: 5400, date: '2026-12-21' },
      { id: '3', subjectId: 'm', subjectName: 'Maths', startedAt: 0, endedAt: 0, durationSeconds: 3600, date: '2026-12-21' },
      { id: '4', subjectId: 'c', subjectName: 'Chemistry', startedAt: 0, endedAt: 0, durationSeconds: 7200, date: '2026-12-20' },
    ];
    const stats = computeTodaySharedSubjects(sessions, '2026-12-21');
    assert.deepEqual(stats, [
      { name: 'Maths', seconds: 7200 },
      { name: 'Physics', seconds: 5400 },
    ]);
  });

  it('sorts friendship IDs canonically', () => {
    assert.equal(getSortedFriendshipId('bbb', 'aaa'), 'aaa_bbb');
    assert.equal(getSortedFriendshipId('aaa', 'bbb'), 'aaa_bbb');
  });

  it('enforces privacy flags and midnight stale-day reset on display', () => {
    const base: PublicProfile = {
      uid: 'u1',
      displayName: 'Riya',
      username: 'riya_s',
      photoURL: '',
      friendCode: 'PULSE-7K4M9A',
      shareTotalTime: true,
      shareSubjects: false,
      allowRequests: true,
      todayDate: '2026-12-21',
      todayTotalSeconds: 7200,
      todaySubjects: [{ name: 'Maths', seconds: 7200 }],
      updatedAt: null,
    };
    const hiddenSubjects = formatFriendDisplayStats(base, '2026-12-21');
    assert.equal(hiddenSubjects.totalSeconds, 7200);
    assert.deepEqual(hiddenSubjects.subjects, []);
    assert.equal(hiddenSubjects.isStaleDay, false);

    const nextDay = formatFriendDisplayStats({ ...base, shareSubjects: true }, '2026-12-22');
    assert.equal(nextDay.totalSeconds, 0);
    assert.deepEqual(nextDay.subjects, []);
    assert.equal(nextDay.isStaleDay, true);
  });

  it('formats compact study durations cleanly', () => {
    assert.equal(formatCompactStudyTime(0), '0m');
    assert.equal(formatCompactStudyTime(45), '<1m');
    assert.equal(formatCompactStudyTime(2700), '45m');
    assert.equal(formatCompactStudyTime(5400), '1h 30m');
    assert.equal(formatCompactStudyTime(7200), '2h');
  });
});
