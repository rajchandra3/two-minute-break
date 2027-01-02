import React from 'react';
import { Crown, Film, Home, RotateCcw, TrendingUp, Trophy } from 'lucide-react';
import { GameIdentityMark } from './GameIdentityMark.jsx';
import { getLevelProgress, readStudyBreakProfile } from '../services/studyBreakProfile.js';

export function PostGameResultCard({
  gameId = '',
  gameTitle = '',
  headline = 'Great Run',
  headlineTestId = '',
  subheadline = '',
  subheadlineTestId = '',
  scoreLabel = 'Your Score',
  score = 0,
  scoreValueTestId = '',
  scoreUnit = 'pts',
  personalBest = null,
  bestLabel = 'Personal Best',
  bestUnit = undefined,
  isNewBest = false,
  newBestTestId = '',
  newBestLabel = 'New personal best',
  highlights = [],
  xpEarned = null,
  playAgainLabel = 'Play Again',
  playAgainTestId = 'postgame-play-again-btn',
  onPlayAgain = null,
  primaryAction = null,
  onRevive = null,
  reviveTestId = 'postgame-revive-btn',
  reviveLabel = 'Continue Run',
  extraActions = null,
  showBackToGames = true,
  backHref = '/',
  onExitFullscreen = null,
  exitFullscreenLabel = 'Game Page',
  exitFullscreenTestId = 'postgame-exit-fullscreen-btn',
  variant = 'adaptive', // 'adaptive' | 'dark'
  testId = 'postgame-result-card',
  role = undefined,
  className = '',
  children = null,
}) {
  const localProfile = readStudyBreakProfile();
  const levelProgress = getLevelProgress(localProfile?.xp || 0);
  const formattedScore = typeof score === 'number' ? score.toLocaleString() : String(score);
  const resolvedBest =
    personalBest !== null && personalBest !== undefined
      ? typeof personalBest === 'number'
        ? personalBest.toLocaleString()
        : String(personalBest)
      : null;
  const resolvedBestUnit = bestUnit !== undefined ? bestUnit : scoreUnit;
  const isDark = variant === 'dark';

  const statItems = [
    ...(resolvedBest !== null
      ? [
          {
            key: '__personal_best__',
            label: bestLabel,
            value: resolvedBestUnit ? `${resolvedBest} ${resolvedBestUnit}` : resolvedBest,
            isBest: true,
          },
        ]
      : []),
    ...(Array.isArray(highlights) ? highlights.map((h) => ({ ...h, key: h.label })) : []),
  ];
  const hasOddStats = statItems.length % 2 === 1;

  const secondaryActionCount =
    (primaryAction && onPlayAgain ? 1 : 0) +
    (extraActions ? 1 : 0) +
    (onExitFullscreen ? 1 : 0) +
    (showBackToGames ? 1 : 0);

  return (
    <div
      data-testid={testId}
      role={role}
      className={
        isDark
          ? `relative w-full max-w-[388px] max-h-[calc(100dvh-4.5rem)] overflow-y-auto rounded-[24px] border border-[#986BFF]/45 bg-gradient-to-b from-[#16204A]/95 to-[#0B122E]/95 p-4 sm:p-5 text-center text-[#F7F9FF] shadow-[0_0_36px_rgba(0,229,255,0.16),0_22px_54px_rgba(3,7,20,0.8)] space-y-3 ${className}`.trim()
          : `gh-card relative w-full max-w-[400px] max-h-[calc(100dvh-4.5rem)] overflow-y-auto p-4 sm:p-5 text-center space-y-3 dark:border-[#986BFF]/40 dark:bg-gradient-to-b dark:from-[#16204A]/95 dark:to-[#0D1433]/95 dark:shadow-[0_22px_54px_rgba(3,7,20,0.78)] ${className}`.trim()
      }
    >
      {/* Golden Trophy + Bespoke Game Identity Emblem */}
      <div className="relative mx-auto flex h-12 w-36 items-center justify-center gap-2.5">
        <span aria-hidden="true" className="absolute left-3 top-1 h-2 w-2 rounded-full bg-[#72C9EC]" />
        <span aria-hidden="true" className="absolute right-3 top-2 h-2 w-2 rounded-full bg-[#F97316]" />
        <span aria-hidden="true" className="absolute left-4 bottom-1 h-1.5 w-3 -rotate-12 rounded-full bg-[#A9DCC4]" />
        <span aria-hidden="true" className="absolute right-2 bottom-1.5 h-2 w-2 rounded-full bg-[#FFC943]" />
        {gameId && <GameIdentityMark gameId={gameId} variant="mark" size={34} />}
        <span className="inline-flex h-11 w-11 p-2.5 items-center justify-center rounded-2xl bg-gradient-to-b from-[#FFE680] to-[#FFC943] text-[#182B49] border border-[#E5A91A] shadow-[0_6px_16px_rgba(245,174,15,0.34)]">
          <Trophy className="h-5 w-5" aria-hidden="true" />
        </span>
      </div>

      {/* Headline & Game Identity */}
      <div className="space-y-0.5">
        <h2
          data-testid={headlineTestId || undefined}
          style={{ textWrap: 'balance' }}
          className={`font-display text-xl sm:text-[26px] font-bold leading-tight ${
            isDark ? 'text-[#F7F9FF]' : 'text-paper-ink dark:text-[#F7F9FF]'
          }`}
        >
          {headline}
        </h2>
        {gameTitle && (
          <p className={`text-xs ${isDark ? 'text-[#A8B3CE]' : 'text-paper-muted dark:text-[#A8B3CE]'}`}>
            You played{' '}
            <span className={`font-bold ${isDark ? 'text-[#F7F9FF]' : 'text-paper-ink dark:text-[#F7F9FF]'}`}>
              {gameTitle}
            </span>
          </p>
        )}
        {subheadline && (
          <p
            data-testid={subheadlineTestId || undefined}
            className={`text-[11px] sm:text-xs ${isDark ? 'text-[#A8B3CE]' : 'text-paper-muted dark:text-[#A8B3CE]'}`}
          >
            {subheadline}
          </p>
        )}
      </div>

      {/* Full-Width Score Hero (matches Prism Rush layout) */}
      <div
        className={
          isDark
            ? 'w-full rounded-2xl border border-[#986BFF]/50 bg-gradient-to-b from-[#2B1E63]/90 to-[#191542]/95 px-4 py-3 flex flex-col items-center justify-center gap-0.5 shadow-[0_0_24px_rgba(152,107,255,0.2)]'
            : 'w-full rounded-2xl border border-[#F6DF9F] dark:border-[#986BFF]/45 bg-[#FFF6D6] dark:bg-gradient-to-b dark:from-[#281E5D]/90 dark:to-[#18153E]/95 px-4 py-3 flex flex-col items-center justify-center gap-0.5'
        }
      >
        <span
          className={`text-[11px] font-bold tracking-wide ${
            isDark ? 'text-[#FFC928]' : 'text-[#975A16] dark:text-[#FFC928]'
          }`}
        >
          {scoreLabel}
        </span>
        <div className="flex items-baseline justify-center gap-1">
          <span
            data-testid={scoreValueTestId || undefined}
            className={`font-display text-3xl sm:text-4xl font-bold tabular-nums leading-none ${
              isDark ? 'text-[#F7F9FF]' : 'text-[#182B49] dark:text-[#F7F9FF]'
            }`}
          >
            {formattedScore}
          </span>
          {scoreUnit && (
            <span
              className={`font-mono text-xs font-semibold ${
                isDark ? 'text-[#CBD5E1]' : 'text-[#744210] dark:text-[#CBD5E1]'
              }`}
            >
              {scoreUnit}
            </span>
          )}
        </div>
        {isNewBest && (
          <span
            data-testid={newBestTestId || 'postgame-new-best'}
            className="mt-1 inline-flex items-center gap-1 rounded-full bg-[#22C55E] px-2.5 py-0.5 text-[10px] font-bold text-white shadow-sm"
          >
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
            <span>{newBestLabel}</span>
          </span>
        )}
      </div>

      {/* Unified 2-Column Stat Grid (Personal Best + Game-Specific Highlights) */}
      {statItems.length > 0 && (
        <div className="grid grid-cols-2 gap-2 text-left">
          {statItems.map((item, idx) => {
            const isFullWidthTail = hasOddStats && idx === statItems.length - 1;
            const cardBase = isDark
              ? 'min-w-0 rounded-2xl border border-[#986BFF]/30 bg-[#111B3D]/90 px-3.5 py-2'
              : 'min-w-0 rounded-2xl border border-paper-border dark:border-[#986BFF]/30 bg-paper-surface/75 dark:bg-[#111B3D]/90 px-3.5 py-2';
            return (
              <div
                key={item.key}
                data-testid={item.testId || undefined}
                className={`${cardBase} ${
                  isFullWidthTail ? 'col-span-2 flex items-center justify-between gap-2' : 'flex flex-col justify-center'
                }`}
              >
                <div
                  data-testid={item.labelTestId || undefined}
                  className={`inline-flex items-center gap-1 text-[11px] font-semibold truncate ${
                    isDark ? 'text-[#A8B3CE]' : 'text-paper-muted dark:text-[#A8B3CE]'
                  }`}
                >
                  {item.isBest && <Crown className="h-3.5 w-3.5 shrink-0 text-[#FFC943]" aria-hidden="true" />}
                  <span className="truncate">{item.label}</span>
                </div>
                <div
                  data-testid={item.valueTestId || undefined}
                  className={`font-display text-sm sm:text-base font-bold tabular-nums truncate ${
                    isDark ? 'text-[#F7F9FF]' : 'text-paper-ink dark:text-[#F7F9FF]'
                  }`}
                >
                  {item.value}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Optional Game-Specific Custom Detail Slot (e.g., 3-star rating, reflex benchmark bar) */}
      {children}

      {/* Real Level XP Progression Bar */}
      <div
        className={
          isDark
            ? 'rounded-2xl border border-[#986BFF]/30 bg-[#111B3D]/90 px-3.5 py-2 space-y-1 text-left'
            : 'rounded-2xl border border-paper-border/80 dark:border-[#986BFF]/30 bg-paper-surface/70 dark:bg-[#111B3D]/90 px-3.5 py-2 space-y-1 text-left'
        }
      >
        <div className="flex items-center justify-between text-[11px]">
          <span
            className={`font-display font-bold ${
              isDark ? 'text-[#F7F9FF]' : 'text-paper-ink dark:text-[#F7F9FF]'
            }`}
          >
            Level {levelProgress.level}
          </span>
          <span
            className={`font-mono tabular-nums ${
              isDark ? 'text-[#A8B3CE]' : 'text-paper-muted dark:text-[#A8B3CE]'
            }`}
          >
            {xpEarned !== null && Number(xpEarned) > 0 ? `+${xpEarned} XP · ` : ''}
            {levelProgress.currentLevelXp} / {levelProgress.nextLevelXp} XP
          </span>
        </div>
        <progress
          aria-label="Level XP progress"
          value={levelProgress.currentLevelXp}
          max={levelProgress.nextLevelXp}
          className="gh-xp-progress block h-2 w-full"
        />
      </div>

      {/* Standardized Actions (matches Prism Rush hierarchy: Revive -> Play Again -> 2-col Share / Back) */}
      <div className="space-y-2.5 pt-0.5">
        {onRevive && (
          <button
            type="button"
            data-testid={reviveTestId}
            onClick={onRevive}
            className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border-2 border-[#7AF4FF]/80 bg-gradient-to-b from-[#00E5FF] to-[#00B8D4] px-6 py-2.5 font-display text-sm sm:text-base font-bold text-[#080F27] shadow-[0_3px_0_#007C91,0_8px_22px_rgba(0,229,255,0.34)] transition-transform duration-150 hover:brightness-105 active:translate-y-0.5"
          >
            <Film className="h-4 w-4 stroke-[2.4]" aria-hidden="true" />
            <span>{reviveLabel}</span>
          </button>
        )}

        {primaryAction ? (
          <div className="flex w-full items-center justify-center [&>*]:w-full">
            {primaryAction}
          </div>
        ) : onPlayAgain ? (
          <button
            type="button"
            data-testid={playAgainTestId}
            onClick={onPlayAgain}
            className="gh-btn-primary min-h-[48px] w-full px-6 py-2.5 text-sm sm:text-base"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{playAgainLabel}</span>
          </button>
        ) : null}

        {secondaryActionCount > 0 && (
          <div
            className={
              secondaryActionCount === 2
                ? 'grid grid-cols-2 gap-2.5 [&>*]:w-full [&_button]:w-full [&_button]:justify-center [&_button]:min-h-[42px]'
                : 'flex flex-wrap items-center justify-center gap-2'
            }
          >
            {primaryAction && onPlayAgain && (
              <button
                type="button"
                data-testid={playAgainTestId}
                onClick={onPlayAgain}
                className={
                  isDark
                    ? 'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#986BFF]/40 bg-[#121A3D]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F7F9FF] transition-colors hover:border-[#00E5FF]/55 hover:bg-[#1A2554]'
                    : 'gh-btn-secondary min-h-[42px] px-3.5 py-1.5 text-xs font-bold'
                }
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{playAgainLabel}</span>
              </button>
            )}
            {extraActions}
            {onExitFullscreen && (
              <button
                type="button"
                data-testid={exitFullscreenTestId}
                onClick={onExitFullscreen}
                className={
                  isDark
                    ? 'inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#986BFF]/40 bg-[#121A3D]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F7F9FF] transition-colors hover:border-[#00E5FF]/55 hover:bg-[#1A2554]'
                    : 'gh-btn-secondary min-h-[42px] px-3.5 py-1.5 text-xs font-bold'
                }
              >
                <span>{exitFullscreenLabel}</span>
              </button>
            )}
            {showBackToGames && (
              <a
                href={backHref}
                data-testid="postgame-back-to-games-link"
                className={
                  isDark
                    ? 'inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-full border border-[#986BFF]/40 bg-[#121A3D]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F7F9FF] transition-colors hover:border-[#00E5FF]/55 hover:bg-[#1A2554]'
                    : 'gh-btn-secondary min-h-[42px] w-full px-3.5 py-1.5 text-xs font-bold'
                }
              >
                <Home className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Games</span>
              </a>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
