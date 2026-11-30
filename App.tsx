import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ShoppingBag,
  Play,
  Pause,
  Home,
  RotateCcw,
  ArrowLeft,
  Shield,
  Settings,
  Settings2,
  Shirt,
  Package,
  Coins,
  ArrowLeftRight,
  Sun,
  Moon,
  UserX,
  Volume2,
  VolumeX,
  User,
} from 'lucide-react';
import { GameCanvas, type GameMode } from './components/GameCanvas';
import { HelmetIcon } from './components/HelmetIcon';
import { HelmetMenu } from './components/HelmetMenu';
import { OutfitModal } from './components/OutfitModal';
import { OfflineIndicator } from './components/OfflineIndicator';
import { SettingsModal } from './components/SettingsModal';
import { TransferModal, type TransferTab } from './components/TransferModal';
import { PromoModal } from './components/PromoModal';
import { AuthModal } from './components/AuthModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { CaseModal, SCOOTER_CASE_PRICE } from './components/CaseModal';
import { DonateModal } from './components/DonateModal';
import { PaintModal, ScooterThumb } from './components/PaintModal';
import { ControlTutorialOverlay } from './components/ControlTutorialOverlay';
import { PhoneOverlay } from './components/PhoneOverlay';
import { RiderAvatarStage } from './components/RiderAvatarStage';
import {
  getEmptyMissions,
  loadMissionProgress,
  loadPhoneSettings,
  saveMissionProgress,
  savePhoneSettings,
  type MissionId,
  type MissionProgressMap,
  type PhoneSettings,
} from './utils/phoneData';
import {
  acceptTradeOffer,
  buyDonateScooterServer,
  declineTradeOffer,
  fetchMe,
  fetchServerLiveFeed,
  fetchTrades,
  getCachedLiveFeed,
  getPersistentVisitorId,
  getScooterDiscountInfo,
  getStoredToken,
  getStoredUser,
  hasDeviceRegistered,
  pingPresenceHeartbeat,
  runGlobalClientWipeOnce,
  syncProfile,
  type AuthUser,
  type KickNotice,
  type P2PTradeOffer,
  type ServerDiscountItem,
  type ServerEventItem,
  type SyncSavePayload,
  type TradePlayerSummary,
} from './utils/accountApi';
import { consumeIncomingUrlAction } from './utils/transfers';
import {
  getEffectiveScooterStats,
  getScooter,
  getScooterAkb,
  getScooterBlackoffPrice,
  getScooterEquippedAkb,
  getScooterEquippedVesc,
  getScooterLight,
  getScooterOwnedAkbs,
  getScooterOwnedVescs,
  getScooterUnderglow,
  getScooterVesc,
  getSecondMotorPrice,
  SCOOTERS,
  VALID_AKB_IDS,
  VALID_LIGHT_IDS,
  VALID_UNDERGLOW_IDS,
  VALID_VESC_IDS,
  type AkbId,
  type LightId,
  type ScooterAkbMap,
  type ScooterId,
  type ScooterPaint,
  type ScooterPaintMap,
  type ScooterVescMap,
  type UnderglowId,
  type VescId,
} from './data/scooters';
import {
  FREE_HELMET_IDS,
  getHelmet,
  HELMETS,
  HELMET_DUPLICATE_REFUND,
  HELMET_SPIN_COST,
  type HelmetId,
  type MotocrossHelmet,
} from './data/helmets';
import { getOutfit, OUTFITS, type OutfitId, type RiderGearSet } from './data/outfits';
import {
  MAPS,
  WEATHERS,
  loadMapId,
  loadTimeOfDay,
  loadWeatherId,
  saveMapId,
  saveTimeOfDay,
  saveWeatherId,
  type MapId,
  type TimeOfDay,
  type WeatherId,
} from './data/maps';
import { sound } from './utils/sound';

interface SaveState {
  coins: number;
  blackoff: number;
  bestRun: number;
  own: ScooterId[];
  cur: ScooterId;
  helmets: HelmetId[];
  curH: HelmetId;
  outfits: OutfitId[];
  curO: OutfitId;
  vip: boolean;
  paints?: ScooterPaintMap;
  lights: LightId[];
  curLight: LightId;
  underglows: UnderglowId[];
  curUnderglow: UnderglowId;
  scooterAkbs: ScooterAkbMap;
  scooterVescs: ScooterVescMap;
  vesc: ScooterId[];
  motors: ScooterId[];
}

const STORAGE_KEY = 'ss';
const VALID_SCOOTERS: ScooterId[] = SCOOTERS.map((s) => s.id);
const VALID_HELMETS: HelmetId[] = HELMETS.map((h) => h.id);
const VALID_OUTFITS: OutfitId[] = OUTFITS.map((o) => o.id);
const FREE_OUTFITS: OutfitId[] = OUTFITS.filter((o) => o.price === 0).map((o) => o.id);

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;
const PAINT_ZONE_KEYS: (keyof ScooterPaint)[] = [
  'primary',
  'secondary',
  'swingarm',
  'deck',
  'stem',
  'bars',
];
function sanitizePaintMap(raw: unknown): ScooterPaintMap {
  if (!raw || typeof raw !== 'object') return {};
  const out: ScooterPaintMap = {};
  for (const id of VALID_SCOOTERS) {
    const entry = (raw as Record<string, unknown>)[id];
    if (!entry || typeof entry !== 'object') continue;
    const clean: ScooterPaint = {};
    let hasAny = false;
    for (const key of PAINT_ZONE_KEYS) {
      const val = (entry as Record<string, unknown>)[key];
      if (typeof val === 'string' && HEX_COLOR_RE.test(val)) {
        clean[key] = val;
        hasAny = true;
      }
    }
    if (hasAny) {
      out[id] = clean;
    }
  }
  return out;
}

function sanitizeScooterAkbs(
  rawMap: unknown,
  legacyAkbs: unknown,
  legacyCurAkb: unknown,
  curScooter: ScooterId
): ScooterAkbMap {
  const out: ScooterAkbMap = {};
  if (rawMap && typeof rawMap === 'object') {
    for (const id of VALID_SCOOTERS) {
      const entry = (rawMap as Record<string, unknown>)[id];
      if (!entry || typeof entry !== 'object') continue;
      const rawOwned = (entry as Record<string, unknown>).owned;
      const owned = Array.isArray(rawOwned)
        ? rawOwned.filter((a): a is AkbId => VALID_AKB_IDS.includes(a as AkbId))
        : (['stock'] as AkbId[]);
      if (!owned.includes('stock')) owned.unshift('stock');
      const rawCur = (entry as Record<string, unknown>).cur;
      const cur =
        typeof rawCur === 'string' &&
        VALID_AKB_IDS.includes(rawCur as AkbId) &&
        owned.includes(rawCur as AkbId)
          ? (rawCur as AkbId)
          : 'stock';
      if (owned.length > 1 || cur !== 'stock') {
        out[id] = { owned, cur };
      }
    }
    return out;
  }

  // Migrate legacy global AKB onto current scooter only so other scooters can buy AKB individually
  const legOwned = Array.isArray(legacyAkbs)
    ? legacyAkbs.filter((a): a is AkbId => VALID_AKB_IDS.includes(a as AkbId))
    : (['stock'] as AkbId[]);
  if (!legOwned.includes('stock')) legOwned.unshift('stock');
  const legCur =
    typeof legacyCurAkb === 'string' &&
    VALID_AKB_IDS.includes(legacyCurAkb as AkbId) &&
    legOwned.includes(legacyCurAkb as AkbId)
      ? (legacyCurAkb as AkbId)
      : 'stock';
  if (legOwned.length > 1 || legCur !== 'stock') {
    out[curScooter] = { owned: legOwned, cur: legCur };
  }
  return out;
}

function sanitizeScooterVescs(
  rawMap: unknown,
  legacyVescList: ScooterId[]
): ScooterVescMap {
  const out: ScooterVescMap = {};
  if (rawMap && typeof rawMap === 'object') {
    for (const id of VALID_SCOOTERS) {
      const entry = (rawMap as Record<string, unknown>)[id];
      if (!entry || typeof entry !== 'object') continue;
      const rawOwned = (entry as Record<string, unknown>).owned;
      const owned = Array.isArray(rawOwned)
        ? rawOwned.filter((v): v is VescId => VALID_VESC_IDS.includes(v as VescId))
        : (['stock'] as VescId[]);
      if (!owned.includes('stock')) owned.unshift('stock');
      const rawCur = (entry as Record<string, unknown>).cur;
      const cur =
        typeof rawCur === 'string' &&
        VALID_VESC_IDS.includes(rawCur as VescId) &&
        owned.includes(rawCur as VescId)
          ? (rawCur as VescId)
          : 'stock';
      if (owned.length > 1 || cur !== 'stock') {
        out[id] = { owned, cur };
      }
    }
  }
  for (const id of legacyVescList) {
    if (!out[id]) {
      out[id] = { owned: ['stock', 'vesc_pro'], cur: 'vesc_pro' };
    }
  }
  return out;
}

function loadState(): SaveState {
  runGlobalClientWipeOnce();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SaveState>;
      const own = Array.isArray(parsed.own)
        ? parsed.own.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id))
        : (['c3'] as ScooterId[]);
      if (!own.includes('c3')) own.unshift('c3');
      const cur =
        parsed.cur && VALID_SCOOTERS.includes(parsed.cur) && own.includes(parsed.cur)
          ? parsed.cur
          : 'c3';

      const helmets = Array.isArray(parsed.helmets)
        ? parsed.helmets.filter((id): id is HelmetId => VALID_HELMETS.includes(id))
        : ([...FREE_HELMET_IDS] as HelmetId[]);
      for (const freeH of FREE_HELMET_IDS) {
        if (!helmets.includes(freeH)) helmets.unshift(freeH);
      }
      const curH =
        parsed.curH && VALID_HELMETS.includes(parsed.curH) && helmets.includes(parsed.curH)
          ? parsed.curH
          : 'mx_start';

      const outfits = Array.isArray(parsed.outfits)
        ? parsed.outfits.filter((id): id is OutfitId => VALID_OUTFITS.includes(id))
        : ([...FREE_OUTFITS] as OutfitId[]);
      for (const freeId of FREE_OUTFITS) {
        if (!outfits.includes(freeId)) outfits.unshift(freeId);
      }
      const curO =
        parsed.curO && VALID_OUTFITS.includes(parsed.curO) && outfits.includes(parsed.curO)
          ? parsed.curO
          : 'black_stant';

      const lights = Array.isArray(parsed.lights)
        ? parsed.lights.filter((id): id is LightId => VALID_LIGHT_IDS.includes(id))
        : (['stock'] as LightId[]);
      if (!lights.includes('stock')) lights.unshift('stock');
      const curLight =
        parsed.curLight && VALID_LIGHT_IDS.includes(parsed.curLight) && lights.includes(parsed.curLight)
          ? parsed.curLight
          : 'stock';
      const underglows = Array.isArray(parsed.underglows)
        ? parsed.underglows.filter((id): id is UnderglowId => VALID_UNDERGLOW_IDS.includes(id))
        : (['default', 'off'] as UnderglowId[]);
      if (!underglows.includes('default')) underglows.unshift('default');
      if (!underglows.includes('off')) underglows.push('off');
      const curUnderglow =
        parsed.curUnderglow &&
        VALID_UNDERGLOW_IDS.includes(parsed.curUnderglow) &&
        underglows.includes(parsed.curUnderglow)
          ? parsed.curUnderglow
          : 'default';
      const parsedAny = parsed as Record<string, unknown>;
      const scooterAkbs = sanitizeScooterAkbs(
        parsedAny.scooterAkbs,
        parsedAny.akbs,
        parsedAny.curAkb,
        cur
      );
      const legacyVesc = Array.isArray(parsed.vesc)
        ? parsed.vesc.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id))
        : [];
      const scooterVescs = sanitizeScooterVescs(parsedAny.scooterVescs, legacyVesc);
      const vesc = VALID_SCOOTERS.filter(
        (id) => getScooterEquippedVesc(scooterVescs, id, legacyVesc.includes(id)) !== 'stock'
      );
      const motors = Array.isArray(parsed.motors)
        ? parsed.motors.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id))
        : [];

      return {
        coins:
          typeof parsed.coins === 'number' && Number.isFinite(parsed.coins)
            ? Math.max(0, Math.floor(parsed.coins))
            : 0,
        blackoff:
          typeof parsed.blackoff === 'number' && Number.isFinite(parsed.blackoff)
            ? Math.max(0, Math.floor(parsed.blackoff))
            : 0,
        bestRun:
          typeof parsed.bestRun === 'number' && Number.isFinite(parsed.bestRun)
            ? Math.max(0, Math.floor(parsed.bestRun))
            : 0,
        own,
        cur,
        helmets,
        curH,
        outfits,
        curO,
        vip: Boolean(parsed.vip),
        paints: sanitizePaintMap(parsed.paints),
        lights,
        curLight,
        underglows,
        curUnderglow,
        scooterAkbs,
        scooterVescs,
        vesc,
        motors,
      };
    }
  } catch {
    // Ignore storage read errors
  }
  return {
    coins: 0,
    blackoff: 0,
    bestRun: 0,
    own: ['c3'],
    cur: 'c3',
    helmets: [...FREE_HELMET_IDS],
    curH: 'mx_start',
    outfits: [...FREE_OUTFITS],
    curO: 'black_stant',
    vip: false,
    paints: {},
    lights: ['stock'],
    curLight: 'stock',
    underglows: ['default', 'off'],
    curUnderglow: 'default',
    scooterAkbs: {},
    scooterVescs: {},
    vesc: [],
    motors: [],
  };
}

function saveState(state: SaveState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage write errors
  }
}

function normalizeServerSave(raw: SyncSavePayload): SaveState {
  const own = Array.isArray(raw.own)
    ? raw.own.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id as ScooterId))
    : (['c3'] as ScooterId[]);
  if (!own.includes('c3')) own.unshift('c3');
  const cur = VALID_SCOOTERS.includes(raw.cur as ScooterId) ? (raw.cur as ScooterId) : 'c3';

  const helmets = Array.isArray(raw.helmets)
    ? raw.helmets.filter((id): id is HelmetId => VALID_HELMETS.includes(id as HelmetId))
    : ([...FREE_HELMET_IDS] as HelmetId[]);
  for (const freeH of FREE_HELMET_IDS) {
    if (!helmets.includes(freeH)) helmets.unshift(freeH);
  }
  const curH = VALID_HELMETS.includes(raw.curH as HelmetId)
    ? (raw.curH as HelmetId)
    : 'mx_start';

  const outfits = Array.isArray(raw.outfits)
    ? raw.outfits.filter((id): id is OutfitId => VALID_OUTFITS.includes(id as OutfitId))
    : ([...FREE_OUTFITS] as OutfitId[]);
  for (const freeId of FREE_OUTFITS) {
    if (!outfits.includes(freeId)) outfits.unshift(freeId);
  }
  const curO = VALID_OUTFITS.includes(raw.curO as OutfitId)
    ? (raw.curO as OutfitId)
    : 'black_stant';

  const lights = Array.isArray(raw.lights)
    ? raw.lights.filter((id): id is LightId => VALID_LIGHT_IDS.includes(id as LightId))
    : (['stock'] as LightId[]);
  if (!lights.includes('stock')) lights.unshift('stock');
  const curLight =
    raw.curLight &&
    VALID_LIGHT_IDS.includes(raw.curLight as LightId) &&
    lights.includes(raw.curLight as LightId)
      ? (raw.curLight as LightId)
      : 'stock';
  const underglows = Array.isArray(raw.underglows)
    ? raw.underglows.filter((id): id is UnderglowId =>
        VALID_UNDERGLOW_IDS.includes(id as UnderglowId)
      )
    : (['default', 'off'] as UnderglowId[]);
  if (!underglows.includes('default')) underglows.unshift('default');
  if (!underglows.includes('off')) underglows.push('off');
  const curUnderglow =
    raw.curUnderglow &&
    VALID_UNDERGLOW_IDS.includes(raw.curUnderglow as UnderglowId) &&
    underglows.includes(raw.curUnderglow as UnderglowId)
      ? (raw.curUnderglow as UnderglowId)
      : 'default';
  const scooterAkbs = sanitizeScooterAkbs(raw.scooterAkbs, raw.akbs, raw.curAkb, cur);
  const legacyVesc = Array.isArray(raw.vesc)
    ? raw.vesc.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id as ScooterId))
    : [];
  const scooterVescs = sanitizeScooterVescs(raw.scooterVescs, legacyVesc);
  const vesc = VALID_SCOOTERS.filter(
    (id) => getScooterEquippedVesc(scooterVescs, id, legacyVesc.includes(id)) !== 'stock'
  );
  const motors = Array.isArray(raw.motors)
    ? raw.motors.filter((id): id is ScooterId => VALID_SCOOTERS.includes(id as ScooterId))
    : [];

  return {
    coins:
      typeof raw.coins === 'number' && Number.isFinite(raw.coins)
        ? Math.max(0, Math.floor(raw.coins))
        : 0,
    blackoff:
      typeof raw.blackoff === 'number' && Number.isFinite(raw.blackoff)
        ? Math.max(0, Math.floor(raw.blackoff))
        : 0,
    bestRun:
      typeof raw.bestRun === 'number' && Number.isFinite(raw.bestRun)
        ? Math.max(0, Math.floor(raw.bestRun))
        : 0,
    own,
    cur,
    helmets,
    curH,
    outfits,
    curO,
    vip: Boolean(raw.vip),
    paints: sanitizePaintMap(raw.paints),
    lights,
    curLight,
    underglows,
    curUnderglow,
    scooterAkbs,
    scooterVescs,
    vesc,
    motors,
  };
}

