import { getEffectiveScooterStats, getScooter, SCOOTERS, type ScooterId, type ScooterPaint } from '../data/scooters';

export type PhoneTheme = 'dark' | 'light';
export type PhoneWallpaperId =
  | 'titanium'
  | 'ultramarine'
  | 'desert'
  | 'emerald'
  | 'sunset'
  | 'cyber';

export interface PhoneWallpaper {
  id: PhoneWallpaperId;
  name: string;
  gradient: string;
  preview: string;
}

export const PHONE_WALLPAPERS: PhoneWallpaper[] = [
  {
    id: 'titanium',
    name: 'Natural Titanium',
    gradient:
      'radial-gradient(120% 70% at 80% 10%, rgba(148,163,184,0.28) 0%, transparent 55%), radial-gradient(90% 80% at 15% 85%, rgba(71,85,105,0.35) 0%, transparent 60%), linear-gradient(170deg, #1b1f27 0%, #0e1116 58%, #07080b 100%)',
    preview: 'linear-gradient(145deg, #64748b, #11161f)',
  },
  {
    id: 'ultramarine',
    name: 'Ультрамарин 16',
    gradient:
      'radial-gradient(100% 70% at 75% 18%, rgba(79,70,229,0.75) 0%, transparent 58%), radial-gradient(95% 70% at 20% 72%, rgba(37,99,235,0.55) 0%, transparent 60%), linear-gradient(175deg, #0b163b 0%, #09102b 55%, #050814 100%)',
    preview: 'linear-gradient(145deg, #4f46e5, #091433)',
  },
  {
    id: 'desert',
    name: 'Desert Titanium',
    gradient:
      'radial-gradient(105% 75% at 25% 18%, rgba(217,119,6,0.55) 0%, transparent 55%), radial-gradient(85% 65% at 82% 76%, rgba(180,83,9,0.38) 0%, transparent 58%), linear-gradient(170deg, #271811 0%, #170e09 55%, #0c0806 100%)',
    preview: 'linear-gradient(145deg, #d97706, #29180d)',
  },
  {
    id: 'emerald',
    name: 'Изумруд',
    gradient:
      'radial-gradient(105% 75% at 72% 20%, rgba(16,185,129,0.48) 0%, transparent 55%), radial-gradient(85% 65% at 20% 78%, rgba(5,150,105,0.35) 0%, transparent 58%), linear-gradient(170deg, #0b261e 0%, #071713 55%, #040b09 100%)',
    preview: 'linear-gradient(145deg, #10b981, #063024)',
  },
  {
    id: 'sunset',
    name: 'Закат',
    gradient:
      'radial-gradient(110% 75% at 50% 16%, rgba(249,115,22,0.6) 0%, transparent 55%), radial-gradient(90% 70% at 20% 78%, rgba(190,18,60,0.45) 0%, transparent 58%), linear-gradient(175deg, #2b0f1b 0%, #190913 55%, #0b0509 100%)',
    preview: 'linear-gradient(145deg, #f97316, #6b112f)',
  },
  {
    id: 'cyber',
    name: 'Полночь',
    gradient:
      'radial-gradient(100% 70% at 24% 22%, rgba(14,165,233,0.42) 0%, transparent 55%), radial-gradient(90% 70% at 80% 75%, rgba(99,102,241,0.38) 0%, transparent 58%), linear-gradient(175deg, #0c1222 0%, #080b14 60%, #040509 100%)',
    preview: 'linear-gradient(145deg, #0ea5e9, #1e1b4b)',
  },
];

export type AvatarPoseId = 'chill' | 'stunt' | 'salute' | 'one_knee' | 'sit_chill';
export type AvatarSceneId = 'prospekt' | 'neon_garage' | 'waterfront' | 'stunt_spot';

export const AVATAR_POSES: { id: AvatarPoseId; name: string }[] = [
  { id: 'chill', name: 'На стиле' },
  { id: 'stunt', name: 'Хайп' },
  { id: 'salute', name: 'Салют' },
  { id: 'one_knee', name: 'На колене' },
  { id: 'sit_chill', name: 'Присел' },
];

