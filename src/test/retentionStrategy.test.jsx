import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getDirectPlayHref,
  toDirectPlayHref,
} from '../config/gamesCatalog.js';
import {
  DAILY_RANKED_ATTEMPTS,
  createSeededRng,
  getDailyBreakSeedKey,
  getDailyModifier,
  getIstCountdownLabel,
  isDailyBreakUrl,
  readDailyBreakState,
  recordDailyBreakRun,
} from '../services/dailyBreak.js';
import * as analytics from '../services/analytics.js';
import {
  buildChallengeUrl,
  captureChallengeFromUrl,
  recordChallengeConversion,
  toDirectPlayPath,
} from '../services/shareCard.js';
import {
  buildSquadInviteUrl,
  captureSquadFromUrl,
  createRemoteSquad,
  fetchRemoteSquad,
  getOrCreateSquadSessionId,
  leaveActiveSquad,
  normalizeSquadCode,
  readActiveSquad,
  saveActiveSquad,
  syncActiveSquadScore,
} from '../services/squads.js';
import {
  readStudyBreakProfile,
  recordGameResult,
  resetStudyBreakProfileForTest,
} from '../services/studyBreakProfile.js';
import { SquadBoardBar } from '../components/SquadBoardBar.jsx';
import { HubPage } from '../pages/HubPage.jsx';
import { GameCubeRunner3DPage } from '../pages/GameCubeRunner3DPage.jsx';

