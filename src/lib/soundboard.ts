export interface SoundboardSound {
  id: string;
  label: string;
  emoji: string;
  color: string;
}

export const SOUNDBOARD_SOUNDS: SoundboardSound[] = [
  { id: 'airhorn', label: 'بوق احتفال', emoji: '📣', color: 'from-amber-500/25 to-orange-500/15 text-amber-200 ring-amber-400/30' },
  { id: 'applause', label: 'تصفيق', emoji: '👏', color: 'from-emerald-500/25 to-teal-500/15 text-emerald-200 ring-emerald-400/30' },
  { id: 'levelup', label: 'ليفل أب', emoji: '🚀', color: 'from-indigo-500/25 to-violet-500/15 text-indigo-200 ring-indigo-400/30' },
  { id: 'drumroll', label: 'طبول', emoji: '🥁', color: 'from-rose-500/25 to-pink-500/15 text-rose-200 ring-rose-400/30' },
  { id: 'bell', label: 'جرس', emoji: '🔔', color: 'from-sky-500/25 to-cyan-500/15 text-sky-200 ring-sky-400/30' },
  { id: 'pop', label: 'فقاعة لطيفة', emoji: '✨', color: 'from-fuchsia-500/25 to-purple-500/15 text-fuchsia-200 ring-fuchsia-400/30' },
  { id: 'fail', label: 'خطأ كوميدي', emoji: '😅', color: 'from-red-500/25 to-orange-500/15 text-red-200 ring-red-400/30' },
  { id: 'giggle', label: 'نغمة ضحك', emoji: '😄', color: 'from-yellow-500/25 to-amber-500/15 text-yellow-200 ring-yellow-400/30' },
];

export function getSoundboardMeta(soundId: string): SoundboardSound | undefined {
  return SOUNDBOARD_SOUNDS.find((s) => s.id === soundId);
}

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function playNoiseBurst(
  ctx: AudioContext,
  startOffset: number,
  duration: number,
  gainPeak: number,
  filterFreq = 1800
) {
  const sampleRate = ctx.sampleRate;
  const frames = Math.max(1, Math.floor(sampleRate * duration));
  const buffer = ctx.createBuffer(1, frames, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames);
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  filter.Q.value = 1.1;

  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;
  gain.gain.setValueAtTime(Math.max(0.001, gainPeak), now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start(now);
}

export function playSoundboardEffect(soundId: string, volumePercent = 75): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const vol = Math.max(0, Math.min(1, volumePercent / 100)) * 0.4;
  if (vol <= 0.001) return;

  switch (soundId) {
    case 'airhorn':
      playTone(ctx, 440, 0, 0.55, vol * 0.65, 'sawtooth', 432);
      playTone(ctx, 554, 0, 0.55, vol * 0.45, 'sawtooth', 548);
      playTone(ctx, 659, 0, 0.55, vol * 0.35, 'sawtooth', 652);
      playTone(ctx, 440, 0.62, 0.14, vol * 0.55, 'sawtooth');
      playTone(ctx, 554, 0.62, 0.14, vol * 0.35, 'sawtooth');
      break;
    case 'applause':
      for (let i = 0; i < 12; i++) {
        playNoiseBurst(
          ctx,
          i * 0.065 + Math.random() * 0.025,
          0.075,
          vol * (0.45 + Math.random() * 0.45),
          1400 + Math.random() * 900
        );
      }
      break;
    case 'levelup':
      playTone(ctx, 523.25, 0, 0.12, vol * 0.7, 'triangle');
      playTone(ctx, 659.25, 0.1, 0.12, vol * 0.7, 'triangle');
      playTone(ctx, 783.99, 0.2, 0.14, vol * 0.75, 'triangle');
      playTone(ctx, 1046.5, 0.32, 0.38, vol * 0.85, 'triangle');
      break;
    case 'drumroll':
      for (let i = 0; i < 14; i++) {
        playNoiseBurst(ctx, i * 0.048, 0.055, vol * (0.35 + i * 0.045), 260 + i * 18);
      }
      playTone(ctx, 130, 0.72, 0.28, vol * 0.9, 'sine', 70);
      playNoiseBurst(ctx, 0.72, 0.35, vol * 0.6, 3200);
      break;
    case 'bell':
      playTone(ctx, 880, 0, 0.55, vol * 0.7, 'sine');
      playTone(ctx, 1760, 0, 0.38, vol * 0.32, 'sine');
      playTone(ctx, 1318.5, 0.03, 0.42, vol * 0.25, 'sine');
      break;
    case 'pop':
      playTone(ctx, 360, 0, 0.09, vol * 0.75, 'sine', 960);
      playTone(ctx, 720, 0.08, 0.14, vol * 0.55, 'triangle', 1280);
      break;
    case 'fail':
      playTone(ctx, 311.13, 0, 0.22, vol * 0.65, 'sawtooth', 298);
      playTone(ctx, 293.66, 0.24, 0.22, vol * 0.65, 'sawtooth', 280);
      playTone(ctx, 277.18, 0.48, 0.22, vol * 0.65, 'sawtooth', 262);
      playTone(ctx, 261.63, 0.72, 0.55, vol * 0.7, 'sawtooth', 195);
      break;
    case 'giggle':
      playTone(ctx, 560, 0, 0.09, vol * 0.65, 'sine', 740);
      playTone(ctx, 640, 0.12, 0.09, vol * 0.65, 'sine', 840);
      playTone(ctx, 700, 0.24, 0.11, vol * 0.65, 'sine', 940);
      playTone(ctx, 620, 0.38, 0.16, vol * 0.6, 'sine', 860);
      break;
    default:
      playTone(ctx, 520, 0, 0.16, vol * 0.6, 'sine', 660);
      break;
  }
}

