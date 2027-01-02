import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, Crown, LogOut, Plus, Users } from 'lucide-react';
import {
  buildSquadInviteUrl,
  captureSquadFromUrl,
  createRemoteSquad,
  fetchRemoteSquad,
  leaveActiveSquad,
  normalizeSquadCode,
  saveActiveSquad,
} from '../services/squads.js';
import { playClickSound } from '../services/sound.js';

export function SquadBoardBar({ invitePath = '/', playerName = '', compact = false }) {
  const [activeSquad, setActiveSquad] = useState(() => captureSquadFromUrl());
  const [remoteBoard, setRemoteBoard] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [squadNameInput, setSquadNameInput] = useState('');
  const [nicknameInput, setNicknameInput] = useState(
    () => activeSquad?.playerName || playerName || ''
  );
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');

  const refreshBoard = useCallback(async (code) => {
    if (!code) return;
    const data = await fetchRemoteSquad(code);
    if (data) {
      setRemoteBoard(data);
    }
  }, []);

  useEffect(() => {
    if (activeSquad?.code) {
      refreshBoard(activeSquad.code);
    } else {
      setRemoteBoard(null);
    }
  }, [activeSquad?.code, refreshBoard]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (busy) return;
    playClickSound();
    setBusy(true);
    setStatusMsg('');
    try {
      const created = await createRemoteSquad({
        name: squadNameInput.trim() || 'Break Squad',
        playerName: nicknameInput.trim() || playerName || '',
      });
      const saved = saveActiveSquad({
        code: created.code,
        name: created.name,
        playerName: nicknameInput.trim() || playerName || '',
      });
      setActiveSquad(saved);
      setRemoteBoard(created);
      setExpanded(true);
    } catch (err) {
      setStatusMsg(err?.message || 'Unable to start squad right now');
    } finally {
      setBusy(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    const clean = normalizeSquadCode(joinCodeInput);
    if (!clean || busy) return;
    playClickSound();
    setBusy(true);
    setStatusMsg('');
    try {
      const board = await fetchRemoteSquad(clean);
      if (!board) {
        setStatusMsg('Squad code not found');
      } else {
        const saved = saveActiveSquad({
          code: board.code,
          name: board.name,
          playerName: nicknameInput.trim() || playerName || '',
        });
        setActiveSquad(saved);
        setRemoteBoard(board);
        setJoinCodeInput('');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyInvite = async () => {
    if (!activeSquad?.code) return;
    playClickSound();
    const url = buildSquadInviteUrl(activeSquad.code, invitePath);
    try {
      await navigator?.clipboard?.writeText?.(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setStatusMsg(url);
    }
  };

  const handleLeave = () => {
    playClickSound();
    leaveActiveSquad();
    setActiveSquad(null);
    setRemoteBoard(null);
    setExpanded(false);
  };

  const youRow = remoteBoard?.members?.find((m) => m.isYou) || null;

  return (
    <div
      data-testid="squad-board-bar"
      className={
        compact
          ? 'rounded-2xl border border-[#986BFF]/35 bg-[#111B3D]/90 px-3.5 py-2.5 text-left text-[#F7F9FF]'
          : 'gh-card rounded-2xl p-3.5 sm:p-4'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={
              compact
                ? 'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#00E5FF]/15 text-[#00E5FF]'
                : 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#72C9EC]/30 text-[#183B5B] dark:bg-[#2A537A] dark:text-[#CBEAF9]'
            }
          >
            <Users className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div
              className={`font-display text-sm font-bold leading-tight truncate ${
                compact ? 'text-[#F7F9FF]' : 'text-[var(--gh-ink)]'
              }`}
            >
              {activeSquad
                ? `${remoteBoard?.name || activeSquad.name} · ${activeSquad.code}`
                : 'Friends Squad Board'}
            </div>
            <div
              className={`text-[11px] truncate ${
                compact ? 'text-[#A8B3CE]' : 'text-[var(--gh-muted)]'
              }`}
            >
              {activeSquad
                ? youRow
                  ? `Ranked #${youRow.rank} of ${remoteBoard?.memberCount || 1} · ${youRow.squadPoints.toLocaleString()} pts`
                  : `${remoteBoard?.memberCount || 1} in squad · scores sync automatically`
                : 'Private group-chat scoreboard · zero sign-up needed'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {activeSquad && (
            <button
              type="button"
              data-testid="squad-copy-invite-btn"
              onClick={handleCopyInvite}
              className={
                compact
                  ? 'inline-flex h-8 items-center gap-1 rounded-full border border-[#00E5FF]/50 bg-[#00E5FF]/15 px-3 text-xs font-bold text-[#7AF4FF]'
                  : 'gh-btn-secondary h-8 px-3 text-xs font-bold'
              }
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Invite'}</span>
            </button>
          )}
          <button
            type="button"
            data-testid="squad-toggle-btn"
            onClick={() => {
              playClickSound();
              setExpanded((v) => !v);
            }}
            className={
              compact
                ? 'inline-flex h-8 items-center gap-1 rounded-full border border-white/20 bg-white/10 px-3 text-xs font-semibold text-[#F7F9FF]'
                : 'gh-btn-secondary h-8 px-3 text-xs font-bold'
            }
          >
            <span>{expanded ? 'Hide' : activeSquad ? 'Standings' : 'Start or Join'}</span>
          </button>
        </div>
      </div>

      {expanded && (
        <div className="mt-3 space-y-2.5 border-t border-black/10 dark:border-white/10 pt-3">
          {activeSquad ? (
            <>
              {Array.isArray(remoteBoard?.members) && remoteBoard.members.length > 0 ? (
                <div data-testid="squad-standings-list" className="space-y-1.5">
                  {remoteBoard.members.slice(0, 8).map((m) => (
                    <div
                      key={`${m.rank}-${m.label}`}
                      className={`flex items-center justify-between gap-2 rounded-xl px-2.5 py-1.5 text-xs ${
                        m.isYou
                          ? 'bg-[#FFC943]/20 font-bold'
                          : compact
                            ? 'bg-white/5'
                            : 'bg-[var(--gh-surface-alt)]/60'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                        {m.rank === 1 ? (
                          <Crown className="h-3.5 w-3.5 shrink-0 text-[#FFC943]" />
                        ) : (
                          <span className="w-3.5 text-center font-mono opacity-70">#{m.rank}</span>
                        )}
                        <span className="truncate">
                          {m.label}
                          {m.isYou ? ' (You)' : ''}
                        </span>
                      </span>
                      <span className="font-mono tabular-nums shrink-0">
                        {m.squadPoints.toLocaleString()} pts
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs opacity-75">
                  Finish any game to post the opening score on this squad board.
                </p>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[11px] opacity-70">30-day active room · share link in group chat</span>
                <button
                  type="button"
                  data-testid="squad-leave-btn"
                  onClick={handleLeave}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-500 hover:underline"
                >
                  <LogOut className="h-3 w-3" />
                  <span>Leave</span>
                </button>
              </div>
            </>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <form onSubmit={handleCreate} className="space-y-1.5">
                <div className="text-[11px] font-bold opacity-80">Create Friends Squad</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    data-testid="squad-name-input"
                    value={squadNameInput}
                    onChange={(e) => setSquadNameInput(e.target.value)}
                    placeholder="Squad name (e.g. Lab Crew)"
                    maxLength={24}
                    className="min-w-0 flex-1 rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    data-testid="squad-nickname-input"
                    value={nicknameInput}
                    onChange={(e) => setNicknameInput(e.target.value)}
                    placeholder="Your first name"
                    maxLength={14}
                    className="w-28 rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-1.5 text-xs"
                  />
                </div>
                <button
                  type="submit"
                  data-testid="squad-create-submit-btn"
                  disabled={busy}
                  className="gh-btn-primary h-8 w-full px-3 text-xs"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create &amp; Get Link</span>
                </button>
              </form>

              <form onSubmit={handleJoin} className="space-y-1.5">
                <div className="text-[11px] font-bold opacity-80">Have a Squad Code?</div>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    data-testid="squad-join-code-input"
                    value={joinCodeInput}
                    onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                    placeholder="Enter 6-letter code"
                    maxLength={10}
                    className="min-w-0 flex-1 rounded-xl border border-black/15 dark:border-white/15 bg-transparent px-2.5 py-1.5 font-mono text-xs uppercase"
                  />
                  <button
                    type="submit"
                    data-testid="squad-join-submit-btn"
                    disabled={busy || !normalizeSquadCode(joinCodeInput)}
                    className="gh-btn-secondary h-8 px-3 text-xs font-bold"
                  >
                    Join
                  </button>
                </div>
              </form>
            </div>
          )}

          {statusMsg && (
            <p data-testid="squad-status-msg" className="text-[11px] text-amber-500">
              {statusMsg}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