export const AVATAR_SCENES: { id: AvatarSceneId; name: string }[] = [
  { id: 'prospekt', name: 'Проспект' },
  { id: 'neon_garage', name: 'Неон-гараж' },
  { id: 'waterfront', name: 'Набережная' },
  { id: 'stunt_spot', name: 'Стант-спот' },
];

export interface PhoneSettings {
  theme: PhoneTheme;
  brightness: number; // 55..100
  wallpaper: PhoneWallpaperId;
  simBattery: number; // fallback simulated battery % (12..100)
  charging: boolean;
  avatarPose: AvatarPoseId;
  avatarScene: AvatarSceneId;
}

const PHONE_SETTINGS_KEY = 'bs_phone_settings_v1';

export function loadPhoneSettings(): PhoneSettings {
  try {
    const raw = localStorage.getItem(PHONE_SETTINGS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<PhoneSettings>;
      return {
        theme: p.theme === 'light' ? 'light' : 'dark',
        brightness:
          typeof p.brightness === 'number' && Number.isFinite(p.brightness)
            ? Math.max(55, Math.min(100, Math.round(p.brightness)))
            : 100,
        wallpaper: PHONE_WALLPAPERS.some((w) => w.id === p.wallpaper)
          ? (p.wallpaper as PhoneWallpaperId)
          : 'ultramarine',
        simBattery:
          typeof p.simBattery === 'number' && Number.isFinite(p.simBattery)
            ? Math.max(5, Math.min(100, Math.round(p.simBattery)))
            : 86,
        charging: Boolean(p.charging),
        avatarPose: AVATAR_POSES.some((pose) => pose.id === p.avatarPose)
          ? (p.avatarPose as AvatarPoseId)
          : 'chill',
        avatarScene: AVATAR_SCENES.some((scene) => scene.id === p.avatarScene)
          ? (p.avatarScene as AvatarSceneId)
          : 'prospekt',
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    theme: 'dark',
    brightness: 100,
    wallpaper: 'ultramarine',
    simBattery: 86,
    charging: false,
    avatarPose: 'chill',
    avatarScene: 'prospekt',
  };
}

export function savePhoneSettings(settings: PhoneSettings) {
  try {
    localStorage.setItem(PHONE_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage write errors
  }
}

export function getGovSellPrice(scooterId: ScooterId, hasVesc: boolean, hasSecondMotor: boolean): number {
  if (scooterId === 'c3') return 0;
  const s = getScooter(scooterId);
  const baseValue = s.caseOnly ? 320000 : s.donatePrice && s.price <= 0 ? s.donatePrice * 12 : s.price;
  const upgradeBonus = (hasVesc ? Math.round(baseValue * 0.14) : 0) + (hasSecondMotor ? Math.round(baseValue * 0.14) : 0);
  return Math.max(1000, Math.round((baseValue * 0.65 + upgradeBonus) / 100) * 100);
}

// ── Missions / Tasks ("Задания") ──
export type MissionId =
  | 'bank_1k'
  | 'dist_150'
  | 'single_2500'
  | 'stunt_5'
  | 'flamingo_1'
  | 'speed_100'
  | 'market_1';

export interface MissionDef {
  id: MissionId;
  title: string;
  desc: string;
  target: number;
  reward: number;
  unit?: string;
}

export const MISSIONS: MissionDef[] = [
  {
    id: 'bank_1k',
    title: 'Копилка стантера',
    desc: 'Заработай 1 000 блексов на вилли',
    target: 1000,
    reward: 1500,
    unit: '🪙',
  },
  {
    id: 'dist_150',
    title: 'На заднем до горизонта',
    desc: 'Проедь 150 м за один баланс на заднем',
    target: 150,
    reward: 3200,
    unit: 'м',
  },
  {
    id: 'single_2500',
    title: 'Жирный заезд',
    desc: 'Сними 2 500 блексов с одного вилли',
    target: 2500,
    reward: 5000,
    unit: '🪙',
  },
  {
    id: 'stunt_5',
    title: 'Уличный стиль',
    desc: 'Сделай 5 проездов с трюком (рука, колено, рулевая)',
    target: 5,
    reward: 3500,
    unit: 'раз',
  },
  {
    id: 'flamingo_1',
    title: 'Фламинго на сидении',
    desc: 'Сделай вилли стоя двумя ногами на сидении питбайка',
    target: 1,
    reward: 4500,
    unit: 'раз',
  },
  {
    id: 'speed_100',
    title: 'Сотка на спидометре',
    desc: 'Разгонись минимум до 100 км/ч',
    target: 100,
    reward: 6000,
    unit: 'км/ч',
  },
  {
    id: 'market_1',
    title: 'Мастер сделок',
    desc: 'Продай в госс или обменяй транспорт в Трейде',
    target: 1,
    reward: 7500,
    unit: 'сд.',
  },
];

export interface MissionProgressMap {
  progress: Record<MissionId, number>;
  claimed: Record<MissionId, boolean>;
}

const MISSIONS_KEY = 'bs_phone_missions_v1';

export function getEmptyMissions(): MissionProgressMap {
  return {
    progress: {
      bank_1k: 0,
      dist_150: 0,
      single_2500: 0,
      stunt_5: 0,
      flamingo_1: 0,
      speed_100: 0,
      market_1: 0,
    },
    claimed: {
      bank_1k: false,
      dist_150: false,
      single_2500: false,
      stunt_5: false,
      flamingo_1: false,
      speed_100: false,
      market_1: false,
    },
  };
}

export function loadMissionProgress(): MissionProgressMap {
  try {
    const raw = localStorage.getItem(MISSIONS_KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<MissionProgressMap>;
      const base = getEmptyMissions();
      for (const m of MISSIONS) {
        if (typeof p.progress?.[m.id] === 'number') {
          base.progress[m.id] = Math.max(0, Math.floor(p.progress[m.id]!));
        }
        if (typeof p.claimed?.[m.id] === 'boolean') {
          base.claimed[m.id] = Boolean(p.claimed[m.id]);
        }
      }
      return base;
    }
  } catch {
    // Ignore storage read errors
  }
  return getEmptyMissions();
}

export function saveMissionProgress(map: MissionProgressMap) {
  try {
    localStorage.setItem(MISSIONS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors
  }
}

// ── Trade Helpers ("Трейд") ──
export function getScooterMarketValue(id: ScooterId): number {
  const s = getScooter(id);
  if (id === 'c3') return 3000;
  if (s.caseOnly) return 520000;
  if (s.donatePrice && s.price <= 0) return s.donatePrice * 12;
  return s.price;
}

export interface OfflineTradeOffer {
  id: string;
  traderName: string;
  wantScooterId: ScooterId;
  coinDiff: number; // positive = player pays coins, negative = player receives coins
  note: string;
}

export function generateTradeOffers(giveScooterId: ScooterId, owned: ScooterId[]): OfflineTradeOffer[] {
  const giveVal = getScooterMarketValue(giveScooterId);
  const candidates = SCOOTERS.filter(
    (s) => s.id !== 'c3' && s.id !== giveScooterId && !s.donatePrice && !s.caseOnly
  );
  const sorted = [...candidates].sort((a, b) => {
    const aUnowned = owned.includes(a.id) ? 1 : 0;
    const bUnowned = owned.includes(b.id) ? 1 : 0;
    if (aUnowned !== bUnowned) return aUnowned - bUnowned;
    return Math.abs(getScooterMarketValue(a.id) - giveVal) - Math.abs(getScooterMarketValue(b.id) - giveVal);
  });

  const traders = ['Руслан Трейдер', 'Вова Скутер', 'Костя Стантер', 'Алик Брокер'];
  return sorted.slice(0, 4).map((target, idx) => {
    const targetVal = getScooterMarketValue(target.id);
    const rawDiff = targetVal - giveVal;
    const coinDiff = Math.round((rawDiff * 0.95) / 100) * 100;
    return {
      id: `tr_${giveScooterId}_${target.id}`,
      traderName: traders[idx % traders.length],
      wantScooterId: target.id,
      coinDiff,
      note:
        coinDiff > 0
          ? `Апгрейд на ${target.name} с твоей доплатой`
          : coinDiff < 0
            ? `Меняю ${target.name} + доплачу тебе блексы`
            : `Ровный ключ-в-ключ обмен на ${target.name}`,
    };
  });
}