describe('Two Minute Break Retention Strategy (P0 FTUE, P1 Daily Seed & Streak Shield, P2 Squads)', () => {
  beforeEach(() => {
    window.localStorage?.clear?.();
    window.sessionStorage?.clear?.();
    window.history.replaceState({}, '', '/');
    resetStudyBreakProfileForTest();
  });

  afterEach(() => {
    window.localStorage?.clear?.();
    window.sessionStorage?.clear?.();
    window.history.replaceState({}, '', '/');
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('routes Hub game cards and challenge URLs directly to /play/ and tracks FTUE + second_person_converted', async () => {
    expect(toDirectPlayHref('/games/cube-runner-3d/')).toBe('/games/cube-runner-3d/play/');
    expect(toDirectPlayHref('/color-tile/?utm_source=ig')).toBe('/color-tile/play/?utm_source=ig');
    expect(toDirectPlayHref('/games/2048/play/')).toBe('/games/2048/play/');
    expect(toDirectPlayHref('')).toBe('/');
    expect(getDirectPlayHref({ href: '/games/snake-zen/' })).toBe('/games/snake-zen/play/');
    expect(getDirectPlayHref('/daily/')).toBe('/daily/play/');
    expect(getDirectPlayHref(null)).toBe('/');
    expect(toDirectPlayPath('/games/word-sprint/')).toBe('/games/word-sprint/play/');
    expect(toDirectPlayPath('/games/word-sprint/play')).toBe('/games/word-sprint/play/');
    expect(toDirectPlayPath('')).toBe('/');

    saveActiveSquad({ code: 'LAB999', name: 'Lab Crew' });
    const challengeUrl = buildChallengeUrl({
      gameId: 'cube-runner-3d',
      score: 1010,
      playerName: 'Raj',
    });
    expect(challengeUrl).toContain('https://games.rajchandra.me/games/cube-runner-3d/play/?');
    expect(challengeUrl).toContain('challenge=1010');
    expect(challengeUrl).toContain('squad=LAB999');

    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    render(<HubPage />);
    await act(async () => {
      await Promise.resolve();
    });
    expect(screen.getByTestId('play-game-cube-runner-3d')).toHaveAttribute(
      'href',
      '/games/cube-runner-3d/play/'
    );
    expect(screen.getByTestId('hub-daily-seed-btn')).toHaveAttribute(
      'href',
      '/games/cube-runner-3d/play/?daily=1'
    );

    analytics.resetAnalyticsForTest();
    window.sessionStorage.clear();
    const headChildren = [];
    const prodDoc = {
      cookie: '',
      referrer: '',
      head: { appendChild: (el) => headChildren.push(el) },
      querySelector: () => null,
      createElement: (tag) => ({ tagName: tag.toUpperCase() }),
    };
    const prodWin = {
      location: {
        hostname: 'games.rajchandra.me',
        pathname: '/games/cube-runner-3d/play/',
        href: 'https://games.rajchandra.me/games/cube-runner-3d/play/',
        search: '',
        hash: '',
      },
      navigator: { webdriver: false, standalone: false },
      document: prodDoc,
      dataLayer: [],
      sessionStorage: window.sessionStorage,
      localStorage: window.localStorage,
      history: { replaceState: () => {} },
      matchMedia: () => ({ matches: false }),
    };
    analytics.initAnalytics({ win: prodWin, doc: prodDoc });
    const gtagSpy = vi.spyOn(prodWin, 'gtag');
    expect(analytics.trackFtuePlayReady('cube-runner-3d', prodWin)).toBe(true);
    expect(analytics.trackFtuePlayReady('cube-runner-3d', prodWin)).toBe(false);
    expect(analytics.trackFtueRunCompleted('cube-runner-3d', prodWin)).toBe(1);
    expect(analytics.trackFtueRunCompleted('cube-runner-3d', prodWin)).toBe(2);
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'ftue_play_screen_ready',
      expect.objectContaining({ game_id: 'cube_runner_3d' })
    );
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'ftue_first_run_completed',
      expect.objectContaining({ game_id: 'cube_runner_3d' })
    );
    expect(gtagSpy).toHaveBeenCalledWith(
      'event',
      'ftue_second_run_completed',
      expect.objectContaining({ game_id: 'cube_runner_3d' })
    );

    const trackSpy = vi.spyOn(analytics, 'trackEvent');
    window.history.replaceState({}, '', '/games/cube-runner-3d/play/?challenge=800&from=Anjali');
    const captured = captureChallengeFromUrl('cube-runner-3d', window);
    expect(captured?.target).toBe(800);
    expect(trackSpy).toHaveBeenCalledWith(
      'ftue_challenge_landed',
      { game_id: 'cube-runner-3d', target_score: 800 },
      expect.anything()
    );

    const conv1 = recordChallengeConversion({ gameId: 'cube-runner-3d', score: 950 }, window);
    expect(conv1).toEqual({ converted: true, beatChallenge: true, target: 800 });
    const conv2 = recordChallengeConversion({ gameId: 'cube-runner-3d', score: 1100 }, window);
    expect(conv2).toEqual({ converted: false, beatChallenge: true, target: 800 });
    expect(trackSpy).toHaveBeenCalledWith(
      'second_person_converted',
      {
        game_id: 'cube-runner-3d',
        target_score: 800,
        achieved_score: 950,
        beat_challenge: true,
      },
      expect.anything()
    );
  });

  it('runs deterministic 24h seeded PRNG, Mon-Sun modifiers, ranked/practice tracking, and Prism Rush Daily Track UI', async () => {
    const rngA = createSeededRng('prism-daily:2027-01-02');
    const rngB = createSeededRng('prism-daily:2027-01-02');
    const rngC = createSeededRng('prism-daily:2027-01-03');
    const seqA = [rngA(), rngA(), rngA(), rngA()];
    const seqB = [rngB(), rngB(), rngB(), rngB()];
    const seqC = [rngC(), rngC(), rngC(), rngC()];
    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);

    const sat = new Date('2027-01-02T12:00:00Z');
    const mon = new Date('2027-01-04T12:00:00Z');
    expect(getDailyModifier(sat).dayShort).toBe('Sat');
    expect(getDailyModifier(sat).runnerMode).toBe('sprint');
    expect(getDailyModifier(mon).dayShort).toBe('Mon');
    expect(getDailyModifier(mon).runnerMode).toBe('zen');
    expect(getDailyBreakSeedKey(sat)).toBe('prism-daily:2027-01-02');
    expect(getIstCountdownLabel(new Date('2027-01-02T18:10:00Z'))).toContain('Resets in 20m');
    expect(getIstCountdownLabel(new Date('2027-01-02T10:00:00Z'))).toContain('h ');

    expect(readDailyBreakState(window, sat).rankedAttemptsLeft).toBe(DAILY_RANKED_ATTEMPTS);
    recordDailyBreakRun({ score: 620, distance: 180 }, window, sat);
    recordDailyBreakRun({ score: 980, distance: 310 }, window, sat);
    recordDailyBreakRun({ score: 750, distance: 220 }, window, sat);
    // 4th attempt is unranked practice — does not overwrite bestScore (980)
    const fourth = recordDailyBreakRun({ score: 1500, distance: 500 }, window, sat);
    expect(fourth.isRankedAttempt).toBe(false);
    expect(fourth.bestScore).toBe(980);
    expect(fourth.practiceBestScore).toBe(1500);

    // Prism Rush Daily Track UI via ?daily=1
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    window.history.replaceState({}, '', '/games/cube-runner-3d/play/?daily=1');
    expect(isDailyBreakUrl(window)).toBe(true);
    render(<GameCubeRunner3DPage />);
    expect(screen.getByTestId('prism-daily-track-meta')).toBeInTheDocument();
    expect(screen.getByTestId('cube-start-btn')).toHaveTextContent('Start Daily Track');
    fireEvent.click(screen.getByTestId('prism-mode-endless'));
    expect(screen.getByTestId('cube-start-btn')).toHaveTextContent('Start Run');
  });

  it('earns a Streak Freeze shield every 5-day streak and automatically protects a 1-day missed gap', () => {
    for (let day = 1; day <= 5; day += 1) {
      const res = recordGameResult(
        { gameId: 'snake-zen', score: 100 * day },
        window,
        new Date(`2027-01-0${day}T10:00:00Z`)
      );
      if (day === 5) {
        expect(res.streakFreezeEarned).toBe(true);
      }
    }
    const after5 = readStudyBreakProfile(window);
    expect(after5.dailyStreak).toBe(5);
    expect(after5.streakFreezes).toBe(1);

    // Skip 2027-01-06 completely, play on 2027-01-07 -> shield auto-protects and advances streak to 6
    const afterGap = recordGameResult(
      { gameId: 'snake-zen', score: 650 },
      window,
      new Date('2027-01-07T10:00:00Z')
    );
    expect(afterGap.streakFreezeUsed).toBe(true);
    expect(afterGap.profile.dailyStreak).toBe(6);
    expect(afterGap.profile.streakFreezes).toBe(0);
    expect(afterGap.profile.lastFreezeUsedDate).toBe('2027-01-06');

    // Second 1-day gap with 0 shields left resets streak to 1
    const resetRes = recordGameResult(
      { gameId: 'snake-zen', score: 700 },
      window,
      new Date('2027-01-09T10:00:00Z')
    );
    expect(resetRes.streakFreezeUsed).toBe(false);
    expect(resetRes.profile.dailyStreak).toBe(1);
  });

  it('creates, joins, syncs, copies invite link, and leaves Friends Squad Board via SquadBoardBar', async () => {
    expect(normalizeSquadCode(' k9x-2m ')).toBe('K9X2M');
    expect(getOrCreateSquadSessionId(window)).toMatch(/^sq_/);
    expect(buildSquadInviteUrl('K9X2M', '/')).toBe('https://games.rajchandra.me/?squad=K9X2M');

    window.history.replaceState({}, '', '/?squad=ab12cd');
    expect(captureSquadFromUrl(window)?.code).toBe('AB12CD');
    leaveActiveSquad(window);
    expect(readActiveSquad(window)).toBeNull();
    window.history.replaceState({}, '', '/');

    const fetchMock = vi.fn(async (url, opts) => {
      if (String(url).endsWith('/two-minute-break/squads') && opts?.method === 'POST') {
        return {
          ok: true,
          json: async () => ({
            error: false,
            data: {
              code: 'CREW42',
              name: 'Lab Crew',
              memberCount: 1,
              members: [{ rank: 1, label: 'Raj', isYou: true, squadPoints: 1200 }],
            },
          }),
        };
      }
      if (String(url).includes('/two-minute-break/squads/CREW42/scores')) {
        return {
          ok: true,
          json: async () => ({
            error: false,
            data: {
              improved: true,
              squad: {
                code: 'CREW42',
                name: 'Lab Crew',
                memberCount: 1,
                members: [{ rank: 1, label: 'Raj', isYou: true, squadPoints: 1500 }],
              },
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          error: false,
          data: {
            code: 'CREW42',
            name: 'Lab Crew',
            memberCount: 2,
            members: [
              { rank: 1, label: 'Raj', isYou: true, squadPoints: 1500 },
              { rank: 2, label: 'Anjali', isYou: false, squadPoints: 1100 },
            ],
          },
        }),
      };
    });
    vi.stubGlobal('fetch', fetchMock);
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });

    render(<SquadBoardBar invitePath="/" playerName="Raj" />);
    fireEvent.click(screen.getByTestId('squad-toggle-btn'));
    fireEvent.change(screen.getByTestId('squad-name-input'), { target: { value: 'Lab Crew' } });
    fireEvent.click(screen.getByTestId('squad-create-submit-btn'));

    await waitFor(() => {
      expect(screen.getByTestId('squad-board-bar')).toHaveTextContent('Lab Crew · CREW42');
    });

    fireEvent.click(screen.getByTestId('squad-copy-invite-btn'));
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
        'https://games.rajchandra.me/?squad=CREW42'
      );
    });

    const synced = await syncActiveSquadScore({ gameId: 'cube-runner-3d', score: 1500 }, window);
    expect(synced?.code).toBe('CREW42');

    fireEvent.click(screen.getByTestId('squad-leave-btn'));
    expect(readActiveSquad(window)).toBeNull();

    // Test Join flow
    fireEvent.click(screen.getByTestId('squad-toggle-btn'));
    fireEvent.change(screen.getByTestId('squad-join-code-input'), { target: { value: 'crew42' } });
    fireEvent.click(screen.getByTestId('squad-join-submit-btn'));
    await waitFor(() => {
      expect(fetchRemoteSquad).toBeDefined();
      expect(createRemoteSquad).toBeDefined();
      expect(screen.getByTestId('squad-standings-list')).toHaveTextContent('Anjali');
    });
  });
});