// ==================== Per-User Voice Volume Persistence ====================

const PEER_VOLUMES_KEY = 'majlis_peer_volumes_v1';

export function loadPeerVolumes(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(PEER_VOLUMES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed || {})) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        clean[k] = Math.max(0, Math.min(100, Math.round(v)));
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function savePeerVolume(peerUid: string, volume: number): Record<string, number> {
  const next = loadPeerVolumes();
  next[peerUid] = Math.max(0, Math.min(100, Math.round(volume)));
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(PEER_VOLUMES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}

// ==================== Daily Login Streak Helpers ====================

export const DAILY_STREAK_REWARDS = [25, 35, 45, 55, 70, 85, 100] as const;

export interface DailyStreakState {
  streakDay: number; // 1..7 for the next claimable or current day
  claimedToday: boolean;
  lastClaimDate: string | null;
  todayReward: number;
}

function getDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getYesterdayKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getDateKey(d);
}

function streakStorageKey(uid: string): string {
  return `majlis_daily_streak_v1_${uid}`;
}

export function getDailyStreakState(uid: string): DailyStreakState {
  const today = getDateKey(new Date());
  const yesterday = getYesterdayKey();
  if (typeof window === 'undefined' || !uid) {
    return {
      streakDay: 1,
      claimedToday: false,
      lastClaimDate: null,
      todayReward: DAILY_STREAK_REWARDS[0],
    };
  }
  try {
    const raw = window.localStorage.getItem(streakStorageKey(uid));
    if (!raw) {
      return {
        streakDay: 1,
        claimedToday: false,
        lastClaimDate: null,
        todayReward: DAILY_STREAK_REWARDS[0],
      };
    }
    const parsed = JSON.parse(raw) as { lastClaimDate?: string; streakDay?: number };
    const last = typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate : null;
    const prevDay =
      typeof parsed.streakDay === 'number' && parsed.streakDay >= 1 && parsed.streakDay <= 7
        ? Math.floor(parsed.streakDay)
        : 1;

    if (last === today) {
      return {
        streakDay: prevDay,
        claimedToday: true,
        lastClaimDate: last,
        todayReward: DAILY_STREAK_REWARDS[prevDay - 1],
      };
    }

    const nextDay = last === yesterday ? (prevDay >= 7 ? 1 : prevDay + 1) : 1;
    return {
      streakDay: nextDay,
      claimedToday: false,
      lastClaimDate: last,
      todayReward: DAILY_STREAK_REWARDS[nextDay - 1],
    };
  } catch {
    return {
      streakDay: 1,
      claimedToday: false,
      lastClaimDate: null,
      todayReward: DAILY_STREAK_REWARDS[0],
    };
  }
}

export function claimDailyStreak(uid: string): { coins: number; streakDay: number } {
  const state = getDailyStreakState(uid);
  if (state.claimedToday) {
    return { coins: 0, streakDay: state.streakDay };
  }
  const today = getDateKey(new Date());
  if (typeof window !== 'undefined' && uid) {
    try {
      window.localStorage.setItem(
        streakStorageKey(uid),
        JSON.stringify({ lastClaimDate: today, streakDay: state.streakDay })
      );
    } catch {
      // Ignore storage quota errors
    }
  }
  return { coins: state.todayReward, streakDay: state.streakDay };
}
