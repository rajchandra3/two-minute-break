import { trackEvent } from './analytics.js';

export const ACTIVE_SQUAD_STORAGE_KEY = 'gh_active_squad_v1';
export const SQUAD_SESSION_ID_KEY = 'gh_squad_session_id_v1';
const SQUAD_CODE_RE = /^[A-Z0-9]{4,10}$/;

function resolveApiBase() {
  try {
    if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) {
      return String(import.meta.env.VITE_API_URL).replace(/\/+$/, '');
    }
  } catch {
    // Fallback
  }
  return 'https://api.rajchandra.me';
}

export function getOrCreateSquadSessionId(win = typeof window !== 'undefined' ? window : null) {
  try {
    const existing = win?.localStorage?.getItem?.(SQUAD_SESSION_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    const generated = `sq_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    win?.localStorage?.setItem?.(SQUAD_SESSION_ID_KEY, generated);
    return generated;
  } catch {
    return 'sq_fallback_guest';
  }
}

export function normalizeSquadCode(raw = '') {
  if (typeof raw !== 'string') return '';
  const cleaned = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return SQUAD_CODE_RE.test(cleaned) ? cleaned : '';
}

export function readActiveSquad(win = typeof window !== 'undefined' ? window : null) {
  try {
    const raw = win?.localStorage?.getItem?.(ACTIVE_SQUAD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const code = normalizeSquadCode(parsed?.code || '');
    if (!code) return null;
    return {
      code,
      name: typeof parsed?.name === 'string' && parsed.name.trim() ? parsed.name.trim() : 'Break Squad',
      playerName: typeof parsed?.playerName === 'string' ? parsed.playerName.trim().slice(0, 16) : '',
    };
  } catch {
    return null;
  }
}

export function saveActiveSquad(
  { code, name = 'Break Squad', playerName = '' } = {},
  win = typeof window !== 'undefined' ? window : null
) {
  const cleanCode = normalizeSquadCode(code);
  if (!cleanCode) return null;
  const entry = {
    code: cleanCode,
    name: typeof name === 'string' && name.trim() ? name.trim().slice(0, 28) : 'Break Squad',
    playerName: typeof playerName === 'string' ? playerName.trim().slice(0, 16) : '',
  };
  try {
    win?.localStorage?.setItem?.(ACTIVE_SQUAD_STORAGE_KEY, JSON.stringify(entry));
  } catch {
    // Ignore storage errors
  }
  return entry;
}

export function leaveActiveSquad(win = typeof window !== 'undefined' ? window : null) {
  try {
    win?.localStorage?.removeItem?.(ACTIVE_SQUAD_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function captureSquadFromUrl(win = typeof window !== 'undefined' ? window : null) {
  if (!win?.location) return readActiveSquad(win);
  try {
    const params = new URLSearchParams(win.location.search || '');
    const code = normalizeSquadCode(params.get('squad') || '');
    if (!code) return readActiveSquad(win);
    const prev = readActiveSquad(win);
    const next = saveActiveSquad(
      {
        code,
        name: prev?.code === code ? prev.name : 'Friends Squad',
        playerName: prev?.playerName || '',
      },
      win
    );
    if (!prev || prev.code !== code) {
      trackEvent('squad_joined', { source: 'url_invite' }, { win });
    }
    return next;
  } catch {
    return readActiveSquad(win);
  }
}

export function buildSquadInviteUrl(code, path = '/') {
  const cleanCode = normalizeSquadCode(code);
  const cleanPath = typeof path === 'string' && path.startsWith('/') ? path : '/';
  if (!cleanCode) return `https://games.rajchandra.me${cleanPath}`;
  const sep = cleanPath.includes('?') ? '&' : '?';
  return `https://games.rajchandra.me${cleanPath}${sep}squad=${cleanCode}`;
}

export async function createRemoteSquad(
  { name = 'Break Squad', playerName = '' } = {},
  win = typeof window !== 'undefined' ? window : null
) {
  const sessionId = getOrCreateSquadSessionId(win);
  const res = await fetch(`${resolveApiBase()}/two-minute-break/squads`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, playerName, sessionId }),
  });
  const json = await res.json();
  if (!res.ok || json?.error || !json?.data?.code) {
    throw new Error(json?.message || 'Could not create squad board');
  }
  saveActiveSquad({ code: json.data.code, name: json.data.name, playerName }, win);
  trackEvent('squad_created', { member_count: json.data.memberCount || 1 }, { win });
  return json.data;
}

export async function fetchRemoteSquad(
  code,
  win = typeof window !== 'undefined' ? window : null
) {
  const cleanCode = normalizeSquadCode(code);
  if (!cleanCode) return null;
  const sessionId = getOrCreateSquadSessionId(win);
  try {
    const res = await fetch(
      `${resolveApiBase()}/two-minute-break/squads/${cleanCode}?sessionId=${encodeURIComponent(sessionId)}`,
      {
        method: 'GET',
        credentials: 'include',
      }
    );
    if (!res?.ok) return null;
    const json = await res.json();
    if (json?.error || !json?.data) {
      return null;
    }
    const prev = readActiveSquad(win);
    if (prev?.code === cleanCode && json.data.name) {
      saveActiveSquad({ code: cleanCode, name: json.data.name, playerName: prev.playerName }, win);
    }
    return json.data;
  } catch {
    return null;
  }
}

export async function syncActiveSquadScore(
  { gameId, score, playerName = '' } = {},
  win = typeof window !== 'undefined' ? window : null
) {
  const active = readActiveSquad(win);
  if (!active?.code || !gameId) return null;
  const numeric = Math.round(Number(score) || 0);
  if (!Number.isFinite(numeric) || numeric <= 0) return null;
  const sessionId = getOrCreateSquadSessionId(win);
  try {
    const res = await fetch(`${resolveApiBase()}/two-minute-break/squads/${active.code}/scores`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        gameId,
        score: numeric,
        playerName: playerName || active.playerName || '',
        sessionId,
      }),
    });
    if (!res?.ok) return null;
    const json = await res.json();
    if (json?.data?.improved) {
      trackEvent('squad_score_synced', { game_id: gameId }, { win });
    }
    return json?.data?.squad || null;
  } catch {
    return null;
  }
}