const VISITS_KEY = 'bs_total_players';

function getCachedTotalPlayers(): number {
  try {
    const raw = localStorage.getItem(VISITS_KEY);
    const count = raw ? parseInt(raw, 10) : 0;
    if (!Number.isFinite(count) || count < 1) return 1;
    return count;
  } catch {
    return 1;
  }
}

const MUTE_STORAGE_KEY = 'bs_muted';
const TUTORIAL_SEEN_KEY = 'bs_tutorial_seen_v1';

function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function hasSeenTutorial(): boolean {
  try {
    return localStorage.getItem(TUTORIAL_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [save, setSave] = useState<SaveState>(() => loadState());
  const saveRef = useRef<SaveState>(save);
  saveRef.current = save;
  const [totalPlayers, setTotalPlayers] = useState<number>(() => getCachedTotalPlayers());
  const [pauseAvatarEdit, setPauseAvatarEdit] = useState(false);
  const [mode, setMode] = useState<GameMode>('menu');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [promoOpen, setPromoOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authInitTab, setAuthInitTab] = useState<'register' | 'login'>('register');
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [casesOpen, setCasesOpen] = useState(false);
  const [donateOpen, setDonateOpen] = useState(false);
  const [paintOpen, setPaintOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneSettings, setPhoneSettings] = useState<PhoneSettings>(() => loadPhoneSettings());
  const [missions, setMissions] = useState<MissionProgressMap>(() => loadMissionProgress());
  const [incomingTrades, setIncomingTrades] = useState<P2PTradeOffer[]>([]);
  const [outgoingTrades, setOutgoingTrades] = useState<P2PTradeOffer[]>([]);
  const [tradePlayers, setTradePlayers] = useState<TradePlayerSummary[]>([]);
  const [activeIncomingTradeModal, setActiveIncomingTradeModal] = useState<P2PTradeOffer | null>(null);
  const [dismissedTradeIds, setDismissedTradeIds] = useState<string[]>([]);
  const [tradeActionBusy, setTradeActionBusy] = useState(false);
  const [tradeActionError, setTradeActionError] = useState('');
  const [serverEvents, setServerEvents] = useState<ServerEventItem[]>(
    () => getCachedLiveFeed().events
  );
  const [serverDiscounts, setServerDiscounts] = useState<ServerDiscountItem[]>(
    () => getCachedLiveFeed().discounts
  );
  const [onlinePlayersCount, setOnlinePlayersCount] = useState(1);
  const [kickNotice, setKickNotice] = useState<KickNotice | null>(null);
  const [paused, setPaused] = useState(false);
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [mapId, setMapId] = useState<MapId>(() => loadMapId());
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(() => loadTimeOfDay());
  const [weather, setWeather] = useState<WeatherId>(() => loadWeatherId());
  const [authUser, setAuthUser] = useState<AuthUser | null>(() => getStoredUser());
  const [myRank, setMyRank] = useState<number | null>(null);
  const [adminPayLink, setAdminPayLink] = useState('');
  const [transferOpen, setTransferOpen] = useState(false);
  const [transferInitTab, setTransferInitTab] = useState<TransferTab>('send');
  const [transferPrefill, setTransferPrefill] = useState('');
  const [donateShopBusyId, setDonateShopBusyId] = useState<ScooterId | null>(null);
  const [donateShopNotice, setDonateShopNotice] = useState('');
  const [antiCheatNotice, setAntiCheatNotice] = useState('');
  const [crashOverlay, setCrashOverlay] = useState(false);
  const [lostCoins, setLostCoins] = useState(0);
  const [runTrigger, setRunTrigger] = useState(0);
  const [jumpTrigger, setJumpTrigger] = useState(0);
  const [jumpBtnPressed, setJumpBtnPressed] = useState(false);
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadMuted();
    sound.setMuted(initial);
    return initial;
  });
  const [oneHandPressed, setOneHandPressed] = useState(false);
  const [noHandsPressed, setNoHandsPressed] = useState(false);
  const [kneePressed, setKneePressed] = useState(false);
  const [stemFootPressed, setStemFootPressed] = useState(false);
  const [flamingoPressed, setFlamingoPressed] = useState(false);
  const [hornPressed, setHornPressed] = useState(false);

  const gasRef = useRef(false);
  const brakeRef = useRef(false);
  const oneHandRef = useRef(false);
  const noHandsRef = useRef(false);
  const kneeRef = useRef(false);
  const stemFootRef = useRef(false);
  const flamingoRef = useRef(false);

  // Direct DOM refs for GAS/BRAKE visual state so rapid double-taps trigger 0 React re-renders!
  const gasBtnRef = useRef<HTMLButtonElement | null>(null);
  const brakeBtnRef = useRef<HTMLButtonElement | null>(null);

  // Track active pointer IDs per control for rock-solid mobile multi-touch
  const gasPointers = useRef<Set<number>>(new Set());
  const brakePointers = useRef<Set<number>>(new Set());
  const oneHandPointers = useRef<Set<number>>(new Set());
  const hornPointers = useRef<Set<number>>(new Set());

  const buzz = useCallback((ms: number) => {
    try {
      if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
        navigator.vibrate(ms);
      }
    } catch {
      // Ignore unsupported vibration
    }
  }, []);

  const triggerJump = useCallback(() => {
    sound.unlock();
    setJumpTrigger((n) => n + 1);
    setJumpBtnPressed(true);
    window.setTimeout(() => setJumpBtnPressed(false), 180);
    buzz(18);
  }, [buzz]);

  const currentScooter = getScooter(save.cur);
  const currentScooterStats = getEffectiveScooterStats(
    currentScooter,
    getScooterEquippedVesc(save.scooterVescs, currentScooter.id, save.vesc.includes(currentScooter.id)),
    save.motors.includes(currentScooter.id),
    getScooterEquippedAkb(save.scooterAkbs, currentScooter.id)
  );
  const currentHelmet = getHelmet(save.curH);
  const currentOutfit = getOutfit(save.curO);

  useEffect(() => {
    saveState(save);
  }, [save]);

  useEffect(() => {
    savePhoneSettings(phoneSettings);
  }, [phoneSettings]);

  useEffect(() => {
    saveMissionProgress(missions);
  }, [missions]);

  useEffect(() => {
    if (!antiCheatNotice) return;
    const id = window.setTimeout(() => setAntiCheatNotice(''), 6000);
    return () => window.clearTimeout(id);
  }, [antiCheatNotice]);

  // Restore saved account session on startup
  useEffect(() => {
    let active = true;
    fetchMe().then((res) => {
      if (!active) return;
      if (res.ok) {
        setAuthUser(res.data.user);
        if (res.data.saveOverride) {
          setSave(normalizeServerSave(res.data.saveOverride));
          return;
        }
        const local = saveRef.current;
        const isFreshLocal =
          local.coins === 0 &&
          local.blackoff === 0 &&
          local.bestRun === 0 &&
          local.own.length <= 1 &&
          local.helmets.length <= 1;
        if (
          isFreshLocal &&
          (res.data.save.coins > 0 ||
            (res.data.save.blackoff ?? 0) > 0 ||
            res.data.save.own.length > 1 ||
            res.data.save.vip)
        ) {
          setSave(normalizeServerSave(res.data.save));
        } else {
          // Always pick up server-authoritative VIP grant or admin coin/blackoff adjustments
          const serverVip = Boolean(res.data.save.vip);
          const coinsOverride =
            typeof res.data.coinsOverride === 'number' ? res.data.coinsOverride : null;
          const blackoffOverride =
            typeof res.data.blackoffOverride === 'number' ? res.data.blackoffOverride : null;
          if (
            serverVip !== local.vip ||
            (coinsOverride !== null && coinsOverride !== local.coins) ||
            (blackoffOverride !== null && blackoffOverride !== local.blackoff)
          ) {
            const nextSave = {
              ...local,
              vip: serverVip,
              ...(coinsOverride !== null ? { coins: coinsOverride } : {}),
              ...(blackoffOverride !== null ? { blackoff: blackoffOverride } : {}),
            };
            setSave(nextSave);
            syncProfile(nextSave);
          } else {
            syncProfile(local);
          }
        }
      } else {
        setAuthUser(null);
        if (res.kicked) {
          setKickNotice(res.kicked);
        } else {
          const mustLock = hasDeviceRegistered();
          let skipped = false;
          try {
            skipped = sessionStorage.getItem('bs_auth_prompt_skipped') === '1';
          } catch {
            skipped = false;
          }
          if (mustLock || !skipped) {
            setAuthInitTab(mustLock ? 'login' : 'register');
            setAuthOpen(true);
          }
        }
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Unified live player & admin presence heartbeat (every 18s + tab return)
  useEffect(() => {
    let active = true;
    const tick = async () => {
      const clientId = getPersistentVisitorId();
      const res = await pingPresenceHeartbeat(clientId, currentScooter.name);
      if (active && res) {
        setOnlinePlayersCount(Math.max(1, res.onlinePlayersCount));
        if (typeof res.totalVisits === 'number' && Number.isFinite(res.totalVisits)) {
          const authoritative = Math.max(1, Math.floor(res.totalVisits));
          setTotalPlayers(authoritative);
          try {
            localStorage.setItem(VISITS_KEY, String(authoritative));
          } catch {
            // Ignore storage write errors
          }
        }
      }
    };
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        tick();
      }
    };
    tick();
    const id = window.setInterval(tick, 18_000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [authUser, currentScooter.name, settingsOpen]);

  const lastSyncedSigRef = useRef('');

  // Debounced background sync of balance & garage to Wealth Leaderboard
  useEffect(() => {
    if (!authUser) {
      lastSyncedSigRef.current = '';
      return;
    }
    const sig = `${authUser.id}|${JSON.stringify(save)}`;
    if (sig === lastSyncedSigRef.current) return;
    const timer = window.setTimeout(() => {
      const currentSnap = saveRef.current;
      const snapSig = `${authUser.id}|${JSON.stringify(currentSnap)}`;
      syncProfile(currentSnap).then((res) => {
        if (res.unauthorized) {
          setAuthUser(null);
          setMyRank(null);
          if (res.kicked) {
            setKickNotice(res.kicked);
          } else if (hasDeviceRegistered()) {
            setAuthInitTab('login');
            setAuthOpen(true);
          }
          return;
        }
        if (res.antiCheatBlocked && res.antiCheatMessage) {
          setAntiCheatNotice(res.antiCheatMessage);
        }
        if (res.ok) {
          if (res.saveOverride) {
            const normalized = normalizeServerSave(res.saveOverride);
            lastSyncedSigRef.current = `${authUser.id}|${JSON.stringify(normalized)}`;
            setSave(normalized);
            return;
          }
          const needVip = typeof res.vip === 'boolean' && res.vip !== saveRef.current.vip;
          const needCoins =
            typeof res.coinsOverride === 'number' &&
            res.coinsOverride !== Math.floor(saveRef.current.coins);
          const needBlackoff =
            typeof res.blackoffOverride === 'number' &&
            res.blackoffOverride !== Math.floor(saveRef.current.blackoff);
          if (needVip || needCoins || needBlackoff) {
            setSave((prev) => {
              const updated: SaveState = {
                ...prev,
                ...(needVip ? { vip: res.vip! } : {}),
                ...(needCoins ? { coins: Math.max(0, Math.floor(res.coinsOverride!)) } : {}),
                ...(needBlackoff
                  ? { blackoff: Math.max(0, Math.floor(res.blackoffOverride!)) }
                  : {}),
              };
              lastSyncedSigRef.current = `${authUser.id}|${JSON.stringify(updated)}`;
              return updated;
            });
          } else {
            lastSyncedSigRef.current = snapSig;
          }
        }
      });
    }, 650);
    return () => window.clearTimeout(timer);
  }, [authUser, save]);

  const applyServerSaveOverride = useCallback(
    (rawSave: SyncSavePayload) => {
      const normalized = normalizeServerSave(rawSave);
      if (authUser) {
        lastSyncedSigRef.current = `${authUser.id}|${JSON.stringify(normalized)}`;
      }
      saveRef.current = normalized;
      setSave(normalized);
    },
    [authUser]
  );

  const prevPendingOutgoingRef = useRef<Set<string>>(new Set());

  const refreshTrades = useCallback(async () => {
    if (!authUser) {
      setIncomingTrades([]);
      setOutgoingTrades([]);
      setTradePlayers([]);
      return;
    }
    const res = await fetchTrades();
    if (!res.ok) return;

    const prevPending = prevPendingOutgoingRef.current;
    const justAccepted = res.data.outgoing.some(
      (t) => t.status === 'accepted' && prevPending.has(t.id)
    );
    prevPendingOutgoingRef.current = new Set(
      res.data.outgoing.filter((t) => t.status === 'pending').map((t) => t.id)
    );

    setIncomingTrades(res.data.incoming);
    setOutgoingTrades(res.data.outgoing);
    setTradePlayers(res.data.players);

    if (justAccepted) {
      const meRes = await fetchMe();
      if (meRes.ok && meRes.data.saveOverride) {
        applyServerSaveOverride(meRes.data.saveOverride);
      }
    }
  }, [authUser, applyServerSaveOverride]);

  useEffect(() => {
    if (!authUser) {
      setIncomingTrades([]);
      setOutgoingTrades([]);
      setTradePlayers([]);
      setActiveIncomingTradeModal(null);
      return;
    }
    void refreshTrades();
    const id = window.setInterval(() => {
      void refreshTrades();
    }, 5000);
    return () => window.clearInterval(id);
  }, [authUser, refreshTrades]);

  const refreshLiveFeed = useCallback(async () => {
    const res = await fetchServerLiveFeed();
    if (res.ok) {
      setServerEvents(res.data.events);
      setServerDiscounts(res.data.discounts);
    }
  }, []);

  useEffect(() => {
    void refreshLiveFeed();
    const onVisible = () => {
      if (document.visibilityState === 'visible') {
        void refreshLiveFeed();
      }
    };
    const id = window.setInterval(() => {
      void refreshLiveFeed();
    }, 20_000);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [refreshLiveFeed]);

  // Automatically open fullscreen incoming trade modal when a trade arrives
  useEffect(() => {
    if (activeIncomingTradeModal) {
      const stillPending = incomingTrades.find((t) => t.id === activeIncomingTradeModal.id);
      if (!stillPending) {
        setActiveIncomingTradeModal(null);
        setTradeActionError('');
      }
      return;
    }
    const next = incomingTrades.find((t) => !dismissedTradeIds.includes(t.id));
    if (next) {
      setTradeActionError('');
      setActiveIncomingTradeModal(next);
    }
  }, [incomingTrades, dismissedTradeIds, activeIncomingTradeModal]);

  const handleAcceptIncomingTrade = useCallback(
    async (trade: P2PTradeOffer) => {
      setTradeActionBusy(true);
      setTradeActionError('');
      const res = await acceptTradeOffer(trade.id);
      setTradeActionBusy(false);
      if (!res.ok) {
        setTradeActionError(res.error);
        return;
      }
      sound.playBuy();
      if (res.data.saveOverride) {
        applyServerSaveOverride(res.data.saveOverride);
      }
      setMissions((prev) => ({
        ...prev,
        progress: { ...prev.progress, market_1: prev.progress.market_1 + 1 },
      }));
      setIncomingTrades((prev) => prev.filter((t) => t.id !== trade.id));
      setActiveIncomingTradeModal(null);
      void refreshTrades();
    },
    [applyServerSaveOverride, refreshTrades]
  );

  const handleDeclineIncomingTrade = useCallback(
    async (trade: P2PTradeOffer) => {
      setTradeActionBusy(true);
      setTradeActionError('');
      const res = await declineTradeOffer(trade.id);
      setTradeActionBusy(false);
      if (!res.ok) {
        setTradeActionError(res.error);
        return;
      }
      sound.playTick();
      setIncomingTrades((prev) => prev.filter((t) => t.id !== trade.id));
      setActiveIncomingTradeModal(null);
      void refreshTrades();
    },
    [refreshTrades]
  );

  // Auto-open offline transfer screen when launched via a friend/bot link (?pay=... or ?claim=...)
  useEffect(() => {
    const incoming = consumeIncomingUrlAction();
    if (incoming) {
      if (incoming.tab === 'send') {
        setAdminPayLink(incoming.prefillInput);
        setSettingsOpen(true);
      } else {
        setTransferInitTab('receive');
        setTransferPrefill(incoming.prefillInput);
        setTransferOpen(true);
      }
    }
  }, []);

  const setGas = useCallback((active: boolean) => {
    gasRef.current = active;
    if (gasBtnRef.current) {
      gasBtnRef.current.dataset.pressed = active ? '1' : '0';
    }
  }, []);

  const setBrake = useCallback((active: boolean) => {
    brakeRef.current = active;
    if (brakeBtnRef.current) {
      brakeBtnRef.current.dataset.pressed = active ? '1' : '0';
    }
  }, []);

  const setOneHand = useCallback((active: boolean) => {
    oneHandRef.current = active;
    setOneHandPressed(active);
    if (active && noHandsRef.current) {
      noHandsRef.current = false;
      setNoHandsPressed(false);
    }
  }, []);

  const setNoHands = useCallback((active: boolean) => {
    noHandsRef.current = active;
    setNoHandsPressed(active);
    if (active && oneHandRef.current) {
      oneHandRef.current = false;
      setOneHandPressed(false);
    }
  }, []);

  const handleAutoReleaseNoHands = useCallback(() => {
    setNoHands(false);
  }, [setNoHands]);

  const setKnee = useCallback((active: boolean) => {
    kneeRef.current = active;
    setKneePressed(active);
    if (active) {
      if (stemFootRef.current) {
        stemFootRef.current = false;
        setStemFootPressed(false);
      }
      if (flamingoRef.current) {
        flamingoRef.current = false;
        setFlamingoPressed(false);
      }
    }
  }, []);

  const setStemFoot = useCallback((active: boolean) => {
    stemFootRef.current = active;
    setStemFootPressed(active);
    if (active) {
      if (kneeRef.current) {
        kneeRef.current = false;
        setKneePressed(false);
      }
      if (flamingoRef.current) {
        flamingoRef.current = false;
        setFlamingoPressed(false);
      }
    }
  }, []);

  const setFlamingo = useCallback((active: boolean) => {
    const isSeated = Boolean(getScooter(saveRef.current.cur).seated);
    const next = isSeated && active;
    flamingoRef.current = next;
    setFlamingoPressed(next);
    if (next) {
      if (kneeRef.current) {
        kneeRef.current = false;
        setKneePressed(false);
      }
      if (stemFootRef.current) {
        stemFootRef.current = false;
        setStemFootPressed(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!currentScooter.seated && (flamingoRef.current || flamingoPressed)) {
      flamingoRef.current = false;
      setFlamingoPressed(false);
    }
  }, [currentScooter.seated, flamingoPressed]);

  const setHorn = useCallback((active: boolean) => {
    setHornPressed(active);
    if (active) {
      sound.unlock();
      sound.startHorn();
    } else {
      sound.stopHorn();
    }
  }, []);

  const clearAllControls = useCallback(() => {
    gasPointers.current.clear();
    brakePointers.current.clear();
    oneHandPointers.current.clear();
    hornPointers.current.clear();
    setGas(false);
    setBrake(false);
    setOneHand(false);
    setNoHands(false);
    setKnee(false);
    setStemFoot(false);
    setFlamingo(false);
    setHorn(false);
  }, [setGas, setBrake, setOneHand, setNoHands, setKnee, setStemFoot, setFlamingo, setHorn]);

  const bindTouchControl = useCallback(
    (
      pointersRef: React.MutableRefObject<Set<number>>,
      setter: (active: boolean) => void
    ) => ({
      onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        sound.unlock();
        if (pointersRef.current.size > 3) {
          pointersRef.current.clear();
        }
        pointersRef.current.add(e.pointerId);
        setter(true);
      },
      onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
        e.preventDefault();
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size === 0) setter(false);
      },
      onPointerCancel: (e: React.PointerEvent<HTMLButtonElement>) => {
        pointersRef.current.delete(e.pointerId);
        if (pointersRef.current.size === 0) setter(false);
      },
      onPointerLeave: (e: React.PointerEvent<HTMLButtonElement>) => {
        if (e.pointerType === 'mouse' && pointersRef.current.has(e.pointerId)) {
          pointersRef.current.delete(e.pointerId);
          if (pointersRef.current.size === 0) setter(false);
        }
      },
      onDoubleClick: (e: React.MouseEvent) => e.preventDefault(),
      onDragStart: (e: React.DragEvent) => e.preventDefault(),
      onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    }),
    []
  );

  // Global pointer-release safety net so GAS/BRAKE never stay stuck on rapid double-tap or mobile OS gesture interruptions
  useEffect(() => {
    const releasePointerId = (e: PointerEvent) => {
      if (gasPointers.current.delete(e.pointerId) && gasPointers.current.size === 0) {
        setGas(false);
      }
      if (brakePointers.current.delete(e.pointerId) && brakePointers.current.size === 0) {
        setBrake(false);
      }
      if (oneHandPointers.current.delete(e.pointerId) && oneHandPointers.current.size === 0) {
        setOneHand(false);
      }
      if (hornPointers.current.delete(e.pointerId) && hornPointers.current.size === 0) {
        setHorn(false);
      }
    };
    window.addEventListener('pointerup', releasePointerId, { passive: true });
    window.addEventListener('pointercancel', releasePointerId, { passive: true });
    return () => {
      window.removeEventListener('pointerup', releasePointerId);
      window.removeEventListener('pointercancel', releasePointerId);
    };
  }, [setGas, setBrake, setOneHand, setHorn]);

  const closeAllOverlays = useCallback(() => {
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setTutorialOpen(false);
    setPaused(false);
    setCrashOverlay(false);
  }, []);

  const pauseGame = useCallback(() => {
    clearAllControls();
    setPaused(true);
  }, [clearAllControls]);

  const resumeGame = useCallback(() => {
    sound.unlock();
    clearAllControls();
    setPaused(false);
  }, [clearAllControls]);

  const openSettings = useCallback(() => {
    clearAllControls();
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setTransferOpen(false);
    setTutorialOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setCrashOverlay(false);
    setSettingsOpen(true);
  }, [clearAllControls]);

  const openPromo = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setTransferOpen(false);
    setTutorialOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setCrashOverlay(false);
    setPromoOpen(true);
  }, [clearAllControls]);

  const closeTutorial = useCallback(() => {
    try {
      localStorage.setItem(TUTORIAL_SEEN_KEY, '1');
    } catch {
      // Ignore storage write errors
    }
    setTutorialOpen(false);
  }, []);

  const openTutorial = useCallback(() => {
    clearAllControls();
    setTutorialOpen(true);
  }, [clearAllControls]);

  const startGame = useCallback(() => {
    sound.unlock();
    clearAllControls();
    closeAllOverlays();
    setLostCoins(0);
    setRunTrigger((n) => n + 1);
    setMode('play');
    if (!hasSeenTutorial()) {
      setTutorialOpen(true);
    }
  }, [clearAllControls, closeAllOverlays]);

  const openMenu = useCallback(() => {
    clearAllControls();
    closeAllOverlays();
    setAdminPayLink('');
    setMode('menu');
  }, [clearAllControls, closeAllOverlays]);

  const openShop = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setMode('shop');
    void refreshLiveFeed();
  }, [clearAllControls, refreshLiveFeed]);

  const openCases = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setCasesOpen(true);
  }, [clearAllControls]);

  const openDonate = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setDonateOpen(true);
  }, [clearAllControls]);

  const openPaint = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setPaintOpen(true);
  }, [clearAllControls]);

  const openPhone = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setTransferOpen(false);
    setTutorialOpen(false);
    setCrashOverlay(false);
    if (mode === 'play') {
      setPaused(true);
    }
    setPhoneOpen(true);
    void refreshLiveFeed();
  }, [clearAllControls, mode, refreshLiveFeed]);

  const openHelmets = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setMode('helmets');
  }, [clearAllControls]);

  const openOutfits = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferOpen(false);
    setCrashOverlay(false);
    setMode('outfits');
  }, [clearAllControls]);

  const openTransfers = useCallback((tab: TransferTab = 'receive', prefill = '') => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setAuthOpen(false);
    setLeaderboardOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setTransferInitTab(tab);
    setTransferPrefill(prefill);
    setTransferOpen(true);
  }, [clearAllControls]);

  const openAuth = useCallback(
    (tab: 'register' | 'login' = 'register') => {
      clearAllControls();
      setSettingsOpen(false);
      setPromoOpen(false);
      setTransferOpen(false);
      setLeaderboardOpen(false);
      setCasesOpen(false);
      setDonateOpen(false);
      setPaintOpen(false);
      setPhoneOpen(false);
      setAuthInitTab(tab);
      setAuthOpen(true);
    },
    [clearAllControls]
  );

  const openLeaderboard = useCallback(() => {
    clearAllControls();
    setSettingsOpen(false);
    setPromoOpen(false);
    setTransferOpen(false);
    setAuthOpen(false);
    setCasesOpen(false);
    setDonateOpen(false);
    setPaintOpen(false);
    setPhoneOpen(false);
    setLeaderboardOpen(true);
    if (authUser) {
      void syncProfile(saveRef.current);
    }
  }, [clearAllControls, authUser]);

  const handleAuthSuccess = useCallback(
    (
      user: AuthUser,
      serverSave: SyncSavePayload,
      isNewRegistration: boolean,
      leaderboardRank?: number
    ) => {
      setAuthUser(user);
      if (typeof leaderboardRank === 'number' && leaderboardRank >= 1) {
        setMyRank(leaderboardRank);
      }
      if (!isNewRegistration) {
        setSave(normalizeServerSave(serverSave));
      }
    },
    []
  );

  const handleFullResetSelf = useCallback(() => {
    setSave({
      coins: 0,
      blackoff: 0,
      bestRun: 0,
      own: ['c3'],
      cur: 'c3',
      helmets: [...FREE_HELMET_IDS],
      curH: 'mx_start',
      outfits: [...FREE_OUTFITS],
      curO: 'black_stant',
      vip: false,
      paints: {},
      lights: ['stock'],
      curLight: 'stock',
      underglows: ['default', 'off'],
      curUnderglow: 'default',
      scooterAkbs: {},
      scooterVescs: {},
      vesc: [],
      motors: [],
    });
  }, []);

  const handleLogout = useCallback(() => {
    setAuthUser(null);
    setMyRank(null);
    handleFullResetSelf();
    setSettingsOpen(false);
    setPhoneOpen(false);
    setLeaderboardOpen(false);
    setDonateOpen(false);
    setMode('menu');
    if (hasDeviceRegistered()) {
      setAuthInitTab('login');
      setAuthOpen(true);
    }
  }, [handleFullResetSelf]);

  const handleBankCoins = useCallback(
    (amount: number) => {
      setSave((prev) => ({ ...prev, coins: prev.coins + amount }));
      buzz(16);
    },
    [buzz]
  );

  const handleRemoveCoins = useCallback((amount: number) => {
    const clean = Math.max(0, Math.floor(amount));
    if (!Number.isFinite(clean) || clean <= 0) return;
    setSave((prev) => ({ ...prev, coins: Math.max(0, prev.coins - clean) }));
  }, []);

  const handleResetCoins = useCallback(() => {
    setSave((prev) => ({ ...prev, coins: 0 }));
  }, []);

  const handleSetCoins = useCallback((amount: number) => {
    const clean = Math.max(0, Math.floor(amount));
    if (!Number.isFinite(clean)) return;
    setSave((prev) => ({ ...prev, coins: clean }));
  }, []);

  const handleAddBlackoff = useCallback(
    (amount: number) => {
      const clean = Math.max(0, Math.floor(amount));
      if (!Number.isFinite(clean) || clean <= 0) return;
      setSave((prev) => ({ ...prev, blackoff: Math.min(100_000_000, prev.blackoff + clean) }));
      buzz(16);
    },
    [buzz]
  );

  const handleRemoveBlackoff = useCallback((amount: number) => {
    const clean = Math.max(0, Math.floor(amount));
    if (!Number.isFinite(clean) || clean <= 0) return;
    setSave((prev) => ({ ...prev, blackoff: Math.max(0, prev.blackoff - clean) }));
  }, []);

  const handleResetBlackoff = useCallback(() => {
    setSave((prev) => ({ ...prev, blackoff: 0 }));
  }, []);

  const handleSetBlackoff = useCallback((amount: number) => {
    const clean = Math.min(100_000_000, Math.max(0, Math.floor(amount)));
    if (!Number.isFinite(clean)) return;
    setSave((prev) => ({ ...prev, blackoff: clean }));
  }, []);

  const handleDeleteAccount = useCallback(() => {
    handleLogout();
    handleFullResetSelf();
  }, [handleLogout, handleFullResetSelf]);

  const handleSetSelfVip = useCallback((vip: boolean) => {
    setSave((prev) => ({ ...prev, vip: Boolean(vip) }));
  }, []);

  const handleSetPaint = useCallback((scooterId: ScooterId, paint: ScooterPaint | null) => {
    setSave((prev) => {
      const nextPaints: ScooterPaintMap = { ...(prev.paints ?? {}) };
      const hasAny = Boolean(
        paint &&
          (paint.primary ||
            paint.secondary ||
            paint.swingarm ||
            paint.deck ||
            paint.stem ||
            paint.bars)
      );
      if (!paint || !hasAny) {
        delete nextPaints[scooterId];
      } else {
        nextPaints[scooterId] = paint;
      }
      return { ...prev, paints: nextPaints };
    });
  }, []);

  const handleSelectLight = useCallback((id: LightId) => {
    setSave((prev) => {
      if (id !== 'stock' && !prev.lights.includes(id)) return prev;
      return { ...prev, curLight: id };
    });
  }, []);

  const handleBuyLight = useCallback((id: LightId) => {
    const spec = getScooterLight(id);
    setSave((prev) => {
      if (prev.lights.includes(id) || spec.price === 0) {
        return {
          ...prev,
          lights: prev.lights.includes(id) ? prev.lights : [...prev.lights, id],
          curLight: id,
        };
      }
      if (prev.coins < spec.price) return prev;
      sound.playBuy();
      return {
        ...prev,
        coins: prev.coins - spec.price,
        lights: [...prev.lights, id],
        curLight: id,
      };
    });
  }, []);

  const handleSelectUnderglow = useCallback((id: UnderglowId) => {
    setSave((prev) => {
      if (id !== 'default' && id !== 'off' && !prev.underglows.includes(id)) return prev;
      return { ...prev, curUnderglow: id };
    });
  }, []);

  const handleBuyUnderglow = useCallback((id: UnderglowId) => {
    const spec = getScooterUnderglow(id);
    setSave((prev) => {
      if (prev.underglows.includes(id) || spec.price === 0) {
        return {
          ...prev,
          underglows: prev.underglows.includes(id) ? prev.underglows : [...prev.underglows, id],
          curUnderglow: id,
        };
      }
      if (prev.coins < spec.price) return prev;
      sound.playBuy();
      return {
        ...prev,
        coins: prev.coins - spec.price,
        underglows: [...prev.underglows, id],
        curUnderglow: id,
      };
    });
  }, []);

  const handleBuyVescToInventory = useCallback((scooterId: ScooterId, id: VescId): boolean => {
    const spec = getScooterVesc(id);
    const curState = saveRef.current;
    const curOwned = getScooterOwnedVescs(
      curState.scooterVescs,
      scooterId,
      curState.vesc.includes(scooterId)
    );
    if (curOwned.includes(id) || spec.price === 0) return true;
    if (Math.floor(curState.coins) < spec.price) return false;
    sound.playBuy();
    const curEquipped = getScooterEquippedVesc(
      curState.scooterVescs,
      scooterId,
      curState.vesc.includes(scooterId)
    );
    const nextOwned = [...curOwned, id];
    const nextVescs: ScooterVescMap = {
      ...curState.scooterVescs,
      [scooterId]: { owned: nextOwned, cur: curEquipped },
    };
    saveRef.current = {
      ...curState,
      coins: curState.coins - spec.price,
      scooterVescs: nextVescs,
    };
    setSave((prev) => {
      const owned = getScooterOwnedVescs(
        prev.scooterVescs,
        scooterId,
        prev.vesc.includes(scooterId)
      );
      if (owned.includes(id) || Math.floor(prev.coins) < spec.price) return prev;
      const equipped = getScooterEquippedVesc(
        prev.scooterVescs,
        scooterId,
        prev.vesc.includes(scooterId)
      );
      return {
        ...prev,
        coins: prev.coins - spec.price,
        scooterVescs: {
          ...prev.scooterVescs,
          [scooterId]: { owned: [...owned, id], cur: equipped },
        },
      };
    });
    return true;
  }, []);

  const handleBuyAkbToInventory = useCallback((scooterId: ScooterId, id: AkbId): boolean => {
    const spec = getScooterAkb(id);
    const curState = saveRef.current;
    const curOwned = getScooterOwnedAkbs(curState.scooterAkbs, scooterId);
    if (curOwned.includes(id) || spec.price === 0) return true;
    if (Math.floor(curState.coins) < spec.price) return false;
    sound.playBuy();
    const curEquipped = getScooterEquippedAkb(curState.scooterAkbs, scooterId);
    const nextOwned = [...curOwned, id];
    saveRef.current = {
      ...curState,
      coins: curState.coins - spec.price,
      scooterAkbs: {
        ...curState.scooterAkbs,
        [scooterId]: { owned: nextOwned, cur: curEquipped },
      },
    };
    setSave((prev) => {
      const owned = getScooterOwnedAkbs(prev.scooterAkbs, scooterId);
      if (owned.includes(id) || Math.floor(prev.coins) < spec.price) return prev;
      const equipped = getScooterEquippedAkb(prev.scooterAkbs, scooterId);
      return {
        ...prev,
        coins: prev.coins - spec.price,
        scooterAkbs: {
          ...prev.scooterAkbs,
          [scooterId]: { owned: [...owned, id], cur: equipped },
        },
      };
    });
    return true;
  }, []);

  const handleCompleteDeckInstall = useCallback(
    (scooterId: ScooterId, vescId: VescId, akbId: AkbId, fee: number): boolean => {
      const cleanFee = Math.max(0, Math.floor(fee));
      const curState = saveRef.current;
      if (cleanFee > 0 && Math.floor(curState.coins) < cleanFee) return false;
      const ownedVescs = getScooterOwnedVescs(
        curState.scooterVescs,
        scooterId,
        curState.vesc.includes(scooterId)
      );
      const ownedAkbs = getScooterOwnedAkbs(curState.scooterAkbs, scooterId);
      const finalVesc: VescId = ownedVescs.includes(vescId) ? vescId : 'stock';
      const finalAkb: AkbId = ownedAkbs.includes(akbId) ? akbId : 'stock';
      const nextVescs: ScooterVescMap = {
        ...curState.scooterVescs,
        [scooterId]: { owned: ownedVescs, cur: finalVesc },
      };
      const nextAkbs: ScooterAkbMap = {
        ...curState.scooterAkbs,
        [scooterId]: { owned: ownedAkbs, cur: finalAkb },
      };
      const nextLegacyVesc =
        finalVesc !== 'stock'
          ? curState.vesc.includes(scooterId)
            ? curState.vesc
            : [...curState.vesc, scooterId]
          : curState.vesc.filter((v) => v !== scooterId);

      saveRef.current = {
        ...curState,
        coins: curState.coins - cleanFee,
        scooterVescs: nextVescs,
        scooterAkbs: nextAkbs,
        vesc: nextLegacyVesc,
      };
      setSave((prev) => {
        if (cleanFee > 0 && Math.floor(prev.coins) < cleanFee) return prev;
        const pOwnedVesc = getScooterOwnedVescs(
          prev.scooterVescs,
          scooterId,
          prev.vesc.includes(scooterId)
        );
        const pOwnedAkb = getScooterOwnedAkbs(prev.scooterAkbs, scooterId);
        const pFinalVesc: VescId = pOwnedVesc.includes(vescId) ? vescId : 'stock';
        const pFinalAkb: AkbId = pOwnedAkb.includes(akbId) ? akbId : 'stock';
        return {
          ...prev,
          coins: prev.coins - cleanFee,
          scooterVescs: {
            ...prev.scooterVescs,
            [scooterId]: { owned: pOwnedVesc, cur: pFinalVesc },
          },
          scooterAkbs: {
            ...prev.scooterAkbs,
            [scooterId]: { owned: pOwnedAkb, cur: pFinalAkb },
          },
          vesc:
            pFinalVesc !== 'stock'
              ? prev.vesc.includes(scooterId)
                ? prev.vesc
                : [...prev.vesc, scooterId]
              : prev.vesc.filter((v) => v !== scooterId),
        };
      });
      return true;
    },
    []
  );

  const handleCompleteMotorInstall = useCallback(
    (scooterId: ScooterId, totalFee: number): boolean => {
      const cleanFee = Math.max(0, Math.floor(totalFee));
      const curState = saveRef.current;
      if (cleanFee > 0 && Math.floor(curState.coins) < cleanFee) return false;
      const nextMotors = curState.motors.includes(scooterId)
        ? curState.motors
        : [...curState.motors, scooterId];
      saveRef.current = {
        ...curState,
        coins: curState.coins - cleanFee,
        motors: nextMotors,
      };
      setSave((prev) => {
        if (cleanFee > 0 && Math.floor(prev.coins) < cleanFee) return prev;
        const updatedMotors = prev.motors.includes(scooterId)
          ? prev.motors
          : [...prev.motors, scooterId];
        return {
          ...prev,
          coins: prev.coins - cleanFee,
          motors: updatedMotors,
        };
      });
      return true;
    },
    []
  );

  const handleNewBest = useCallback((best: number) => {
    setSave((prev) => (best > prev.bestRun ? { ...prev, bestRun: best } : prev));
  }, []);

  const handleDeductTransferCoins = useCallback((amount: number): boolean => {
    const clean = Math.floor(amount);
    if (!Number.isFinite(clean) || clean < 1 || Math.floor(saveRef.current.coins) < clean) {
      return false;
    }
    saveRef.current = {
      ...saveRef.current,
      coins: saveRef.current.coins - clean,
    };
    setSave((prev) => {
      if (Math.floor(prev.coins) < clean) return prev;
      return { ...prev, coins: prev.coins - clean };
    });
    return true;
  }, []);

  const handleCrashStart = useCallback(() => {
    clearAllControls();
    buzz(35);
    setMode('crash');
  }, [clearAllControls, buzz]);

  const handleCrashFinish = useCallback((lost: number) => {
    setLostCoins(lost);
    setCrashOverlay(true);
  }, []);

  const handlePickScooter = useCallback((id: ScooterId) => {
    setSave((prev) => ({ ...prev, cur: id }));
  }, []);

  const handleBuyScooter = useCallback(
    (id: ScooterId) => {
      const scooter = getScooter(id);
      if (scooter.caseOnly || scooter.donatePrice) return;
      const { finalPrice } = getScooterDiscountInfo(id, scooter.price, serverDiscounts);
      setSave((prev) => {
        if (prev.own.includes(id) || prev.coins < finalPrice) return prev;
        sound.playBuy();
        return {
          ...prev,
          coins: prev.coins - finalPrice,
          own: [...prev.own, id],
          cur: id,
        };
      });
    },
    [serverDiscounts]
  );

  const handleBuyDonateScooter = useCallback(
    async (id: ScooterId) => {
      const scooter = getScooter(id);
      const cost = getScooterBlackoffPrice(scooter);
      if (cost <= 0) return;
      if (saveRef.current.own.includes(id)) {
        setSave((prev) => ({ ...prev, cur: id }));
        return;
      }
      if (donateShopBusyId) return;
      setDonateShopNotice('');
      const tok = getStoredToken();
      if (authUser && tok && !tok.startsWith('local_tok_')) {
        setDonateShopBusyId(id);
        const res = await buyDonateScooterServer(id);
        setDonateShopBusyId(null);
        if (!res.ok) {
          setDonateShopNotice(res.error);
          return;
        }
        sound.playBuy();
        setSave((prev) => {
          const nextOwn = res.data.own.filter((x): x is ScooterId =>
            VALID_SCOOTERS.includes(x as ScooterId)
          );
          if (!nextOwn.includes(id)) nextOwn.push(id);
          const next: SaveState = {
            ...prev,
            blackoff: Math.max(0, Math.floor(res.data.blackoff)),
            own: nextOwn,
            cur: id,
          };
          lastSyncedSigRef.current = `${authUser.id}|${JSON.stringify(next)}`;
          saveRef.current = next;
          return next;
        });
        return;
      }

      if (saveRef.current.blackoff < cost) {
        setDonateShopNotice(
          `Нужно ${cost.toLocaleString('ru-RU')} blackoff для покупки ${scooter.name}.`
        );
        return;
      }
      sound.playBuy();
      setSave((prev) => {
        if (prev.own.includes(id) || prev.blackoff < cost) return prev;
        return {
          ...prev,
          blackoff: prev.blackoff - cost,
          own: [...prev.own, id],
          cur: id,
        };
      });
    },
    [authUser, donateShopBusyId]
  );

  const handleAdminSelectScooter = useCallback((id: ScooterId) => {
    setSave((prev) => ({
      ...prev,
      own: prev.own.includes(id) ? prev.own : [...prev.own, id],
      cur: id,
    }));
  }, []);

  const handleAdminUnlockAllScooters = useCallback(() => {
    setSave((prev) => ({
      ...prev,
      own: [...VALID_SCOOTERS],
    }));
  }, []);

  const handleRideStats = useCallback(
    (stats: {
      bankedCoins: number;
      wheelieM: number;
      maxKmh: number;
      usedFlamingo: boolean;
      usedStunt: boolean;
    }) => {
      setMissions((prev) => ({
        ...prev,
        progress: {
          ...prev.progress,
          bank_1k: prev.progress.bank_1k + Math.max(0, Math.floor(stats.bankedCoins)),
          dist_150: Math.max(prev.progress.dist_150, Math.floor(stats.wheelieM)),
          single_2500: Math.max(prev.progress.single_2500, Math.floor(stats.bankedCoins)),
          stunt_5: prev.progress.stunt_5 + (stats.usedStunt ? 1 : 0),
          flamingo_1: prev.progress.flamingo_1 + (stats.usedFlamingo ? 1 : 0),
          speed_100: Math.max(prev.progress.speed_100, Math.floor(stats.maxKmh)),
        },
      }));
    },
    []
  );

  const handleClaimMission = useCallback((id: MissionId, reward: number) => {
    setMissions((prev) => {
      if (prev.claimed[id]) return prev;
      setSave((s) => ({ ...s, coins: s.coins + reward }));
      return {
        ...prev,
        claimed: { ...prev.claimed, [id]: true },
      };
    });
  }, []);

  const handleResetMissions = useCallback(() => {
    setMissions(getEmptyMissions());
  }, []);

  const handleSellScooterGov = useCallback((id: ScooterId, payout: number) => {
    if (id === 'c3') return;
    setSave((prev) => {
      if (!prev.own.includes(id)) return prev;
      const nextOwn = prev.own.filter((s) => s !== id);
      if (!nextOwn.includes('c3')) nextOwn.unshift('c3');
      const nextCur = prev.cur === id ? nextOwn[0] ?? 'c3' : prev.cur;
      const nextAkbs = { ...prev.scooterAkbs };
      delete nextAkbs[id];
      const nextVescs = { ...prev.scooterVescs };
      delete nextVescs[id];
      return {
        ...prev,
        coins: prev.coins + Math.max(0, Math.floor(payout)),
        own: nextOwn,
        cur: nextCur,
        scooterAkbs: nextAkbs,
        scooterVescs: nextVescs,
        vesc: prev.vesc.filter((v) => v !== id),
        motors: prev.motors.filter((m) => m !== id),
      };
    });
  }, []);

  const handleTradeScooter = useCallback(
    (giveId: ScooterId, wantId: ScooterId, coinDiff: number) => {
      if (giveId === 'c3') return;
      const cleanDiff = Math.round(coinDiff);
      setSave((prev) => {
        if (!prev.own.includes(giveId)) return prev;
        if (cleanDiff > 0 && prev.coins < cleanDiff) return prev;
        const withoutGive = prev.own.filter((s) => s !== giveId);
        if (!withoutGive.includes('c3')) withoutGive.unshift('c3');
        const nextOwn = withoutGive.includes(wantId) ? withoutGive : [...withoutGive, wantId];
        const nextAkbs = { ...prev.scooterAkbs };
        delete nextAkbs[giveId];
        const nextVescs = { ...prev.scooterVescs };
        delete nextVescs[giveId];
        return {
          ...prev,
          coins: Math.max(0, prev.coins - cleanDiff),
          own: nextOwn,
          cur: wantId,
          scooterAkbs: nextAkbs,
          scooterVescs: nextVescs,
          vesc: prev.vesc.filter((v) => v !== giveId),
          motors: prev.motors.filter((m) => m !== giveId),
        };
      });
      setMissions((prev) => ({
        ...prev,
        progress: { ...prev.progress, market_1: prev.progress.market_1 + 1 },
      }));
    },
    []
  );

  const handleFullResetGameFromPhone = useCallback(() => {
    handleFullResetSelf();
    setMissions(getEmptyMissions());
    try {
      localStorage.removeItem('bs_phone_avito_v1');
    } catch {
      // Ignore storage cleanup errors
    }
    setPhoneOpen(false);
    setMode('menu');
  }, [handleFullResetSelf]);

  const handleSpendForCase = useCallback(() => {
    if (saveRef.current.coins < SCOOTER_CASE_PRICE) return false;
    saveRef.current = {
      ...saveRef.current,
      coins: saveRef.current.coins - SCOOTER_CASE_PRICE,
    };
    setSave((prev) => {
      if (prev.coins < SCOOTER_CASE_PRICE) return prev;
      return { ...prev, coins: prev.coins - SCOOTER_CASE_PRICE };
    });
    return true;
  }, []);

  const handleCaseWin = useCallback((scooterId: ScooterId): { alreadyOwned: boolean } => {
    const alreadyOwned = saveRef.current.own.includes(scooterId);
    if (!alreadyOwned) {
      const nextOwn = [...saveRef.current.own, scooterId];
      saveRef.current = { ...saveRef.current, own: nextOwn };
      setSave((prev) => {
        if (prev.own.includes(scooterId)) return prev;
        return { ...prev, own: [...prev.own, scooterId] };
      });
    }
    return { alreadyOwned };
  }, []);

  const handleEquipAndPlayCase = useCallback(
    (scooterId: ScooterId) => {
      setSave((prev) => (prev.own.includes(scooterId) ? { ...prev, cur: scooterId } : prev));
      startGame();
    },
    [startGame]
  );

  const handleSpinStart = useCallback(() => {
    if (saveRef.current.coins < HELMET_SPIN_COST) return false;
    saveRef.current = {
      ...saveRef.current,
      coins: saveRef.current.coins - HELMET_SPIN_COST,
    };
    setSave((prev) => {
      if (prev.coins < HELMET_SPIN_COST) return prev;
      return { ...prev, coins: prev.coins - HELMET_SPIN_COST };
    });
    return true;
  }, []);

  const handleSpinFinish = useCallback((won: MotocrossHelmet): { isDuplicate: boolean } => {
    const isDuplicate = saveRef.current.helmets.includes(won.id);
    setSave((prev) => {
      if (prev.helmets.includes(won.id)) {
        return { ...prev, coins: prev.coins + HELMET_DUPLICATE_REFUND };
      }
      return {
        ...prev,
        helmets: [...prev.helmets, won.id],
        curH: won.id,
      };
    });
    return { isDuplicate };
  }, []);

  const handleEquipHelmet = useCallback((id: HelmetId) => {
    setSave((prev) => {
      if (!prev.helmets.includes(id)) return prev;
      return { ...prev, curH: id };
    });
  }, []);

  const handlePickOutfit = useCallback((id: OutfitId) => {
    setSave((prev) => {
      if (!prev.outfits.includes(id)) return prev;
      return { ...prev, curO: id };
    });
  }, []);

  const handleBuyOutfit = useCallback((id: OutfitId) => {
    const outfit = getOutfit(id);
    setSave((prev) => {
      if (prev.outfits.includes(id) || prev.coins < outfit.price) return prev;
      sound.playBuy();
      return {
        ...prev,
        coins: prev.coins - outfit.price,
        outfits: [...prev.outfits, id],
        curO: id,
      };
    });
  }, []);

  const handleEquipSet = useCallback((set: RiderGearSet) => {
    setSave((prev) => {
      if (!prev.outfits.includes(set.outfitId) || !prev.helmets.includes(set.helmetId)) {
        return prev;
      }
      sound.playTick();
      return { ...prev, curO: set.outfitId, curH: set.helmetId };
    });
  }, []);

  const handleBuySet = useCallback((set: RiderGearSet, price: number) => {
    setSave((prev) => {
      const hasO = prev.outfits.includes(set.outfitId);
      const hasH = prev.helmets.includes(set.helmetId);
      if (hasO && hasH) {
        return { ...prev, curO: set.outfitId, curH: set.helmetId };
      }
      if (prev.coins < price) return prev;
      sound.playWin(true);
      return {
        ...prev,
        coins: prev.coins - price,
        outfits: hasO ? prev.outfits : [...prev.outfits, set.outfitId],
        helmets: hasH ? prev.helmets : [...prev.helmets, set.helmetId],
        curO: set.outfitId,
        curH: set.helmetId,
      };
    });
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      sound.setMuted(next);
      try {
        localStorage.setItem(MUTE_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectMap = useCallback((nextMap: MapId) => {
    setMapId(nextMap);
    saveMapId(nextMap);
  }, []);

  const handleSelectWeather = useCallback((nextWeather: WeatherId) => {
    setWeather(nextWeather);
    saveWeatherId(nextWeather);
  }, []);

  const toggleTimeOfDay = useCallback(() => {
    setTimeOfDay((prev) => {
      const next: TimeOfDay = prev === 'day' ? 'night' : 'day';
      saveTimeOfDay(next);
      return next;
    });
  }, []);

  // Keyboard bindings: W/↑ = gas, S/↓/Shift = brake, Space = One-Hander (Ванхенд)
  useEffect(() => {
    const gasKeys = new Set(['ArrowUp', 'KeyW']);
    const brakeKeys = new Set(['ArrowDown', 'KeyS', 'ShiftLeft', 'ShiftRight']);
    const heldGas = new Set<string>();
    const heldBrake = new Set<string>();

    const onKeyDown = (e: KeyboardEvent) => {
      if (tutorialOpen) {
        if (!e.repeat && (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Space')) {
          e.preventDefault();
          closeTutorial();
        }
        return;
      }
      if (
        settingsOpen ||
        transferOpen ||
        promoOpen ||
        authOpen ||
        leaderboardOpen ||
        casesOpen ||
        donateOpen ||
        paintOpen ||
        phoneOpen
      )
        return;
      if (mode === 'play') {
        if (paused) {
          if (
            !e.repeat &&
            (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'Space' || e.code === 'Enter')
          ) {
            e.preventDefault();
            resumeGame();
          }
          return;
        }
        if (gasKeys.has(e.code)) {
          e.preventDefault();
          if (e.repeat) return;
          sound.unlock();
          heldGas.add(e.code);
          setGas(true);
        } else if (brakeKeys.has(e.code)) {
          e.preventDefault();
          if (e.repeat) return;
          sound.unlock();
          heldBrake.add(e.code);
          setBrake(true);
        } else if (e.code === 'Space') {
          e.preventDefault();
          if (e.repeat) return;
          sound.unlock();
          setOneHand(true);
        } else if (e.code === 'KeyC' && !e.repeat) {
          e.preventDefault();
          sound.unlock();
          setOneHand(!oneHandRef.current);
        } else if ((e.code === 'KeyV' || e.code === 'KeyB') && !e.repeat) {
          e.preventDefault();
          sound.unlock();
          setNoHands(!noHandsRef.current);
        } else if ((e.code === 'KeyX' || e.code === 'KeyK') && !e.repeat) {
          e.preventDefault();
          sound.unlock();
          setKnee(!kneeRef.current);
        } else if ((e.code === 'KeyZ' || e.code === 'KeyR') && !e.repeat) {
          e.preventDefault();
          sound.unlock();
          setStemFoot(!stemFootRef.current);
        } else if (e.code === 'KeyF' && !e.repeat && currentScooter.seated) {
          e.preventDefault();
          sound.unlock();
          setFlamingo(!flamingoRef.current);
        } else if ((e.code === 'KeyE' || e.code === 'KeyJ' || e.code === 'KeyQ') && !e.repeat) {
          e.preventDefault();
          triggerJump();
        } else if (e.code === 'KeyH') {
          e.preventDefault();
          if (e.repeat) return;
          setHorn(true);
        } else if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat) {
          e.preventDefault();
          pauseGame();
        }
      } else if (crashOverlay && !e.repeat) {
        if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          startGame();
        } else if (e.code === 'Escape') {
          e.preventDefault();
          openMenu();
        }
      } else if (
        (mode === 'shop' || mode === 'helmets' || mode === 'outfits') &&
        !e.repeat &&
        e.code === 'Escape'
      ) {
        e.preventDefault();
        openMenu();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (gasKeys.has(e.code)) {
        heldGas.delete(e.code);
        if (heldGas.size === 0 && gasPointers.current.size === 0) setGas(false);
      }
      if (brakeKeys.has(e.code)) {
        heldBrake.delete(e.code);
        if (heldBrake.size === 0 && brakePointers.current.size === 0) setBrake(false);
      }
      if (e.code === 'Space' && oneHandPointers.current.size === 0) {
        setOneHand(false);
      }
      if (e.code === 'KeyH' && hornPointers.current.size === 0) {
        setHorn(false);
      }
    };

    const releaseAll = () => {
      heldGas.clear();
      heldBrake.clear();
      clearAllControls();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        releaseAll();
        if (mode === 'play' && !tutorialOpen) {
          setPaused(true);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', releaseAll);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', releaseAll);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [
    mode,
    paused,
    settingsOpen,
    transferOpen,
    promoOpen,
    authOpen,
    leaderboardOpen,
    casesOpen,
    donateOpen,
    paintOpen,
    phoneOpen,
    tutorialOpen,
    crashOverlay,
    closeTutorial,
    pauseGame,
    resumeGame,
    setGas,
    setBrake,
    setOneHand,
    setNoHands,
    setKnee,
    setStemFoot,
    setFlamingo,
    currentScooter.seated,
    setHorn,
    triggerJump,
    clearAllControls,
    openMenu,
    startGame,
  ]);

  return (
    <div
      className="relative w-full h-[100dvh] overflow-hidden bg-[#10151c]"
      onContextMenu={(e) => {
        if (mode === 'play') e.preventDefault();
      }}
    >
      <OfflineIndicator />
      {/* Live 60fps Game Canvas */}
      <GameCanvas
        mode={mode}
        scooterId={save.cur}
        helmetId={save.curH}
        outfitId={save.curO}
        mapId={mapId}
        timeOfDay={timeOfDay}
        weather={weather}
        coins={save.coins}
        bestRun={save.bestRun}
        vip={save.vip}
        paints={save.paints}
        lightId={save.curLight}
        underglowId={save.curUnderglow}
        akbId={getScooterEquippedAkb(save.scooterAkbs, save.cur)}
        vescId={getScooterEquippedVesc(save.scooterVescs, save.cur, save.vesc.includes(save.cur))}
        hasVesc={
          getScooterEquippedVesc(save.scooterVescs, save.cur, save.vesc.includes(save.cur)) !==
          'stock'
        }
        hasSecondMotor={save.motors.includes(save.cur)}
        gasRef={gasRef}
        brakeRef={brakeRef}
        oneHandRef={oneHandRef}
        noHandsRef={noHandsRef}
        kneeRef={kneeRef}
        stemFootRef={stemFootRef}
        flamingoRef={flamingoRef}
        runTrigger={runTrigger}
        jumpTrigger={jumpTrigger}
        paused={
          paused ||
          tutorialOpen ||
          settingsOpen ||
          promoOpen ||
          authOpen ||
          leaderboardOpen ||
          casesOpen ||
          donateOpen ||
          paintOpen ||
          phoneOpen ||
          transferOpen
        }
        onBankCoins={handleBankCoins}
        onNewBest={handleNewBest}
        onCrashStart={handleCrashStart}
        onCrashFinish={handleCrashFinish}
        onAutoReleaseNoHands={handleAutoReleaseNoHands}
        onRideStats={handleRideStats}
      />

      {/* Top-right utility bar during gameplay (Телефон + Day/Night + Pause) */}
      {mode === 'play' && !paused && !phoneOpen && (
        <div
          className="fixed right-3 z-20 flex items-center gap-2"
          style={{ top: 'max(10px, env(safe-area-inset-top, 10px))' }}
        >
          <button
            type="button"
            onClick={openPhone}
            aria-label="Телефон"
            title="Телефон"
            className="relative h-11 px-3 rounded-2xl bg-[#10141e]/85 hover:bg-[#171d2c]/95 active:scale-95 text-white font-display font-bold text-xs sm:text-sm flex items-center gap-2 border border-white/18 shadow-[0_6px_18px_rgba(0,0,0,0.45)] backdrop-blur-md transition whitespace-nowrap"
          >
            {/* Miniature Titanium iPhone 16 Icon */}
            <span className="w-[15px] h-[25px] rounded-[4.5px] p-[1.5px] bg-gradient-to-b from-[#b4bac4] via-[#5d6370] to-[#2e323b] shadow-sm flex shrink-0">
              <span className="w-full h-full rounded-[3px] bg-gradient-to-b from-[#0b2545] via-[#1d4ed8] to-[#0f172a] relative flex flex-col items-center justify-between py-[2px] overflow-hidden">
                <span className="w-[6px] h-[1.5px] rounded-full bg-black/90" />
                <span className="w-[7px] h-[1px] rounded-full bg-white/75" />
              </span>
            </span>
            <span>Телефон</span>
            {incomingTrades.length > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow">
                {incomingTrades.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={toggleTimeOfDay}
            aria-label={timeOfDay === 'night' ? 'Переключить на день' : 'Переключить на ночь'}
            title={timeOfDay === 'night' ? 'День' : 'Ночь'}
            className="h-11 w-11 flex items-center justify-center rounded-2xl bg-[#10141e]/80 hover:bg-[#171d2c]/92 active:scale-95 text-[#ffd34d] border border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.4)] backdrop-blur-md transition"
          >
            {timeOfDay === 'night' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4 text-sky-300" />}
          </button>
          <button
            type="button"
            onClick={pauseGame}
            aria-label="Пауза"
            title="Пауза (P / Esc)"
            className="h-11 px-3 sm:px-3.5 rounded-2xl bg-[#10141e]/80 hover:bg-[#171d2c]/92 active:scale-95 text-white font-bold text-sm flex items-center gap-1.5 border border-white/15 shadow-[0_6px_18px_rgba(0,0,0,0.4)] backdrop-blur-md transition whitespace-nowrap"
          >
            <Pause className="w-4 h-4 fill-current text-[#ff8b4a]" />
            <span className="hidden sm:inline">Пауза</span>
          </button>
        </div>
      )}

      {/* Pause Menu Overlay */}
      {mode === 'play' && paused && !tutorialOpen && (
        <div
          className="fixed inset-0 z-30 flex items-start justify-center p-3 sm:p-5 bg-[#080b12]/78 backdrop-blur-md overflow-y-auto mobile-scroll"
          style={{
            paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
            paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
          }}
        >
          <div className="w-full max-w-[500px] rounded-2xl bg-[#131821]/96 border border-white/12 p-4 sm:p-5 shadow-2xl my-auto space-y-3.5">
            {/* Header */}
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-none tracking-tight">
                  Пауза
                </h2>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-white/65 font-mono-num flex-wrap">
                  <span className="text-white/95 font-semibold">{currentScooter.name}</span>
                  <span aria-hidden="true">·</span>
                  <span>до {currentScooterStats.maxKmh} км/ч</span>
                  <span aria-hidden="true">·</span>
                  <span>Рекорд {save.bestRun.toLocaleString('ru-RU')}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-bold">
                    {Math.floor(save.coins).toLocaleString('ru-RU')} бл.
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTick();
                    setPauseAvatarEdit((v) => !v);
                  }}
                  aria-expanded={pauseAvatarEdit}
                  title="Выбрать шлем и одежду"
                  className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1 transition ${
                    pauseAvatarEdit
                      ? 'bg-[#ff6a1a] border-[#ff6a1a] text-white'
                      : 'bg-white/8 hover:bg-white/14 border-white/12 text-white/85'
                  }`}
                >
                  <User className="w-3.5 h-3.5" />
                  <span>Стиль</span>
                </button>
                <button
                  type="button"
                  onClick={toggleMute}
                  aria-label={muted ? 'Включить звук' : 'Выключить звук'}
                  title={muted ? 'Звук выкл' : 'Звук вкл'}
                  className="w-9 h-9 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 flex items-center justify-center transition"
                >
                  {muted ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Live Front-Facing Rider Avatar + Scooter Showcase */}
            <RiderAvatarStage
              outfitId={save.curO}
              helmetId={save.curH}
              scooter={currentScooter}
              paint={save.paints?.[currentScooter.id]}
              lightId={save.curLight}
              underglowId={save.curUnderglow}
              timeOfDay={timeOfDay}
            />

            {/* Optional Inline Avatar Helmet, Outfit, Pose & Scene Picker */}
            {pauseAvatarEdit && (
              <div className="rounded-xl bg-black/35 border border-white/10 p-3 space-y-2.5">
                <div>
                  <div className="text-[11px] font-semibold text-white/60 mb-1.5">
                    Шлем ({save.helmets.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {save.helmets.map((hid) => {
                      const h = getHelmet(hid);
                      const active = save.curH === hid;
                      return (
                        <button
                          key={hid}
                          type="button"
                          onClick={() => {
                            sound.playTick();
                            handleEquipHelmet(hid);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                            active
                              ? 'bg-teal-500 text-[#051a17]'
                              : 'bg-white/8 hover:bg-white/14 text-white/85'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: h.shell }}
                          />
                          <span>{h.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] font-semibold text-white/60 mb-1.5">
                    Одежда ({save.outfits.length})
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {save.outfits.map((oid) => {
                      const o = getOutfit(oid);
                      const active = save.curO === oid;
                      return (
                        <button
                          key={oid}
                          type="button"
                          onClick={() => {
                            sound.playTick();
                            handlePickOutfit(oid);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                            active
                              ? 'bg-purple-500 text-white'
                              : 'bg-white/8 hover:bg-white/14 text-white/85'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-white/30 shrink-0"
                            style={{ backgroundColor: o.hoodie }}
                          />
                          <span>{o.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Quick Environment Switcher (Map + Time + Weather) */}
            <div className="rounded-xl bg-white/[0.04] border border-white/10 p-2.5 space-y-2">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {MAPS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      sound.playTick();
                      handleSelectMap(m.id);
                    }}
                    className={`h-8 px-2 rounded-lg text-xs font-semibold truncate transition ${
                      mapId === m.id
                        ? 'bg-[#ff6a1a] text-white shadow-sm'
                        : 'bg-white/6 hover:bg-white/12 text-white/75'
                    }`}
                  >
                    {m.name}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    sound.playTick();
                    toggleTimeOfDay();
                  }}
                  className="h-8 px-2 rounded-lg bg-white/8 hover:bg-white/14 text-white text-xs font-semibold flex items-center justify-center gap-1 border border-white/10 transition"
                >
                  {timeOfDay === 'night' ? (
                    <>
                      <Moon className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                      <span className="truncate">Ночь</span>
                    </>
                  ) : (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span className="truncate">День</span>
                    </>
                  )}
                </button>
                {WEATHERS.map((w) => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      sound.playTick();
                      handleSelectWeather(w.id);
                    }}
                    className={`h-8 px-1 rounded-lg text-[11px] font-semibold truncate transition ${
                      weather === w.id
                        ? 'bg-sky-500 text-white'
                        : 'bg-white/6 hover:bg-white/12 text-white/70'
                    }`}
                  >
                    {w.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Main Actions */}
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={resumeGame}
                className="w-full h-12 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] active:scale-[0.99] text-white font-display font-bold text-lg flex items-center justify-center gap-2 shadow-lg transition"
              >
                <Play className="w-5 h-5 fill-current" />
                Продолжить
              </button>

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={openSettings}
                  className="h-11 rounded-xl bg-[#202937] hover:bg-[#2a3648] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <Settings className="w-4 h-4 text-[#ff8b4a] shrink-0" />
                  <span>Настройки</span>
                </button>
                <button
                  type="button"
                  onClick={startGame}
                  className="h-11 rounded-xl bg-[#202937] hover:bg-[#2a3648] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4 text-[#ff8b4a] shrink-0" />
                  <span>Заново</span>
                </button>
                <button
                  type="button"
                  onClick={openMenu}
                  className="h-11 rounded-xl bg-white/8 hover:bg-white/14 text-white/90 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>В меню</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Barely-visible square-ish half-screen Gas & Brake touch zones + subtle Trick Toggles */}
      {mode === 'play' && !paused && !tutorialOpen && (
        <>
          {/* Subtle Trick Buttons above right Gas zone: (Flamingo on e-bikes) + Stem-Foot + One-Knee + One-Hander + No-Hander */}
          <div
            className="fixed z-20 flex items-center gap-1 sm:gap-1.5"
            style={{
              right: 'max(10px, env(safe-area-inset-right, 10px))',
              bottom: 'calc(max(10px, env(safe-area-inset-bottom, 10px)) + clamp(120px, 36dvh, 215px) + 8px)',
            }}
          >
            {/* Flamingo Stunt Toggle Button — exclusively for electric pitbikes (NOT kick-scooters) */}
            {currentScooter.seated && (
              <button
                type="button"
                aria-pressed={flamingoPressed}
                aria-label="Фламинго"
                title="Фламинго (F)"
                onPointerDown={(e) => {
                  e.preventDefault();
                  setFlamingo(!flamingoRef.current);
                  buzz(14);
                }}
                onContextMenu={(e) => e.preventDefault()}
                className={`w-[46px] h-[50px] sm:w-[58px] sm:h-[60px] [@media(max-height:500px)]:w-[44px] [@media(max-height:500px)]:h-[44px] rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                  flamingoPressed
                    ? 'bg-rose-500/50 border-rose-300/85 text-white scale-95'
                    : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
                }`}
              >
                <svg
                  viewBox="0 0 48 48"
                  className="w-6 h-6 sm:w-7 sm:h-7 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="14" cy="37" r="4.5" />
                  <circle cx="38" cy="25" r="4.2" />
                  <path d="M18 35 L32.5 28 L29.5 14" />
                  <path d="M16 27 L25 25" />
                  <path d="M18.5 26 L20 22 L20.5 18" />
                  <path d="M22.5 25.5 L23.2 21.8 L20.5 18" />
                  <path d="M20.5 18 L22 11.5 L29.5 14" />
                  <circle cx="22.8" cy="7.5" r="2.7" fill="currentColor" stroke="none" />
                </svg>
                <span className="text-[6.8px] sm:text-[8px] font-display font-extrabold tracking-tight leading-none uppercase">
                  ФЛАМИНГО
                </span>
              </button>
            )}

            {/* Foot-on-Steering-Column Stunt Toggle Button (Нога на рулевой / обе ноги на электроскутерах) */}
            <button
              type="button"
              aria-pressed={stemFootPressed}
              aria-label={currentScooter.seated ? 'Две ноги на рулевой' : 'Нога на рулевой'}
              onPointerDown={(e) => {
                e.preventDefault();
                setStemFoot(!stemFootRef.current);
                buzz(14);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`${
                currentScooter.seated
                  ? 'w-[46px] h-[50px] sm:w-[58px] sm:h-[60px] [@media(max-height:500px)]:w-[44px] [@media(max-height:500px)]:h-[44px]'
                  : 'w-[50px] h-[52px] sm:w-[60px] sm:h-[60px] [@media(max-height:500px)]:w-[46px] [@media(max-height:500px)]:h-[46px]'
              } rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                stemFootPressed
                  ? 'bg-emerald-500/45 border-emerald-300/80 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
              }`}
            >
              <svg
                viewBox="0 0 48 48"
                className="w-6 h-6 sm:w-7 sm:h-7 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="14" cy="37" r="4.5" />
                <circle cx="38" cy="25" r="4.2" />
                <path d="M18.5 34.8 L32.5 28 L28.5 12.5" />
                {currentScooter.seated ? (
                  <>
                    {/* Both legs lifted onto handlebars (e-scooters & pitbikes) */}
                    <path d="M17.5 24 L24.5 18.5 L30.2 19.2" />
                    <path d="M17.5 24 L23.5 23 L29.8 23.8" />
                  </>
                ) : (
                  <>
                    {/* Classic standing scooter: back foot on deck, front foot on steering column */}
                    <path d="M18.5 33.5 L18.5 24 L24.5 20 L30 21.5" />
                  </>
                )}
                <path d="M18.5 24 L17 14.5 L28 13.5" />
                <circle cx="18.2" cy="9.2" r="2.8" fill="currentColor" stroke="none" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                РУЛЕВАЯ
              </span>
            </button>

            {/* One-Knee Stunt Toggle Button (На одном колене) */}
            <button
              type="button"
              aria-pressed={kneePressed}
              aria-label="На одном колене"
              onPointerDown={(e) => {
                e.preventDefault();
                setKnee(!kneeRef.current);
                buzz(14);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`${
                currentScooter.seated
                  ? 'w-[46px] h-[50px] sm:w-[58px] sm:h-[60px] [@media(max-height:500px)]:w-[44px] [@media(max-height:500px)]:h-[44px]'
                  : 'w-[50px] h-[52px] sm:w-[60px] sm:h-[60px] [@media(max-height:500px)]:w-[46px] [@media(max-height:500px)]:h-[46px]'
              } rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                kneePressed
                  ? 'bg-sky-500/45 border-sky-300/75 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
              }`}
            >
              {/* Rider kneeling on one knee icon */}
              <svg
                viewBox="0 0 48 48"
                className="w-6 h-6 sm:w-7 sm:h-7 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="14" cy="37" r="4.5" />
                <circle cx="38" cy="25" r="4.2" />
                <path d="M18.5 34.8 L32.5 28 L29.5 14" />
                <path d="M19 33 L21.5 26 L26 29.5 L20.5 31" />
                <path d="M21.5 26 L21 16.5 L29 14.5" />
                <circle cx="22.5" cy="11.5" r="2.8" fill="currentColor" stroke="none" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                КОЛЕНО
              </span>
            </button>

            {/* One-Hander Toggle Button (1 Рука) */}
            <button
              type="button"
              aria-pressed={oneHandPressed}
              aria-label="Ванхенд"
              onPointerDown={(e) => {
                e.preventDefault();
                setOneHand(!oneHandRef.current);
                buzz(14);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`${
                currentScooter.seated
                  ? 'w-[46px] h-[50px] sm:w-[58px] sm:h-[60px] [@media(max-height:500px)]:w-[44px] [@media(max-height:500px)]:h-[44px]'
                  : 'w-[50px] h-[52px] sm:w-[60px] sm:h-[60px] [@media(max-height:500px)]:w-[46px] [@media(max-height:500px)]:h-[46px]'
              } rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                oneHandPressed
                  ? 'bg-[#ff6a1a]/50 border-[#ffc99e]/80 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
              }`}
            >
              {/* Wheelie Life One-Hander Rider Icon */}
              <svg
                viewBox="0 0 48 48"
                className="w-6 h-6 sm:w-7 sm:h-7 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="15" cy="37" r="4.5" />
                <circle cx="38" cy="25" r="4.2" />
                <path d="M19.5 34.8 L32.5 28.2 L29 14.5" />
                <path d="M23 32 L22 23 L17.5 15.5" />
                <circle cx="18.5" cy="10.5" r="2.8" fill="currentColor" stroke="none" />
                <path d="M18.5 16.5 L28 15" />
                <path d="M17.5 16 L10.5 12 L8 5.5" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                1 РУКА
              </span>
            </button>

            {/* No-Hander Toggle Button (Без рук — instant drop stunt!) */}
            <button
              type="button"
              aria-pressed={noHandsPressed}
              aria-label="Без рук"
              onPointerDown={(e) => {
                e.preventDefault();
                setNoHands(!noHandsRef.current);
                buzz(18);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className={`${
                currentScooter.seated
                  ? 'w-[46px] h-[50px] sm:w-[58px] sm:h-[60px] [@media(max-height:500px)]:w-[44px] [@media(max-height:500px)]:h-[44px]'
                  : 'w-[50px] h-[52px] sm:w-[60px] sm:h-[60px] [@media(max-height:500px)]:w-[46px] [@media(max-height:500px)]:h-[46px]'
              } rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                noHandsPressed
                  ? 'bg-pink-500/50 border-pink-300/85 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
              }`}
            >
              {/* No-Hander Rider Icon (both arms spread wide off handlebars!) */}
              <svg
                viewBox="0 0 48 48"
                className="w-6 h-6 sm:w-7 sm:h-7 [@media(max-height:500px)]:w-5 [@media(max-height:500px)]:h-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="15" cy="37" r="4.5" />
                <circle cx="38" cy="25" r="4.2" />
                <path d="M19.5 34.8 L32.5 28.2 L29.5 15.5" />
                <path d="M22.5 32 L21.5 23 L19 15.5" />
                <circle cx="19.5" cy="10.2" r="2.8" fill="currentColor" stroke="none" />
                {/* Both arms raised wide off the bars */}
                <path d="M19 16 L11.5 12 L8 5.5" />
                <path d="M19.5 16 L26 11 L30 5" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                БЕЗ РУК
              </span>
            </button>
          </div>

          {/* Horn Touch Button above left Brake zone (also bound to H on keyboard) */}
          <div
            className="fixed z-20 flex items-center gap-2"
            style={{
              left: 'max(10px, env(safe-area-inset-left, 10px))',
              bottom: 'calc(max(10px, env(safe-area-inset-bottom, 10px)) + clamp(120px, 36dvh, 215px) + 8px)',
            }}
          >
            <button
              type="button"
              aria-pressed={hornPressed}
              aria-label="Клаксон"
              title="Клаксон (H)"
              {...bindTouchControl(hornPointers, setHorn)}
              className={`min-w-[54px] h-[52px] sm:min-w-[64px] sm:h-[60px] [@media(max-height:500px)]:h-[46px] px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                hornPressed
                  ? 'bg-amber-500/45 border-amber-300/85 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/45'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 sm:w-6 sm:h-6 [@media(max-height:500px)]:w-4.5 [@media(max-height:500px)]:h-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                КЛАКСОН
              </span>
            </button>

            <button
              type="button"
              aria-label="Прыжок"
              title="Прыжок (E)"
              onPointerDown={(e) => {
                e.preventDefault();
                triggerJump();
              }}
              onDoubleClick={(e) => e.preventDefault()}
              onContextMenu={(e) => e.preventDefault()}
              className={`min-w-[54px] h-[52px] sm:min-w-[64px] sm:h-[60px] [@media(max-height:500px)]:h-[46px] px-2.5 rounded-xl flex flex-col items-center justify-center gap-0.5 border transition select-none touch-none ${
                jumpBtnPressed
                  ? 'bg-emerald-500/45 border-emerald-300/90 text-white scale-95'
                  : 'bg-white/[0.04] hover:bg-white/[0.08] border-white/[0.14] text-white/55'
              }`}
            >
              <svg
                viewBox="0 0 24 24"
                className="w-5 h-5 sm:w-6 sm:h-6 [@media(max-height:500px)]:w-4.5 [@media(max-height:500px)]:h-4.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M12 16V4" />
                <path d="m7 9 5-5 5 5" />
                <path d="M5 20h14" />
              </svg>
              <span className="text-[7.5px] sm:text-[8.5px] font-display font-extrabold tracking-wide leading-none uppercase">
                ПРЫЖОК
              </span>
            </button>
          </div>

          {/* Bottom-Left: Barely-visible square half-screen Brake Touch Zone */}
          <button
            ref={brakeBtnRef}
            data-pressed="0"
            type="button"
            aria-label="Тормоз"
            {...bindTouchControl(brakePointers, setBrake)}
            style={{
              left: 'max(10px, env(safe-area-inset-left, 10px))',
              bottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
              height: 'clamp(120px, 36dvh, 215px)',
            }}
            className="fixed z-20 w-[45vw] max-w-[260px] rounded-xl flex flex-col items-start justify-end p-3.5 sm:p-4 border transition-colors duration-75 select-none touch-none bg-white/[0.025] border-white/[0.10] text-white/30 data-[pressed=1]:bg-red-500/[0.15] data-[pressed=1]:border-red-300/45 data-[pressed=1]:text-red-100/85"
          >
            <div className="flex flex-col items-center gap-1 opacity-85 pointer-events-none">
              <svg
                viewBox="0 0 44 54"
                className="w-7 h-9 sm:w-8 sm:h-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="6" y="10" width="32" height="36" rx="6" />
                <line x1="12" y1="19" x2="32" y2="19" />
                <line x1="12" y1="26" x2="32" y2="26" />
                <line x1="12" y1="33" x2="32" y2="33" />
                <line x1="12" y1="40" x2="32" y2="40" />
                <path d="M18 10 V4 H26 V10" />
              </svg>
              <span className="font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase leading-none">
                ТОРМОЗ
              </span>
            </div>
          </button>

          {/* Bottom-Right: Barely-visible square half-screen Gas Touch Zone */}
          <button
            ref={gasBtnRef}
            data-pressed="0"
            type="button"
            aria-label="Газ"
            {...bindTouchControl(gasPointers, setGas)}
            style={{
              right: 'max(10px, env(safe-area-inset-right, 10px))',
              bottom: 'max(10px, env(safe-area-inset-bottom, 10px))',
              height: 'clamp(120px, 36dvh, 215px)',
            }}
            className="fixed z-20 w-[45vw] max-w-[260px] rounded-xl flex flex-col items-end justify-end p-3.5 sm:p-4 border transition-colors duration-75 select-none touch-none bg-white/[0.025] border-white/[0.10] text-white/30 data-[pressed=1]:bg-white/[0.13] data-[pressed=1]:border-white/45 data-[pressed=1]:text-white/90"
          >
            <div className="flex flex-col items-center gap-1 opacity-85 pointer-events-none">
              <svg
                viewBox="0 0 44 58"
                className="w-7 h-9 sm:w-8 sm:h-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M13 5 H31 C34.5 5 37 7.8 36.5 11.5 L33.5 47 C33.2 50.5 30.5 53 27 53 H17 C13.5 53 10.8 50.5 10.5 47 L7.5 11.5 C7 7.8 9.5 5 13 5 Z" />
                <line x1="17" y1="13" x2="18" y2="45" />
                <line x1="22" y1="12" x2="22" y2="46" />
                <line x1="27" y1="13" x2="26" y2="45" />
              </svg>
              <span className="font-display font-bold text-[10px] sm:text-[11px] tracking-wider uppercase leading-none">
                ГАЗ
              </span>
            </div>
          </button>
        </>
      )}

      {/* Main Menu is now the iPhone 16 screen + parked scooter below */}

      {/* Shop Overlay */}
      {mode === 'shop' && (
        <div
          className="fixed inset-0 z-30 flex items-start justify-center p-3.5 sm:p-4 bg-[#0a0d12]/78 backdrop-blur-[2px] overflow-y-auto mobile-scroll"
          style={{
            paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
            paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
          }}
        >
          <div className="w-full max-w-2xl rounded-2xl bg-[#161c24]/95 border border-white/10 p-4 sm:p-6 shadow-2xl my-auto">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 sm:gap-4 mb-4 sm:mb-5">
              <div className="min-w-0">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                  Магазин самокатов
                </h2>
                <p className="text-sm text-white/65 font-mono-num mt-0.5 flex flex-wrap items-center gap-x-2">
                  <span>Баланс: 🪙 {Math.floor(save.coins).toLocaleString('ru-RU')}</span>
                  <span>·</span>
                  <span className="text-cyan-300 font-bold">
                    💎 {Math.floor(save.blackoff).toLocaleString('ru-RU')} blackoff
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 flex-wrap">
                <button
                  type="button"
                  onClick={openPaint}
                  className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-sky-500/18 hover:bg-sky-500/28 text-sky-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 border border-sky-400/40 transition whitespace-nowrap"
                >
                  <Settings2 className="w-4 h-4 text-sky-300" />
                  Кастомизация
                </button>
                <button
                  type="button"
                  onClick={openDonate}
                  className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 text-emerald-200 font-bold text-xs sm:text-sm flex items-center gap-1.5 border border-emerald-400/40 transition whitespace-nowrap"
                >
                  <Coins className="w-4 h-4 text-emerald-300" />
                  Донат
                </button>
                <button
                  type="button"
                  onClick={openCases}
                  className="h-9 sm:h-10 px-2.5 sm:px-3 rounded-xl bg-[#ffd34d]/18 hover:bg-[#ffd34d]/28 text-[#ffd34d] font-bold text-xs sm:text-sm flex items-center gap-1.5 border border-[#ffd34d]/40 transition whitespace-nowrap"
                >
                  <Package className="w-4 h-4" />
                  Кейс
                </button>
                <button
                  type="button"
                  onClick={openMenu}
                  className="h-9 sm:h-10 px-3 sm:px-3.5 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <ArrowLeft className="w-4 h-4" />
                  Назад
                </button>
              </div>
            </div>

            {donateShopNotice && (
              <div className="mb-3 rounded-xl bg-red-500/16 border border-red-400/40 px-3.5 py-2 flex items-center justify-between gap-2 text-xs text-[#ffb4ae] font-bold">
                <span>{donateShopNotice}</span>
                <button
                  type="button"
                  onClick={() => setDonateShopNotice('')}
                  className="text-white/70 hover:text-white text-xs font-extrabold"
                >
                  ✕
                </button>
              </div>
            )}

            {serverDiscounts.length > 0 && (
              <div className="mb-3 rounded-xl bg-emerald-500/14 border border-emerald-400/35 px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-emerald-300">
                  Акция от BLACK: действуют скидки до −
                  {Math.max(...serverDiscounts.map((d) => d.percent))}%!
                </span>
                <span className="font-mono-num font-extrabold text-emerald-200 shrink-0">
                  −{Math.max(...serverDiscounts.map((d) => d.percent))}%
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 max-h-[58dvh] overflow-y-auto pr-1 mobile-scroll">
              {SCOOTERS.map((s, idx) => {
                const owned = save.own.includes(s.id);
                const selected = save.cur === s.id;
                const isDonateScooter = typeof s.donatePrice === 'number' && s.donatePrice > 0;
                const discount =
                  !s.caseOnly && !isDonateScooter
                    ? getScooterDiscountInfo(s.id, s.price, serverDiscounts)
                    : { finalPrice: s.price, percent: 0, label: '' };
                const canAfford = isDonateScooter
                  ? save.blackoff >= (s.donatePrice ?? 0)
                  : save.coins >= discount.finalPrice;

                return (
                  <div
                    key={s.id}
                    className={`rounded-xl p-3 sm:p-4 flex flex-col items-center text-center border transition ${
                      selected
                        ? 'bg-[#202936] border-[#ff6a1a]'
                        : isDonateScooter
                          ? 'bg-[#17222c] border-cyan-400/30 hover:border-cyan-300/60'
                          : 'bg-[#1b222c] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div className="relative w-full h-28 sm:h-32 rounded-lg bg-[#e8edf3] flex items-center justify-center p-2 mb-3 overflow-hidden">
                      <ScooterThumb
                        scooter={s}
                        paint={owned ? save.paints?.[s.id] : undefined}
                        fetchPriority={idx < 6 ? 'high' : 'auto'}
                        className="w-full h-full object-contain drop-shadow-sm"
                      />
                      {Boolean(s.isNew) && (
                        <span
                          className={`absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded-md text-white font-display font-extrabold text-[10px] shadow ${
                            s.id === 'g4custom'
                              ? 'bg-rose-500'
                              : s.id === 'g5'
                                ? 'bg-red-500'
                                : s.id === 'xiaomi'
                                  ? 'bg-orange-500'
                                  : s.id === 'ec02'
                                    ? 'bg-amber-500'
                                    : s.id === 'thunder1'
                                      ? 'bg-indigo-500'
                                      : s.id === 'lx11'
                                        ? 'bg-emerald-600'
                                        : 'bg-sky-500'
                          }`}
                        >
                          НОВИНКА
                        </span>
                      )}
                      {isDonateScooter && !owned && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-cyan-500 text-[#04141d] font-display font-black text-[10px] shadow">
                          💎 ДОНАТ
                        </span>
                      )}
                      {discount.percent > 0 && !owned && (
                        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-md bg-emerald-500 text-[#04170d] font-mono-num font-black text-[10px] shadow">
                          −{discount.percent}%
                        </span>
                      )}
                    </div>

                    <div className="font-display font-bold text-base sm:text-lg text-white leading-tight">
                      {s.name}
                    </div>
                    {(() => {
                      const activeVescId = owned
                        ? getScooterEquippedVesc(save.scooterVescs, s.id, save.vesc.includes(s.id))
                        : 'stock';
                      const hasMotor = owned && save.motors.includes(s.id);
                      const stats = getEffectiveScooterStats(
                        s,
                        activeVescId,
                        hasMotor,
                        owned ? getScooterEquippedAkb(save.scooterAkbs, s.id) : 'stock'
                      );
                      return (
                        <div className="text-xs text-white/65 mt-1 mb-2.5 font-mono-num">
                          до {stats.maxKmh} км/ч · Газ ×{stats.power} · ×{s.multiplier}
                        </div>
                      );
                    })()}

                    {s.scrapeKind === 'bugel' ? (
                      <div className="mb-2.5 text-[10px] font-bold text-amber-300 bg-amber-500/12 border border-amber-400/25 rounded-md px-2 py-0.5">
                        ⚡ Чирк бугелем ×1.45
                      </div>
                    ) : s.scrapeKind === 'fender' ? (
                      <div className="mb-2.5 text-[10px] font-bold text-amber-300 bg-amber-500/12 border border-amber-400/25 rounded-md px-2 py-0.5">
                        ⚡ Чирк крылом ×1.45
                      </div>
                    ) : null}

                    {selected ? (
                      <div className="mt-auto w-full h-10 rounded-lg bg-[#ff6a1a]/15 text-[#ff8b4a] font-bold text-sm flex items-center justify-center">
                        Выбран
                      </div>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => handlePickScooter(s.id)}
                        className="mt-auto w-full h-10 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white font-bold text-sm transition"
                      >
                        Выбрать
                      </button>
                    ) : s.caseOnly ? (
                      <button
                        type="button"
                        onClick={openCases}
                        className="mt-auto w-full h-10 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/55 text-rose-200 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition"
                      >
                        <Package className="w-3.5 h-3.5 shrink-0 text-rose-300" />
                        Только в кейсе (3%)
                      </button>
                    ) : isDonateScooter ? (
                      <button
                        type="button"
                        disabled={donateShopBusyId === s.id}
                        onClick={() => {
                          if (canAfford) {
                            void handleBuyDonateScooter(s.id);
                          } else {
                            openDonate();
                          }
                        }}
                        className={`mt-auto w-full h-10 rounded-lg font-extrabold text-xs sm:text-sm font-mono-num transition flex items-center justify-center gap-1.5 ${
                          canAfford
                            ? 'bg-cyan-500 hover:bg-cyan-400 text-[#04141d] shadow-md'
                            : 'bg-cyan-500/18 hover:bg-cyan-500/28 border border-cyan-400/45 text-cyan-200'
                        }`}
                      >
                        {donateShopBusyId === s.id ? (
                          <span>Покупка...</span>
                        ) : (
                          <span>
                            💎 {(s.donatePrice ?? 0).toLocaleString('ru-RU')} blackoff
                          </span>
                        )}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => handleBuyScooter(s.id)}
                        className={`mt-auto w-full h-10 rounded-lg text-white font-bold text-sm font-mono-num transition flex items-center justify-center gap-1.5 ${
                          discount.percent > 0
                            ? 'bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40'
                            : 'bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 disabled:hover:bg-[#ff6a1a]'
                        }`}
                      >
                        {discount.percent > 0 ? (
                          <>
                            <span className="line-through text-white/60 text-xs">
                              {s.price.toLocaleString('ru-RU')}
                            </span>
                            <span>{discount.finalPrice.toLocaleString('ru-RU')}</span>
                          </>
                        ) : (
                          <span>Купить {s.price.toLocaleString('ru-RU')}</span>
                        )}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={startGame}
                className="w-full sm:w-auto px-7 h-11 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white font-display font-bold text-base flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4 fill-current" />
                Кататься на {currentScooter.name}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Motocross Helmets & 5 000 Coin Roulette Menu */}
      {mode === 'helmets' && (
        <HelmetMenu
          coins={save.coins}
          ownedHelmets={save.helmets}
          currentHelmet={save.curH}
          onSpinStart={handleSpinStart}
          onSpinFinish={handleSpinFinish}
          onEquipHelmet={handleEquipHelmet}
          onBack={openMenu}
          onPlay={startGame}
        />
      )}

      {/* Streetwear & Stunt Outfits + Complete Sets Wardrobe */}
      {mode === 'outfits' && (
        <OutfitModal
          coins={save.coins}
          ownedOutfits={save.outfits}
          ownedHelmets={save.helmets}
          equippedOutfit={save.curO}
          equippedHelmet={save.curH}
          scooterAccent={currentScooter.accent}
          helmet={currentHelmet}
          onBack={openMenu}
          onStartPlay={startGame}
          onPickOutfit={handlePickOutfit}
          onBuyOutfit={handleBuyOutfit}
          onEquipSet={handleEquipSet}
          onBuySet={handleBuySet}
        />
      )}

      {/* Crash / Game Over Overlay */}
      {mode === 'crash' && crashOverlay && (
        <div
          className="fixed inset-0 z-30 flex items-start justify-center p-4 bg-[#0a0d12]/74 backdrop-blur-[2px] overflow-y-auto mobile-scroll"
          style={{
            paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
            paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
          }}
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#161c24]/95 border border-white/10 p-6 text-center shadow-2xl my-auto">
            <h2 className="font-display text-3xl font-black text-white mb-2">Упал!</h2>
            <p className="text-sm text-[#ff7b72] font-semibold mb-1 font-mono-num">
              Трюк не засчитан: −{lostCoins.toLocaleString('ru-RU')} блексов
            </p>
            <p className="text-sm text-white/75 mb-6 font-mono-num">
              Блексы: <b className="text-white">{Math.floor(save.coins).toLocaleString('ru-RU')}</b>
            </p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={startGame}
                className="w-full h-12 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white font-display font-bold text-lg flex items-center justify-center gap-2 transition"
              >
                <RotateCcw className="w-5 h-5" />
                Ещё раз
              </button>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={openShop}
                  className="h-11 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  Самокаты
                </button>
                <button
                  type="button"
                  onClick={openOutfits}
                  className="h-11 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <Shirt className="w-4 h-4 shrink-0 text-[#ff8b4a]" />
                  Одежда
                </button>
                <button
                  type="button"
                  onClick={openHelmets}
                  className="h-11 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 border border-white/10 transition whitespace-nowrap"
                >
                  <Shield className="w-4 h-4 shrink-0 text-[#ff8b4a]" />
                  Шлемы
                </button>
              </div>
              <button
                type="button"
                onClick={openMenu}
                className="w-full h-10 rounded-xl bg-white/6 hover:bg-white/12 text-white/85 font-bold text-sm flex items-center justify-center gap-2 border border-white/10 transition"
              >
                <Home className="w-4 h-4" />
                В главное меню
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Settings & Admin Panel Modal */}
      {settingsOpen && (
        <SettingsModal
          muted={muted}
          onToggleMute={toggleMute}
          mapId={mapId}
          onSelectMap={handleSelectMap}
          timeOfDay={timeOfDay}
          onToggleTimeOfDay={toggleTimeOfDay}
          weather={weather}
          onSelectWeather={handleSelectWeather}
          currentScooterName={currentScooter.name}
          currentOutfitName={currentOutfit.name}
          currentHelmetName={currentHelmet.name}
          onOpenShop={openShop}
          onOpenOutfits={openOutfits}
          onOpenHelmets={openHelmets}
          onOpenTutorial={openTutorial}
          onOpenPromo={openPromo}
          totalPlayers={totalPlayers}
          coins={save.coins}
          blackoff={save.blackoff}
          authUser={authUser}
          currentScooterId={save.cur}
          ownedScooters={save.own}
          ownedVesc={save.vesc}
          ownedMotors={save.motors}
          ownedScootersCount={save.own.length}
          ownedHelmetsCount={save.helmets.length}
          ownedOutfitsCount={save.outfits.length}
          initialPayLink={adminPayLink}
          onAddCoins={handleBankCoins}
          onRemoveCoins={handleRemoveCoins}
          onResetCoins={handleResetCoins}
          onSetCoins={handleSetCoins}
          onAddBlackoff={handleAddBlackoff}
          onRemoveBlackoff={handleRemoveBlackoff}
          onResetBlackoff={handleResetBlackoff}
          onSetBlackoff={handleSetBlackoff}
          onSetSelfVip={handleSetSelfVip}
          onAdminSelectScooter={handleAdminSelectScooter}
          onAdminUnlockAllScooters={handleAdminUnlockAllScooters}
          onFullResetSelf={handleFullResetSelf}
          onLogout={handleLogout}
          onOpenReceiveWallet={() => openTransfers('receive')}
          onLiveFeedChanged={refreshLiveFeed}
          onClose={() => {
            setSettingsOpen(false);
            setAdminPayLink('');
          }}
        />
      )}
      {/* Kicked by Admin Notice Modal */}
      {kickNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0a0d12]/85 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-2xl bg-[#161c24] border border-red-400/45 p-6 text-center shadow-2xl">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 border border-red-400/40 flex items-center justify-center mx-auto mb-3">
              <UserX className="w-6 h-6 text-[#ff7b72]" />
            </div>
            <h3 className="font-display text-xl font-black text-white mb-1.5">
              Тебя кикнул админ
            </h3>
            <p className="text-xs text-white/75 mb-1">
              Администратор: <b className="text-white">{kickNotice.by}</b>
            </p>
            <p className="text-xs text-[#ff938b] font-semibold bg-red-500/12 border border-red-400/25 rounded-lg px-3 py-2 my-3">
              Причина: {kickNotice.reason}
            </p>
            {kickNotice.until > Date.now() && (
              <p className="text-xs text-white/60 mb-3 font-mono-num">
                Доступ закрыт ещё ~
                {Math.max(1, Math.ceil((kickNotice.until - Date.now()) / 60_000))} мин.
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                setKickNotice(null);
                if (!authUser && hasDeviceRegistered()) {
                  setAuthInitTab('login');
                  setAuthOpen(true);
                }
              }}
              className="w-full h-10 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold text-sm transition"
            >
              Понятно
            </button>
          </div>
        </div>
      )}
      {antiCheatNotice && (
        <div
          className="fixed left-1/2 -translate-x-1/2 z-[110] w-[92vw] max-w-md rounded-xl bg-red-950/95 border border-red-400/50 px-4 py-2.5 text-xs font-bold text-red-100 shadow-2xl flex items-center justify-between gap-3"
          style={{ top: 'max(14px, env(safe-area-inset-top, 14px))' }}
        >
          <span>🛡️ Анти-чит: {antiCheatNotice}</span>
          <button
            type="button"
            onClick={() => setAntiCheatNotice('')}
            className="text-red-200 hover:text-white font-black shrink-0"
          >
            ✕
          </button>
        </div>
      )}
      {/* Scooter Case Opening Modal (300,000 coins) */}
      {casesOpen && (
        <CaseModal
          coins={save.coins}
          ownedScooters={save.own}
          onSpendForCase={handleSpendForCase}
          onCaseWin={handleCaseWin}
          onEquipAndPlay={handleEquipAndPlayCase}
          onBack={() => setCasesOpen(false)}
        />
      )}
      {/* Donate Shop Modal (Telegram @durov0113) */}
      {donateOpen && (
        <DonateModal
          coins={save.coins}
          blackoff={save.blackoff}
          vip={save.vip}
          user={authUser}
          ownedScooters={save.own}
          busyScooterId={donateShopBusyId}
          shopNotice={donateShopNotice}
          onBuyBlackoffScooter={handleBuyDonateScooter}
          onOrdersSynced={({ blackoff, vip, coins }) => {
            setSave((prev) => ({
              ...prev,
              blackoff: Math.max(prev.blackoff, blackoff),
              vip: prev.vip || vip,
              coins: Math.max(prev.coins, coins),
            }));
          }}
          onOpenRegister={() => openAuth('register')}
          onClose={() => setDonateOpen(false)}
        />
      )}
      {/* Coin Transfer & Wallet Modal */}
      {transferOpen && (
        <TransferModal
          coins={save.coins}
          initialTab={transferInitTab}
          initialPrefill={transferPrefill}
          onDeductCoins={handleDeductTransferCoins}
          onCreditCoins={handleBankCoins}
          onClose={() => setTransferOpen(false)}
        />
      )}
      {/* Controls Tutorial Overlay */}
      {tutorialOpen && <ControlTutorialOverlay onClose={closeTutorial} />}
      {/* Promo Codes Modal */}
      {promoOpen && (
        <PromoModal
          coins={save.coins}
          onClaimCoins={handleBankCoins}
          onClose={() => setPromoOpen(false)}
        />
      )}
      {/* Registration / Login / Account Modal */}
      {authOpen && (
        <AuthModal
          user={authUser}
          currentSave={save}
          myRank={myRank}
          initialTab={authInitTab}
          allowDefer={!authUser && !hasDeviceRegistered()}
          onAuthSuccess={handleAuthSuccess}
          onLogout={handleLogout}
          onDeleteAccount={handleDeleteAccount}
          onOpenLeaderboard={openLeaderboard}
          onClose={() => {
            if (!authUser && hasDeviceRegistered()) return;
            if (!authUser) {
              try {
                sessionStorage.setItem('bs_auth_prompt_skipped', '1');
              } catch {
                // Ignore storage write errors
              }
            }
            setAuthOpen(false);
          }}
        />
      )}
      {/* Wealth Leaderboard Modal */}
      {leaderboardOpen && (
        <LeaderboardModal
          user={authUser}
          localCoins={save.coins}
          bestRun={save.bestRun}
          curScooter={save.cur}
          vip={save.vip}
          onOpenRegister={() => openAuth('register')}
          onRankLoaded={setMyRank}
          onClose={() => setLeaderboardOpen(false)}
        />
      )}
      {/* Scooter Customization Modal (Paint, Headlights, Underglow, VESC, 2nd Motor, АКБ) */}
      {paintOpen && (
        <PaintModal
          coins={save.coins}
          currentScooterId={save.cur}
          ownedScooters={save.own}
          paints={save.paints ?? {}}
          ownedLights={save.lights}
          currentLight={save.curLight}
          ownedUnderglows={save.underglows}
          currentUnderglow={save.curUnderglow}
          scooterAkbs={save.scooterAkbs}
          scooterVescs={save.scooterVescs}
          ownedVesc={save.vesc}
          ownedMotors={save.motors}
          onSetPaint={handleSetPaint}
          onSelectLight={handleSelectLight}
          onBuyLight={handleBuyLight}
          onSelectUnderglow={handleSelectUnderglow}
          onBuyUnderglow={handleBuyUnderglow}
          onBuyVescToInventory={handleBuyVescToInventory}
          onBuyAkbToInventory={handleBuyAkbToInventory}
          onCompleteDeckInstall={handleCompleteDeckInstall}
          onDeductCoins={handleDeductTransferCoins}
          onCompleteMotorInstall={handleCompleteMotorInstall}
          onSelectScooter={handlePickScooter}
          onClose={() => setPaintOpen(false)}
        />
      )}
      {/* iPhone 16 Main Menu & In-Game Overlay + Waiting Scooter & Rider */}
      {(mode === 'menu' || phoneOpen) && (
        <PhoneOverlay
          isMainMenu={mode === 'menu'}
          coins={save.coins}
          blackoff={save.blackoff}
          bestRun={save.bestRun}
          vip={save.vip}
          totalPlayers={totalPlayers}
          onlinePlayersCount={onlinePlayersCount}
          authUser={authUser}
          currentScooterId={save.cur}
          ownedScooters={save.own}
          paints={save.paints ?? {}}
          currentLight={save.curLight}
          currentUnderglow={save.curUnderglow}
          scooterAkbs={save.scooterAkbs}
          scooterVescs={save.scooterVescs}
          ownedVesc={save.vesc}
          ownedMotors={save.motors}
          ownedHelmetsCount={save.helmets.length}
          ownedOutfitsCount={save.outfits.length}
          ownedHelmets={save.helmets}
          ownedOutfits={save.outfits}
          currentHelmetId={save.curH}
          currentOutfitId={save.curO}
          onSelectHelmet={handleEquipHelmet}
          onSelectOutfit={handlePickOutfit}
          mapId={mapId}
          timeOfDay={timeOfDay}
          weather={weather}
          muted={muted}
          phoneSettings={phoneSettings}
          onUpdatePhoneSettings={setPhoneSettings}
          missions={missions}
          onClaimMission={handleClaimMission}
          onResetMissions={handleResetMissions}
          incomingTrades={incomingTrades}
          outgoingTrades={outgoingTrades}
          tradePlayers={tradePlayers}
          onRefreshTrades={() => {
            void refreshTrades();
          }}
          onOpenIncomingTrade={(tr) => {
            setTradeActionError('');
            setActiveIncomingTradeModal(tr);
          }}
          onSelectScooter={handlePickScooter}
          onSellScooterGov={handleSellScooterGov}
          onTradeScooter={handleTradeScooter}
          onToggleTimeOfDay={toggleTimeOfDay}
          onSelectMap={handleSelectMap}
          onSelectWeather={handleSelectWeather}
          onToggleMute={toggleMute}
          onOpenShop={openShop}
          onOpenPaint={openPaint}
          onOpenCases={openCases}
          onOpenOutfits={openOutfits}
          onOpenHelmets={openHelmets}
          onOpenLeaderboard={openLeaderboard}
          onOpenAuth={() => openAuth('register')}
          onOpenDonate={openDonate}
          onOpenTransfers={() => openTransfers('send')}
          onOpenPromo={openPromo}
          onOpenTutorial={openTutorial}
          onOpenFullAdminSettings={openSettings}
          onFullResetGame={handleFullResetGameFromPhone}
          onAddCoins={handleBankCoins}
          onRemoveCoins={handleRemoveCoins}
          onResetCoins={handleResetCoins}
          onSetCoins={handleSetCoins}
          onAddBlackoff={handleAddBlackoff}
          onRemoveBlackoff={handleRemoveBlackoff}
          onResetBlackoff={handleResetBlackoff}
          onSetBlackoff={handleSetBlackoff}
          onSetSelfVip={handleSetSelfVip}
          onAdminSelectScooter={handleAdminSelectScooter}
          onAdminUnlockAllScooters={handleAdminUnlockAllScooters}
          onLogout={handleLogout}
          serverEvents={serverEvents}
          serverDiscounts={serverDiscounts}
          onRefreshLiveFeed={refreshLiveFeed}
          onRideNow={startGame}
          onClose={() => setPhoneOpen(false)}
        />
      )}

      {/* Fullscreen Incoming Player-to-Player Trade Modal */}
      {activeIncomingTradeModal && (
        <div
          className="fixed inset-0 z-[120] bg-[#06090f]/95 backdrop-blur-xl flex flex-col justify-between p-4 sm:p-6 overflow-y-auto mobile-scroll"
          style={{
            paddingTop: 'max(16px, env(safe-area-inset-top, 16px))',
            paddingBottom: 'max(16px, env(safe-area-inset-bottom, 16px))',
          }}
        >
          <div className="w-full max-w-3xl mx-auto flex-1 flex flex-col justify-between gap-4">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                  Входящий обмен
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-black text-white leading-tight">
                  @{activeIncomingTradeModal.fromUsername} предлагает обмен
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDismissedTradeIds((prev) =>
                    prev.includes(activeIncomingTradeModal.id)
                      ? prev
                      : [...prev, activeIncomingTradeModal.id]
                  );
                  setActiveIncomingTradeModal(null);
                }}
                className="h-10 px-3.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold shrink-0"
              >
                Позже
              </button>
            </div>

            {/* Two Fullscreen Comparison Panels */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 my-auto">
              {/* What sender adds */}
              <div className="rounded-3xl bg-[#111927] border border-emerald-400/35 p-4 sm:p-5 space-y-3 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-emerald-300">
                    Что добавляет @{activeIncomingTradeModal.fromUsername} (ты получишь)
                  </div>
                  <ArrowLeftRight className="w-4 h-4 text-emerald-400 shrink-0" />
                </div>

                {activeIncomingTradeModal.giveScooters.length === 0 &&
                activeIncomingTradeModal.giveCoins === 0 ? (
                  <div className="rounded-2xl bg-black/25 border border-white/10 p-4 text-sm text-white/60 text-center">
                    Ничего не добавлено
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeIncomingTradeModal.giveScooters.map((scId) => {
                      const sc = getScooter(scId as ScooterId);
                      return (
                        <div
                          key={scId}
                          className="rounded-2xl bg-black/30 border border-white/10 p-2.5 flex items-center gap-3"
                        >
                          <div className="w-16 h-16 rounded-xl bg-[#e8edf3] p-1 shrink-0 flex items-center justify-center">
                            <ScooterThumb scooter={sc} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-extrabold text-base text-white truncate">
                              {sc.name}
                            </div>
                            <div className="text-xs text-white/65 font-mono-num">
                              до {sc.maxKmh} км/ч · ×{sc.multiplier}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {activeIncomingTradeModal.giveCoins > 0 && (
                      <div className="rounded-2xl bg-emerald-500/15 border border-emerald-400/35 p-3 flex items-center justify-between">
                        <span className="text-sm font-bold text-emerald-200">Блексы тебе:</span>
                        <span className="font-mono-num text-xl font-black text-emerald-300">
                          +{activeIncomingTradeModal.giveCoins.toLocaleString('ru-RU')} 🪙
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* What sender wants from you */}
              <div className="rounded-3xl bg-[#111927] border border-amber-400/35 p-4 sm:p-5 space-y-3 shadow-xl">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-amber-300">
                    Что хочет от тебя (ты отдашь)
                  </div>
                  <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                </div>

                {activeIncomingTradeModal.wantScooters.length === 0 &&
                activeIncomingTradeModal.wantCoins === 0 ? (
                  <div className="rounded-2xl bg-black/25 border border-white/10 p-4 text-sm text-emerald-300 font-bold text-center">
                    Подарок! Ничего отдавать не нужно
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {activeIncomingTradeModal.wantScooters.map((scId) => {
                      const sc = getScooter(scId as ScooterId);
                      return (
                        <div
                          key={scId}
                          className="rounded-2xl bg-black/30 border border-white/10 p-2.5 flex items-center gap-3"
                        >
                          <div className="w-16 h-16 rounded-xl bg-[#e8edf3] p-1 shrink-0 flex items-center justify-center">
                            <ScooterThumb scooter={sc} paint={save.paints?.[sc.id]} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-extrabold text-base text-white truncate">
                              {sc.name}
                            </div>
                            <div className="text-xs text-white/65 font-mono-num">
                              до {sc.maxKmh} км/ч · ×{sc.multiplier}
                            </div>
                          </div>
                        </div>
                      );
                    })}

                    {activeIncomingTradeModal.wantCoins > 0 && (
                      <div className="rounded-2xl bg-amber-500/15 border border-amber-400/35 p-3 flex items-center justify-between">
                        <span className="text-sm font-bold text-amber-200">Твои блексы:</span>
                        <span className="font-mono-num text-xl font-black text-amber-300">
                          -{activeIncomingTradeModal.wantCoins.toLocaleString('ru-RU')} 🪙
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Footer Action Buttons */}
            <div className="space-y-3 pt-2 border-t border-white/10">
              {tradeActionError && (
                <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-4 py-2.5 text-sm font-bold text-rose-200 text-center">
                  {tradeActionError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={tradeActionBusy}
                  onClick={() => void handleAcceptIncomingTrade(activeIncomingTradeModal)}
                  className="h-14 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white font-display font-black text-lg shadow-lg transition"
                >
                  {tradeActionBusy ? 'Выполняем обмен...' : 'Принять обмен'}
                </button>
                <button
                  type="button"
                  disabled={tradeActionBusy}
                  onClick={() => void handleDeclineIncomingTrade(activeIncomingTradeModal)}
                  className="h-14 rounded-2xl bg-rose-600/85 hover:bg-rose-500 disabled:opacity-50 text-white font-display font-bold text-lg border border-rose-400/40 transition"
                >
                  Отклонить
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
