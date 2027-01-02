import { trackEvent } from './analytics.js';
import { getIstDateKey } from './studyBreakProfile.js';

export const DAILY_BREAK_STORAGE_KEY = 'gh_daily_break_v1';
export const DAILY_RANKED_ATTEMPTS = 3;

export const DAILY_MODIFIER_ARC = Object.freeze([
  Object.freeze({
    dayIndex: 0,
    dayShort: 'Sun',
    title: 'Crown Finale',
    badge: 'Sun · Crown Finale',
    runnerMode: 'sprint',
    description: 'Same sprint track for everyone today · 1.5x score pace',
  }),
  Object.freeze({
    dayIndex: 1,
    dayShort: 'Mon',
    title: 'Warmup Flow',
    badge: 'Mon · Warmup Flow',
    runnerMode: 'zen',
    description: 'Smooth Monday track · identical layout for all players today',
  }),
  Object.freeze({
    dayIndex: 2,
    dayShort: 'Tue',
    title: 'Golden Prisms',
    badge: 'Tue · Golden Prisms',
    runnerMode: 'zen',
    description: 'Shared Tuesday seed · memorize prism lines across 3 ranked tries',
  }),
  Object.freeze({
    dayIndex: 3,
    dayShort: 'Wed',
    title: 'Rhythm Weave',
    badge: 'Wed · Rhythm Weave',
    runnerMode: 'zen',
    description: 'Midweek slalom seed · identical hurdles for 24 hours',
  }),
  Object.freeze({
    dayIndex: 4,
    dayShort: 'Thu',
    title: 'Velocity Ramp',
    badge: 'Thu · Velocity Ramp',
    runnerMode: 'zen',
    description: 'Shared Thursday endurance track · first 3 runs set your daily rank',
  }),
  Object.freeze({
    dayIndex: 5,
    dayShort: 'Fri',
    title: 'Turbo Friday',
    badge: 'Fri · Turbo Sprint',
    runnerMode: 'sprint',
    description: 'High-tempo Friday sprint seed · 1.5x score pace for 24 hours',
  }),
  Object.freeze({
    dayIndex: 6,
    dayShort: 'Sat',
    title: 'Weekend Surge',
    badge: 'Sat · Weekend Surge',
    runnerMode: 'sprint',
    description: 'Saturday sprint showdown · identical track for every challenger',
  }),
]);

export function hashSeedString(seedStr = '') {
  const str = String(seedStr || 'prism-daily');
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
}

export function createSeededRng(seedStr = '') {
  let state = hashSeedString(seedStr) >>> 0;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getDailyBreakSeedKey(date = new Date()) {
  const dateKey = getIstDateKey(date);
  return `prism-daily:${dateKey}`;
}

export function getDailyModifier(date = new Date()) {
  const dateKey = getIstDateKey(date);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateKey || ''));
  let dayIdx = 1;
  if (match) {
    const utcDate = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
    dayIdx = utcDate.getUTCDay();
  }
  return DAILY_MODIFIER_ARC[dayIdx] || DAILY_MODIFIER_ARC[1];
}

export function getIstCountdownLabel(now = new Date()) {
  const safeNow = now instanceof Date ? now : new Date(now);
  const ms = safeNow.getTime();
  if (!Number.isFinite(ms)) return 'Resets at midnight IST';
  const istOffsetMs = 5.5 * 3600 * 1000;
  const istMs = ms + istOffsetMs;
  const dayMs = 86400 * 1000;
  const elapsedInDay = ((istMs % dayMs) + dayMs) % dayMs;
  const remainingMin = Math.max(1, Math.ceil((dayMs - elapsedInDay) / 60000));
  const hours = Math.floor(remainingMin / 60);
  const mins = remainingMin % 60;
  if (hours <= 0) {
    return `Resets in ${mins}m`;
  }
  return `Resets in ${hours}h ${mins}m`;
}

export function isDailyBreakUrl(win = typeof window !== 'undefined' ? window : null) {
  if (!win?.location) return false;
  try {
    const params = new URLSearchParams(win.location.search || '');
    return params.get('daily') === '1' || params.get('mode') === 'daily';
  } catch {
    return false;
  }
}

export function readDailyBreakState(
  win = typeof window !== 'undefined' ? window : null,
  now = new Date()
) {
  const todayKey = getIstDateKey(now);
  const empty = {
    dateKey: todayKey,
    attemptsUsed: 0,
    rankedAttemptsLeft: DAILY_RANKED_ATTEMPTS,
    bestScore: 0,
    bestDistance: 0,
    practiceBestScore: 0,
  };
  try {
    const raw = win?.localStorage?.getItem?.(DAILY_BREAK_STORAGE_KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.dateKey !== todayKey) return empty;
    const attemptsUsed = Math.max(0, Math.floor(Number(parsed.attemptsUsed) || 0));
    return {
      dateKey: todayKey,
      attemptsUsed,
      rankedAttemptsLeft: Math.max(0, DAILY_RANKED_ATTEMPTS - attemptsUsed),
      bestScore: Math.max(0, Math.round(Number(parsed.bestScore) || 0)),
      bestDistance: Math.max(0, Math.round(Number(parsed.bestDistance) || 0)),
      practiceBestScore: Math.max(0, Math.round(Number(parsed.practiceBestScore) || 0)),
    };
  } catch {
    return empty;
  }
}

export function recordDailyBreakRun(
  { score = 0, distance = 0 } = {},
  win = typeof window !== 'undefined' ? window : null,
  now = new Date()
) {
  const prev = readDailyBreakState(win, now);
  const cleanScore = Math.max(0, Math.round(Number(score) || 0));
  const cleanDist = Math.max(0, Math.round(Number(distance) || 0));
  const nextAttempts = prev.attemptsUsed + 1;
  const isRankedAttempt = nextAttempts <= DAILY_RANKED_ATTEMPTS;
  const nextBestScore = isRankedAttempt ? Math.max(prev.bestScore, cleanScore) : prev.bestScore;
  const nextBestDist =
    isRankedAttempt && cleanScore >= prev.bestScore
      ? Math.max(prev.bestDistance, cleanDist)
      : prev.bestDistance;
  const nextPracticeBest = Math.max(prev.practiceBestScore, cleanScore);

  const next = {
    dateKey: prev.dateKey,
    attemptsUsed: nextAttempts,
    rankedAttemptsLeft: Math.max(0, DAILY_RANKED_ATTEMPTS - nextAttempts),
    bestScore: nextBestScore,
    bestDistance: nextBestDist,
    practiceBestScore: nextPracticeBest,
    isRankedAttempt,
    isNewDailyBest: isRankedAttempt && cleanScore > 0 && cleanScore > prev.bestScore,
  };

  try {
    win?.localStorage?.setItem?.(
      DAILY_BREAK_STORAGE_KEY,
      JSON.stringify({
        dateKey: next.dateKey,
        attemptsUsed: next.attemptsUsed,
        bestScore: next.bestScore,
        bestDistance: next.bestDistance,
        practiceBestScore: next.practiceBestScore,
      })
    );
  } catch {
    // Ignore quota errors
  }

  const modifier = getDailyModifier(now);
  trackEvent(
    'daily_break_completed',
    {
      game_id: 'cube_runner_3d',
      date_key: next.dateKey,
      attempt_num: nextAttempts,
      ranked: isRankedAttempt,
      score: cleanScore,
      modifier: modifier.title,
    },
    { win }
  );

  return next;
}
