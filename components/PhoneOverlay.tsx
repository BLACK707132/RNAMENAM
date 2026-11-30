import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BatteryCharging,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Crown,
  Flame,
  HelpCircle,
  Map as MapIcon,
  Moon,
  Package,
  Palette,
  Percent,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Settings,
  Shield,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Signal,
  Sun,
  Swords,
  Ticket,
  Trash2,
  Trophy,
  User,
  Users,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  getEffectiveScooterStats,
  getScooter,
  getScooterEquippedAkb,
  getScooterEquippedVesc,
  getScooterVesc,
  SCOOTERS,
  type LightId,
  type ScooterAkbMap,
  type ScooterId,
  type ScooterPaintMap,
  type ScooterVescMap,
  type UnderglowId,
} from '../data/scooters';
import { getHelmet, type HelmetId } from '../data/helmets';
import { getOutfit, type OutfitId } from '../data/outfits';
import { MAPS, WEATHERS, type MapId, type TimeOfDay, type WeatherId } from '../data/maps';
import { ScooterThumb } from './PaintModal';
import { AdminPanelBody } from './AdminPanelBody';
import { RiderAvatarStage } from './RiderAvatarStage';
import {
  generateTradeOffers,
  getGovSellPrice,
  getScooterMarketValue,
  MISSIONS,
  PHONE_WALLPAPERS,
  type MissionId,
  type MissionProgressMap,
  type PhoneSettings,
  type PhoneWallpaperId,
} from '../utils/phoneData';
import {
  createTradeOffer,
  declineTradeOffer,
  deleteServerEvent,
  getStoredAdminSession,
  publishServerEvent,
  type AuthUser,
  type P2PTradeOffer,
  type ServerDiscountItem,
  type ServerEventItem,
  type TradePlayerSummary,
} from '../utils/accountApi';
import { sound } from '../utils/sound';
import { PWAInstallButton } from './PWAInstallButton';

export type PhoneAppId =
  | 'home'
  | 'garage'
  | 'trade'
  | 'events'
  | 'missions'
  | 'settings'
  | 'admin';

interface PhoneOverlayProps {
  coins: number;
  blackoff?: number;
  bestRun: number;
  vip: boolean;
  totalPlayers: number;
  onlinePlayersCount: number;
  authUser: AuthUser | null;
  currentScooterId: ScooterId;
  ownedScooters: ScooterId[];
  paints: ScooterPaintMap;
  currentLight: LightId;
  currentUnderglow: UnderglowId;
  scooterAkbs: ScooterAkbMap;
  scooterVescs?: ScooterVescMap;
  ownedVesc: ScooterId[];
  ownedMotors: ScooterId[];
  ownedHelmetsCount: number;
  ownedOutfitsCount: number;
  ownedHelmets: HelmetId[];
  ownedOutfits: OutfitId[];
  currentHelmetId: HelmetId;
  currentOutfitId: OutfitId;
  onSelectHelmet: (id: HelmetId) => void;
  onSelectOutfit: (id: OutfitId) => void;
  mapId: MapId;
  timeOfDay: TimeOfDay;
  weather: WeatherId;
  muted: boolean;
  phoneSettings: PhoneSettings;
  onUpdatePhoneSettings: (next: PhoneSettings) => void;
  missions: MissionProgressMap;
  onClaimMission: (id: MissionId, reward: number) => void;
  onResetMissions: () => void;
  incomingTrades: P2PTradeOffer[];
  outgoingTrades: P2PTradeOffer[];
  tradePlayers: TradePlayerSummary[];
  onRefreshTrades: () => void;
  onOpenIncomingTrade: (trade: P2PTradeOffer) => void;
  onSelectScooter: (id: ScooterId) => void;
  onSellScooterGov: (id: ScooterId, payout: number) => void;
  onTradeScooter: (giveId: ScooterId, wantId: ScooterId, coinDiff: number) => void;
  onToggleTimeOfDay: () => void;
  onSelectMap: (id: MapId) => void;
  onSelectWeather: (id: WeatherId) => void;
  onToggleMute: () => void;
  isMainMenu?: boolean;
  onOpenShop: () => void;
  onOpenPaint: () => void;
  onOpenCases: () => void;
  onOpenOutfits: () => void;
  onOpenHelmets: () => void;
  onOpenLeaderboard: () => void;
  onOpenAuth: () => void;
  onOpenDonate: () => void;
  onOpenTransfers: () => void;
  onOpenPromo: () => void;
  onOpenTutorial: () => void;
  onOpenFullAdminSettings: () => void;
  onFullResetGame: () => void;
  onAddCoins: (amount: number) => void;
  onRemoveCoins: (amount: number) => void;
  onResetCoins: () => void;
  onSetCoins: (amount: number) => void;
  onAddBlackoff?: (amount: number) => void;
  onRemoveBlackoff?: (amount: number) => void;
  onResetBlackoff?: () => void;
  onSetBlackoff?: (amount: number) => void;
  onSetSelfVip: (vip: boolean) => void;
  onAdminSelectScooter: (id: ScooterId) => void;
  onAdminUnlockAllScooters: () => void;
  onLogout: () => void;
  serverEvents?: ServerEventItem[];
  serverDiscounts?: ServerDiscountItem[];
  onRefreshLiveFeed?: () => void;
  onRideNow: () => void;
  onClose: () => void;
}



const UPCOMING_UPDATES = [
  {
    id: 'upd_park',
    title: 'Карта «Скейт-парк и Промзона»',
    tag: 'Скоро · Обновление 1',
    icon: MapIcon,
    accent: 'text-sky-400',
    desc: 'Трамплины, разгонные рампы, длинные перила и ночные споты для вилли и прыжков.',
  },
  {
    id: 'upd_duel',
    title: 'Онлайн-дуэли 1 на 1 по @юз',
    tag: 'В разработке · Обновление 2',
    icon: Swords,
    accent: 'text-emerald-400',
    desc: 'Вызовы других игроков на дистанцию вилли на заднем колесе со ставкой в блексах.',
  },
  {
    id: 'upd_clans',
    title: 'Кланы и Совместная катка',
    tag: 'В планах · Обновление 3',
    icon: Users,
    accent: 'text-amber-400',
    desc: 'Команды стантеров, общий рейтинг клубов и совместные заезды на одной трассе.',
  },
  {
    id: 'upd_tune',
    title: 'Детальный тюнинг и новые трюки',
    tag: 'В планах · Обновление 4',
    icon: Zap,
    accent: 'text-orange-400',
    desc: 'Замена рулей, гидравлических тормозов, бугелей, амортизаторов и стойка на одной пеге.',
  },
] as const;

export function PhoneOverlay({
  coins,
  blackoff = 0,
  bestRun,
  vip,
  totalPlayers,
  onlinePlayersCount,
  authUser,
  currentScooterId,
  ownedScooters,
  paints,
  currentLight,
  currentUnderglow,
  scooterAkbs,
  scooterVescs = {},
  ownedVesc,
  ownedMotors,
  ownedHelmetsCount,
  ownedOutfitsCount,
  ownedHelmets,
  ownedOutfits,
  currentHelmetId,
  currentOutfitId,
  onSelectHelmet,
  onSelectOutfit,
  mapId,
  timeOfDay,
  weather,
  muted,
  phoneSettings,
  onUpdatePhoneSettings,
  missions,
  onClaimMission,
  onResetMissions,
  incomingTrades,
  outgoingTrades,
  tradePlayers,
  onRefreshTrades,
  onOpenIncomingTrade,
  onSelectScooter,
  onSellScooterGov,
  onTradeScooter,
  onToggleTimeOfDay,
  onSelectMap,
  onSelectWeather,
  onToggleMute,
  isMainMenu = false,
  onOpenShop,
  onOpenPaint,
  onOpenCases,
  onOpenOutfits,
  onOpenHelmets,
  onOpenLeaderboard,
  onOpenAuth,
  onOpenDonate,
  onOpenTransfers,
  onOpenPromo,
  onOpenTutorial,
  onOpenFullAdminSettings,
  onFullResetGame,
  onAddCoins,
  onRemoveCoins,
  onResetCoins,
  onSetCoins,
  onAddBlackoff,
  onRemoveBlackoff,
  onResetBlackoff,
  onSetBlackoff,
  onSetSelfVip,
  onAdminSelectScooter,
  onAdminUnlockAllScooters,
  onLogout,
  serverEvents = [],
  serverDiscounts = [],
  onRefreshLiveFeed,
  onRideNow,
  onClose,
}: PhoneOverlayProps) {
  const [activeApp, setActiveApp] = useState<PhoneAppId>('home');
  const [isBlackAdmin, setIsBlackAdmin] = useState<boolean>(() => {
    const s = getStoredAdminSession();
    return Boolean(s && s.staffId === 'black' && s.role === 'owner');
  });
  const [eventTitleInput, setEventTitleInput] = useState('');
  const [eventTagInput, setEventTagInput] = useState('Ивент от BLACK');
  const [eventDescInput, setEventDescInput] = useState('');
  const [eventBusy, setEventBusy] = useState(false);
  const [eventNotice, setEventNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [nowClock, setNowClock] = useState<string>(() => {
    const d = new Date();
    return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  });
  const [deviceBatteryPct, setDeviceBatteryPct] = useState<number | null>(null);
  const [deviceCharging, setDeviceCharging] = useState<boolean | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : false
  );

  // Garage state
  const [confirmGovId, setConfirmGovId] = useState<ScooterId | null>(null);

  // Online P2P Trade state (@юз игрока)
  const [p2pTargetUsername, setP2pTargetUsername] = useState('');
  const [p2pGiveScooters, setP2pGiveScooters] = useState<ScooterId[]>([]);
  const [p2pGiveCoinsInput, setP2pGiveCoinsInput] = useState('');
  const [p2pWantScooters, setP2pWantScooters] = useState<ScooterId[]>([]);
  const [p2pWantCoinsInput, setP2pWantCoinsInput] = useState('');
  const [p2pBusy, setP2pBusy] = useState(false);
  const [p2pError, setP2pError] = useState('');
  const [p2pSentNotice, setP2pSentNotice] = useState('');

  // Offline Trade-In fallback state
  const [tradeGiveId, setTradeGiveId] = useState<ScooterId>(() => {
    const nonC3 = ownedScooters.find((id) => id !== 'c3');
    return nonC3 ?? 'c3';
  });
  const [customWantId, setCustomWantId] = useState<ScooterId>(() => {
    const other = SCOOTERS.find(
      (s) => s.id !== 'c3' && !s.donatePrice && !s.caseOnly && !ownedScooters.includes(s.id)
    );
    return other?.id ?? 'g2';
  });

  // Settings reset confirmation & helmet/outfit picker
  const [confirmGameReset, setConfirmGameReset] = useState(false);
  const [avatarCustomizeOpen, setAvatarCustomizeOpen] = useState(false);

  // Real-time clock + browser battery API
  useEffect(() => {
    const updateClock = () => {
      const d = new Date();
      setNowClock(d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }));
    };
    updateClock();
    const clockId = window.setInterval(updateClock, 4000);

    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    let batteryCleanup: (() => void) | null = null;
    const nav = navigator as Navigator & {
      getBattery?: () => Promise<{
        level: number;
        charging: boolean;
        addEventListener: (ev: string, fn: () => void) => void;
        removeEventListener: (ev: string, fn: () => void) => void;
      }>;
    };
    if (typeof nav.getBattery === 'function') {
      nav
        .getBattery()
        .then((bat) => {
          const syncBat = () => {
            setDeviceBatteryPct(Math.round(bat.level * 100));
            setDeviceCharging(bat.charging);
          };
          syncBat();
          bat.addEventListener('levelchange', syncBat);
          bat.addEventListener('chargingchange', syncBat);
          batteryCleanup = () => {
            bat.removeEventListener('levelchange', syncBat);
            bat.removeEventListener('chargingchange', syncBat);
          };
        })
        .catch(() => {
          // Ignore if blocked
        });
    }

    const onEsc = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && !isMainMenu) onClose();
    };
    window.addEventListener('keydown', onEsc);

    return () => {
      window.clearInterval(clockId);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('keydown', onEsc);
      batteryCleanup?.();
    };
  }, [onClose, isMainMenu]);

  // Simulated battery gentle charge / slow drain while using phone
  useEffect(() => {
    const id = window.setInterval(() => {
      onUpdatePhoneSettings({
        ...phoneSettings,
        simBattery: phoneSettings.charging
          ? Math.min(100, phoneSettings.simBattery + 2)
          : Math.max(8, phoneSettings.simBattery - 1),
      });
    }, 35000);
    return () => window.clearInterval(id);
  }, [phoneSettings, onUpdatePhoneSettings]);

  // Keep tradeGiveId, customWantId, and P2P selected scooters valid when ownedScooters changes
  useEffect(() => {
    const nonC3Owned: ScooterId[] = ownedScooters.filter((id) => id !== 'c3');
    if (nonC3Owned.length > 0 && !nonC3Owned.includes(tradeGiveId)) {
      setTradeGiveId(nonC3Owned[0]);
    }
    setP2pGiveScooters((prev) => prev.filter((id) => ownedScooters.includes(id) && id !== 'c3'));
  }, [ownedScooters, tradeGiveId]);

  useEffect(() => {
    const wantSpec = SCOOTERS.find((s) => s.id === customWantId);
    if (
      customWantId === tradeGiveId ||
      customWantId === 'c3' ||
      wantSpec?.donatePrice ||
      wantSpec?.caseOnly
    ) {
      const alt = SCOOTERS.find(
        (s) => s.id !== 'c3' && s.id !== tradeGiveId && !s.donatePrice && !s.caseOnly
      );
      if (alt) setCustomWantId(alt.id);
    }
  }, [tradeGiveId, customWantId]);

  const currentScooter = getScooter(currentScooterId);
  const currentAkb = getScooterEquippedAkb(scooterAkbs, currentScooterId);
  const currentVesc = getScooterEquippedVesc(
    scooterVescs,
    currentScooterId,
    ownedVesc.includes(currentScooterId)
  );
  const currentStats = getEffectiveScooterStats(
    currentScooter,
    currentVesc,
    ownedMotors.includes(currentScooter.id),
    currentAkb
  );

  const batteryPct = deviceBatteryPct ?? phoneSettings.simBattery;
  const isCharging = deviceCharging ?? phoneSettings.charging;
  const batteryColor =
    isCharging || batteryPct > 35
      ? '#34c759'
      : batteryPct > 18
        ? '#ff9f0a'
        : '#ff453a';

  const activeWallpaper =
    PHONE_WALLPAPERS.find((w) => w.id === phoneSettings.wallpaper) ?? PHONE_WALLPAPERS[1];
  const isLight = phoneSettings.theme === 'light';
  const useDarkCanvas = activeApp === 'admin' || !isLight;

  const claimableMissionsCount = useMemo(
    () =>
      MISSIONS.filter(
        (m) => !missions.claimed[m.id] && (missions.progress[m.id] ?? 0) >= m.target
      ).length,
    [missions]
  );

  // Garage sorted from cheapest starter scooters to richest top bikes
  const sortedOwnedScooters = useMemo(() => {
    return [...ownedScooters].sort((a, b) => {
      const pa = getScooterMarketValue(a);
      const pb = getScooterMarketValue(b);
      if (pa !== pb) return pa - pb;
      return getScooter(a).maxKmh - getScooter(b).maxKmh;
    });
  }, [ownedScooters]);

  const sellableScooters = useMemo(
    () => sortedOwnedScooters.filter((id) => id !== 'c3'),
    [sortedOwnedScooters]
  );

  const matchedTargetPlayer = useMemo(() => {
    const clean = p2pTargetUsername.trim().replace(/^@+/, '').toLowerCase();
    if (!clean) return null;
    return tradePlayers.find((p) => p.username.toLowerCase() === clean) ?? null;
  }, [p2pTargetUsername, tradePlayers]);

  const filteredTradePlayers = useMemo(() => {
    const q = p2pTargetUsername.trim().replace(/^@+/, '').toLowerCase();
    const list = q
      ? tradePlayers.filter((p) => p.username.toLowerCase().includes(q))
      : tradePlayers;
    return list.slice(0, 12);
  }, [p2pTargetUsername, tradePlayers]);

  const tradeOffers = useMemo(
    () => generateTradeOffers(tradeGiveId, ownedScooters),
    [tradeGiveId, ownedScooters]
  );

  const customTradeDiff = useMemo(() => {
    const giveVal = getScooterMarketValue(tradeGiveId);
    const wantVal = getScooterMarketValue(customWantId);
    return Math.round(((wantVal - giveVal) * 0.98) / 100) * 100;
  }, [tradeGiveId, customWantId]);

  const handleToggleGiveScooter = (id: ScooterId) => {
    setP2pGiveScooters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 6 ? prev : [...prev, id]
    );
  };

  const handleToggleWantScooter = (id: ScooterId) => {
    setP2pWantScooters((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 6 ? prev : [...prev, id]
    );
  };

  const handleSendP2PTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setP2pError('');
    setP2pSentNotice('');
    const targetClean = p2pTargetUsername.trim().replace(/^@+/, '');
    if (!targetClean) {
      setP2pError('Укажи @юз игрока или выбери из списка.');
      return;
    }
    const giveCoins = Math.max(0, Math.floor(Number(p2pGiveCoinsInput) || 0));
    const wantCoins = Math.max(0, Math.floor(Number(p2pWantCoinsInput) || 0));
    if (
      p2pGiveScooters.length === 0 &&
      p2pWantScooters.length === 0 &&
      giveCoins === 0 &&
      wantCoins === 0
    ) {
      setP2pError('Выбери хотя бы один самокат или сумму блексов.');
      return;
    }
    if (giveCoins > coins) {
      setP2pError('Недостаточно блексов для доплаты.');
      return;
    }
    setP2pBusy(true);
    const res = await createTradeOffer({
      toUsername: targetClean,
      giveScooters: p2pGiveScooters,
      giveCoins,
      wantScooters: p2pWantScooters,
      wantCoins,
    });
    setP2pBusy(false);
    if (!res.ok) {
      setP2pError(res.error);
      return;
    }
    sound.playBuy();
    setP2pSentNotice(`Обмен отправлен игроку @${res.data.toUsername}`);
    setP2pGiveScooters([]);
    setP2pWantScooters([]);
    setP2pGiveCoinsInput('');
    setP2pWantCoinsInput('');
    onRefreshTrades();
  };

  const handleCancelOutgoingTrade = async (tradeId: string) => {
    const res = await declineTradeOffer(tradeId);
    if (res.ok) {
      sound.playTick();
      onRefreshTrades();
    }
  };

  const handlePublishPhoneEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isBlackAdmin || eventBusy) return;
    setEventNotice(null);
    if (eventTitleInput.trim().length < 2 || eventDescInput.trim().length < 2) {
      setEventNotice({ ok: false, text: 'Напиши заголовок и описание того, что будет.' });
      return;
    }
    setEventBusy(true);
    const res = await publishServerEvent({
      title: eventTitleInput.trim(),
      tag: eventTagInput.trim() || 'Ивент от BLACK',
      description: eventDescInput.trim(),
    });
    setEventBusy(false);
    if (!res.ok) {
      setEventNotice({ ok: false, text: res.error });
      return;
    }
    sound.playBuy();
    setEventTitleInput('');
    setEventDescInput('');
    setEventNotice({ ok: true, text: 'Ивент опубликован! Теперь видят все игроки.' });
    onRefreshLiveFeed?.();
  };

  const handleDeletePhoneEvent = async (id: string) => {
    if (!isBlackAdmin) return;
    const res = await deleteServerEvent(id);
    if (res.ok) {
      sound.playTick();
      onRefreshLiveFeed?.();
    }
  };

  const appCanvasBg = useDarkCanvas ? 'bg-[#0B0D12] text-white' : 'bg-[#F2F2F7] text-[#111318]';
  const groupCardBg = useDarkCanvas
    ? 'bg-[#171A22] border-white/[0.08] text-white'
    : 'bg-white border-black/[0.06] text-[#111318]';
  const mutedText = useDarkCanvas ? 'text-[#8E95A2]' : 'text-[#6E6E73]';
  const controlBg = useDarkCanvas
    ? 'bg-[#222631] hover:bg-[#2B303D] text-white border-white/[0.08]'
    : 'bg-[#EFEFF4] hover:bg-[#E5E5EA] text-[#111318] border-black/[0.07]';
  const dividerClass = useDarkCanvas ? 'border-white/[0.08]' : 'border-black/[0.07]';

  const appTitleMap: Record<PhoneAppId, string> = {
    home: 'iPhone 16 Pro',
    garage: 'Гараж',
    trade: 'Обмен',
    events: 'Ивент и Обновы',
    missions: 'Задания',
    settings: 'Настройки',
    admin: 'Админ-панель',
  };

  // 12 balanced apps in a 4x3 iPhone grid (Ивент is in Dock + Top Banner so zero orphan icon)
  const homeApps = [
    {
      id: 'shop',
      label: 'Магазин',
      icon: ShoppingBag,
      bg: 'bg-[#EA580C]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenShop();
      },
    },
    {
      id: 'paint',
      label: 'Кастом',
      icon: Palette,
      bg: 'bg-[#0284C7]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenPaint();
      },
    },
    {
      id: 'missions',
      label: 'Задания',
      icon: Trophy,
      bg: 'bg-[#D97706]',
      badge: claimableMissionsCount,
      onClick: () => setActiveApp('missions'),
    },
    {
      id: 'cases',
      label: 'Кейсы',
      icon: Package,
      bg: 'bg-[#CA8A04]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenCases();
      },
    },
    {
      id: 'outfits',
      label: 'Одежда',
      icon: Shirt,
      bg: 'bg-[#7C3AED]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenOutfits();
      },
    },
    {
      id: 'helmets',
      label: 'Шлемы',
      icon: Shield,
      bg: 'bg-[#0D9488]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenHelmets();
      },
    },
    {
      id: 'top',
      label: 'Топ',
      icon: Crown,
      bg: 'bg-[#B45309]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenLeaderboard();
      },
    },
    {
      id: 'transfers',
      label: 'Переводы',
      icon: Send,
      bg: 'bg-[#2563EB]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenTransfers();
      },
    },
    {
      id: 'auth',
      label: authUser ? 'Профиль' : 'Аккаунт',
      icon: User,
      bg: authUser ? 'bg-[#16A34A]' : 'bg-[#475569]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenAuth();
      },
    },
    {
      id: 'donate',
      label: 'Донат',
      icon: Coins,
      bg: 'bg-[#059669]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenDonate();
      },
    },
    {
      id: 'promo',
      label: 'Промокод',
      icon: Ticket,
      bg: 'bg-[#4F46E5]',
      badge: 0,
      onClick: () => {
        if (!isMainMenu) onClose();
        onOpenPromo();
      },
    },
    {
      id: 'admin',
      label: 'Админ',
      icon: ShieldCheck,
      bg: 'bg-[#DC2626]',
      badge: 0,
      onClick: () => setActiveApp('admin'),
    },
  ] as const;

  return (
    <div
      className={`fixed inset-0 ${isMainMenu ? 'z-30 bg-[#05070c]/90' : 'z-40 bg-[#05070c]/92'} flex items-stretch justify-center p-0 md:p-1.5 gap-2 lg:gap-3 backdrop-blur-md overflow-hidden`}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      {/* Maximized Full-Height Elongated iPhone (Edge-to-Edge on Mobile, Tall Full-Height on Desktop) */}
      <div className="relative w-full h-full md:w-[400px] lg:w-[436px] xl:w-[456px] md:h-full shrink-0 flex items-stretch justify-center">
        {/* Ultra-Slim Titanium Outer Edge */}
        <div className="w-full h-full rounded-none md:rounded-[34px] p-0 md:p-[1.5px] md:bg-gradient-to-b md:from-[#a0a6b0] md:via-[#4a505b] md:to-[#242830] md:shadow-[0_24px_75px_rgba(0,0,0,0.9)] flex flex-col">
          {/* Ultra-Slim Black Glass Bezel */}
          <div className="flex-1 min-h-0 rounded-none md:rounded-[32px] p-0 md:p-[3px] bg-[#050608] relative flex flex-col">
            {/* Super Retina Display */}
            <div
              className="flex-1 min-h-0 w-full rounded-none md:rounded-[29px] overflow-hidden relative flex flex-col transition-[filter] duration-150"
              style={{
                background: activeApp === 'home' ? activeWallpaper.gradient : undefined,
                filter: `brightness(${phoneSettings.brightness / 100})`,
              }}
            >
              {/* Solid system canvas when inside an app */}
              {activeApp !== 'home' && (
                <div className={`absolute inset-0 pointer-events-none ${appCanvasBg}`} />
              )}

              {/* iOS Status Bar + Dynamic Island */}
              <div
                className={`relative z-20 px-5 pt-2.5 pb-1 flex items-center justify-between shrink-0 ${
                  activeApp === 'home' || useDarkCanvas ? 'text-white' : 'text-[#111318]'
                }`}
              >
                <div className="w-[74px] text-[13px] font-bold font-mono-num tracking-tight leading-none">
                  {nowClock}
                </div>

                {/* Dynamic Island */}
                <div className="h-[24px] w-[104px] rounded-full bg-black border border-white/[0.08] flex items-center justify-between px-3 shadow-[0_2px_10px_rgba(0,0,0,0.5)]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#0d111a]" />
                  <span className="w-3 h-3 rounded-full bg-[#091224] ring-1 ring-[#1f345c]/70 flex items-center justify-center">
                    <span className="w-1 h-1 rounded-full bg-[#38bdf8]/45 -translate-x-[1px] -translate-y-[1px]" />
                  </span>
                </div>

                {/* Signal + Wi-Fi + Battery */}
                <div className="w-[82px] flex items-center justify-end gap-1.5 text-[11px] font-bold font-mono-num leading-none">
                  <Signal className="w-3.5 h-3.5 opacity-90 shrink-0" />
                  {isOnline ? (
                    <Wifi className="w-3.5 h-3.5 opacity-90 shrink-0" />
                  ) : (
                    <WifiOff className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  )}
                  <div className="flex items-center gap-1 shrink-0" title={`Зарядка: ${batteryPct}%`}>
                    <span className="text-[11px]">{batteryPct}%</span>
                    <div className="w-[21px] h-[11px] rounded-[3.5px] border border-current/65 p-[1.5px] relative flex items-center">
                      <div
                        className="h-full rounded-[1.5px] transition-all"
                        style={{
                          width: `${Math.max(10, batteryPct)}%`,
                          backgroundColor: batteryColor,
                        }}
                      />
                      <div className="w-[1.5px] h-[4.5px] bg-current/65 rounded-r-sm -right-[3px] absolute" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Navigation Bar inside apps / Clean Player Bar on Home */}
              {activeApp !== 'home' ? (
                <div
                  className={`relative z-20 px-3.5 h-[48px] flex items-center justify-between border-b shrink-0 ${dividerClass} ${
                    useDarkCanvas ? 'text-white' : 'text-[#111318]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      sound.playTick();
                      setActiveApp('home');
                    }}
                    className="min-h-[40px] px-2 rounded-xl hover:bg-white/10 flex items-center gap-0.5 text-[14px] font-semibold text-[#ff6a1a] transition shrink-0"
                  >
                    <ChevronLeft className="w-5 h-5 -ml-1" />
                    <span>Назад</span>
                  </button>
                  <div className="font-display font-bold text-[15.5px] truncate px-2">
                    {appTitleMap[activeApp]}
                  </div>
                  {!isMainMenu ? (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Закрыть телефон"
                      className="min-h-[40px] min-w-[40px] rounded-xl hover:bg-white/10 flex items-center justify-center opacity-75 hover:opacity-100 transition shrink-0"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onRideNow}
                      className="min-h-[36px] px-3 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white text-[12.5px] font-bold flex items-center gap-1 transition shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Выехать</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="relative z-20 px-5 pt-0.5 pb-1 flex items-center justify-between text-white shrink-0">
                  <div className="flex items-center gap-1.5 text-[12px] font-medium text-white/85 min-w-0 truncate">
                    <span className="font-bold text-white">
                      {authUser ? `@${authUser.username}` : 'Гость'}
                    </span>
                    <span className="text-white/40">·</span>
                    <span className="font-mono-num font-bold text-amber-300">
                      {Math.floor(coins).toLocaleString('ru-RU')} бл.
                    </span>
                    {blackoff > 0 && (
                      <>
                        <span className="text-white/40">·</span>
                        <span className="font-mono-num font-bold text-cyan-300">
                          💎 {Math.floor(blackoff).toLocaleString('ru-RU')}
                        </span>
                      </>
                    )}
                    {vip && (
                      <>
                        <span className="text-white/40">·</span>
                        <span className="font-bold text-[#ffd34d]">VIP</span>
                      </>
                    )}
                    <span className="text-white/40">·</span>
                    <span className="text-white/70 font-mono-num">Онлайн {onlinePlayersCount}</span>
                  </div>
                  {!isMainMenu && (
                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="Закрыть телефон"
                      className="w-8 h-8 -mr-1 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center transition shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              )}

              {/* MAIN SCREEN CONTENT (Portrait iPhone Layout) */}
              <div className="relative z-10 flex-1 overflow-y-auto mobile-scroll px-3.5 py-1.5">
                {/* ── HOME SCREEN ── */}
                {activeApp === 'home' && (
                  <div className="min-h-full flex flex-col justify-between gap-2 pb-1">
                    {/* Scooter + Rider Live Widget (stage shown on mobile; on md+ the side Garage & Character panel is next to the phone) */}
                    <div className="rounded-[20px] bg-black/42 backdrop-blur-2xl border border-white/15 p-2.5 md:p-3 text-white shadow-[0_12px_30px_rgba(0,0,0,0.38)] space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-display text-[16.5px] font-extrabold leading-tight truncate">
                            {currentScooter.name}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/70 font-mono-num flex-wrap">
                            <span>до {currentStats.maxKmh} км/ч</span>
                            <span>·</span>
                            <span>×{currentStats.power}</span>
                            <span>·</span>
                            <span>Рекорд {bestRun.toLocaleString('ru-RU')}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playTick();
                              setAvatarCustomizeOpen((v) => !v);
                            }}
                            aria-expanded={avatarCustomizeOpen}
                            className={`md:hidden h-8 px-2.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition ${
                              avatarCustomizeOpen
                                ? 'bg-[#ff6a1a] text-white'
                                : 'bg-white/12 hover:bg-white/22 text-white/90'
                            }`}
                          >
                            <User className="w-3.5 h-3.5" />
                            <span>Стиль</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playTick();
                              onToggleTimeOfDay();
                            }}
                            aria-label={
                              timeOfDay === 'night' ? 'Переключить на день' : 'Переключить на ночь'
                            }
                            className="w-8 h-8 rounded-full bg-white/12 hover:bg-white/22 flex items-center justify-center transition shrink-0"
                          >
                            {timeOfDay === 'night' ? (
                              <Sun className="w-4 h-4 text-amber-300" />
                            ) : (
                              <Moon className="w-4 h-4 text-sky-300" />
                            )}
                          </button>
                        </div>
                      </div>

                      {/* Animated Front-Facing Rider + Scooter Stage (Mobile Portrait) */}
                      <div className="md:hidden">
                        <RiderAvatarStage
                          outfitId={currentOutfitId}
                          helmetId={currentHelmetId}
                          scooter={currentScooter}
                          paint={paints[currentScooter.id]}
                          lightId={currentLight}
                          underglowId={currentUnderglow}
                          timeOfDay={timeOfDay}
                          compact
                        />
                      </div>

                      {avatarCustomizeOpen && (
                        <div className="md:hidden rounded-xl bg-black/45 border border-white/12 p-2.5 space-y-2.5">
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10.5px] font-semibold text-white/60">
                                Шлем ({ownedHelmets.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isMainMenu) onClose();
                                  onOpenHelmets();
                                }}
                                className="text-[10.5px] font-bold text-[#ff8b4a] hover:underline"
                              >
                                Рулетка ›
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {ownedHelmets.map((hid) => {
                                const h = getHelmet(hid);
                                const active = currentHelmetId === hid;
                                return (
                                  <button
                                    key={hid}
                                    type="button"
                                    onClick={() => {
                                      sound.playTick();
                                      onSelectHelmet(hid);
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold flex items-center gap-1.5 transition ${
                                      active
                                        ? 'bg-teal-500 text-[#051a17]'
                                        : 'bg-white/10 hover:bg-white/18 text-white/85'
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
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10.5px] font-semibold text-white/60">
                                Одежда ({ownedOutfits.length})
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!isMainMenu) onClose();
                                  onOpenOutfits();
                                }}
                                className="text-[10.5px] font-bold text-purple-300 hover:underline"
                              >
                                Гардероб ›
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {ownedOutfits.map((oid) => {
                                const o = getOutfit(oid);
                                const active = currentOutfitId === oid;
                                return (
                                  <button
                                    key={oid}
                                    type="button"
                                    onClick={() => {
                                      sound.playTick();
                                      onSelectOutfit(oid);
                                    }}
                                    className={`px-2 py-1 rounded-lg text-[10.5px] font-semibold flex items-center gap-1.5 transition ${
                                      active
                                        ? 'bg-purple-500 text-white'
                                        : 'bg-white/10 hover:bg-white/18 text-white/85'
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

                      {/* Primary Actions */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={onRideNow}
                          className="flex-1 h-11 rounded-[14px] bg-[#ff6a1a] hover:bg-[#ff7b33] active:scale-[0.98] text-white font-display font-extrabold text-[14.5px] flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(255,106,26,0.35)] transition"
                        >
                          <Flame className="w-4 h-4" />
                          <span>Выехать</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            sound.playTick();
                            setActiveApp('garage');
                          }}
                          className="h-11 px-4 rounded-[14px] bg-white/12 hover:bg-white/20 text-white text-[13px] font-semibold flex items-center justify-center gap-1.5 transition shrink-0"
                        >
                          <Wrench className="w-4 h-4 text-white/85" />
                          <span>Гараж</span>
                        </button>
                      </div>
                    </div>

                    {/* Quick Event & Updates Banner */}
                    <button
                      type="button"
                      onClick={() => {
                        sound.playTick();
                        onRefreshLiveFeed?.();
                        setActiveApp('events');
                      }}
                      className="w-full rounded-[18px] bg-black/38 hover:bg-black/48 backdrop-blur-2xl border border-white/15 px-3.5 py-2.5 text-left text-white flex items-center justify-between gap-2.5 transition"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-[11.5px] font-bold text-rose-400">
                          <Calendar className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {serverDiscounts.length > 0
                              ? `Скидки в магазине до −${Math.max(...serverDiscounts.map((d) => d.percent))}%`
                              : serverEvents.length > 0
                                ? `${serverEvents[0].author} · ${serverEvents[0].tag}`
                                : 'Ивент · White Siberia Nerpa & G2 Max'}
                          </span>
                        </div>
                        <div className="text-[12.5px] font-semibold text-white/90 truncate mt-0.5">
                          {serverEvents.length > 0
                            ? `${serverEvents[0].title} ›`
                            : 'Что нового и какие обновы выйдут ›'}
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/50 shrink-0" />
                    </button>

                    {/* 4x3 iPhone App Grid */}
                    <div className="grid grid-cols-4 gap-x-2 gap-y-2.5 px-0.5 py-0.5">
                      {homeApps.map((app) => {
                        const Icon = app.icon;
                        return (
                          <button
                            key={app.id}
                            type="button"
                            onClick={() => {
                              sound.playTick();
                              app.onClick();
                            }}
                            className="flex flex-col items-center gap-1 active:scale-90 transition-transform min-w-0"
                          >
                            <div
                              className={`w-[52px] h-[52px] sm:w-[58px] sm:h-[58px] rounded-[15px] ${app.bg} flex items-center justify-center relative shadow-[inset_0_1px_1px_rgba(255,255,255,0.35),0_8px_18px_rgba(0,0,0,0.32)]`}
                            >
                              <Icon className="w-[24px] h-[24px] text-white" strokeWidth={2.1} />
                              {app.badge > 0 && (
                                <span className="absolute -top-1.5 -right-1.5 min-w-[19px] h-[19px] px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow ring-2 ring-black/45">
                                  {app.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-[10.5px] font-medium text-white/95 drop-shadow leading-tight truncate max-w-full">
                              {app.label}
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    {/* Optional Main Menu Utilities */}
                    {isMainMenu && (
                      <div className="space-y-1.5">
                        <PWAInstallButton />
                        <div className="flex items-center justify-between text-[11px] text-white/65 px-1">
                          <span className="font-mono-num">
                            Игроков: {totalPlayers.toLocaleString('ru-RU')}
                          </span>
                          <a
                            href="https://t.me/durov0113"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sky-300 hover:underline font-medium"
                          >
                            Telegram @durov0113
                          </a>
                        </div>
                      </div>
                    )}

                    {/* Bottom Frosted Glass Dock (5 icons) */}
                    <div className="rounded-[24px] bg-white/14 backdrop-blur-2xl border border-white/18 p-2 grid grid-cols-5 gap-1.5 shadow-[0_12px_30px_rgba(0,0,0,0.35)]">
                      <button
                        type="button"
                        onClick={onRideNow}
                        className="h-[52px] rounded-[15px] bg-[#ff6a1a] flex flex-col items-center justify-center gap-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.4)] active:scale-90 transition-transform"
                      >
                        <Play className="w-5 h-5 text-white fill-current" />
                        <span className="text-[9.5px] font-bold text-white leading-none">Старт</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTick();
                          setActiveApp('garage');
                        }}
                        className="h-[52px] rounded-[15px] bg-[#EA580C] flex flex-col items-center justify-center gap-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] active:scale-90 transition-transform"
                      >
                        <Wrench className="w-5 h-5 text-white" />
                        <span className="text-[9.5px] font-bold text-white leading-none">Гараж</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTick();
                          onRefreshTrades();
                          setActiveApp('trade');
                        }}
                        className="h-[52px] rounded-[15px] bg-[#16A34A] flex flex-col items-center justify-center gap-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] active:scale-90 transition-transform relative"
                      >
                        <ArrowLeftRight className="w-5 h-5 text-white" />
                        <span className="text-[9.5px] font-bold text-white leading-none">Трейд</span>
                        {incomingTrades.length > 0 && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff3b30] text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow ring-2 ring-black/40">
                            {incomingTrades.length}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTick();
                          onRefreshLiveFeed?.();
                          setActiveApp('events');
                        }}
                        className="h-[52px] rounded-[15px] bg-[#E11D48] flex flex-col items-center justify-center gap-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] active:scale-90 transition-transform relative"
                      >
                        <Calendar className="w-5 h-5 text-white" />
                        <span className="text-[9.5px] font-bold text-white leading-none">Ивент</span>
                        {(serverEvents.length > 0 || serverDiscounts.length > 0) && (
                          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#ff9f0a] text-[#11151c] text-[10px] font-extrabold font-mono-num flex items-center justify-center shadow ring-2 ring-black/40">
                            {serverEvents.length + serverDiscounts.length}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          sound.playTick();
                          setActiveApp('settings');
                        }}
                        className="h-[52px] rounded-[15px] bg-[#525866] flex flex-col items-center justify-center gap-0.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.3)] active:scale-90 transition-transform"
                      >
                        <Settings className="w-5 h-5 text-white" />
                        <span className="text-[9.5px] font-bold text-white leading-none">Опции</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* ── EVENTS & UPDATES ("Ивент и какие обновы выйдут") ── */}
                {activeApp === 'events' && (
                  <div className="space-y-3 pb-3 pt-1">
                    {/* Active Shop Discounts from Server */}
                    {serverDiscounts.length > 0 && (
                      <div className="rounded-2xl border border-emerald-400/40 bg-emerald-500/12 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 font-display font-extrabold text-[14.5px] text-emerald-400">
                            <Percent className="w-4 h-4 shrink-0" />
                            <span>Скидки в магазине от BLACK</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isMainMenu) onClose();
                              onOpenShop();
                            }}
                            className="h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#05180e] text-[11px] font-extrabold shrink-0"
                          >
                            В магазин
                          </button>
                        </div>
                        <div className="space-y-1.5">
                          {serverDiscounts.map((d) => {
                            const targetName =
                              d.target === 'all'
                                ? 'Все самокаты в магазине'
                                : getScooter(d.target as ScooterId).name;
                            return (
                              <div
                                key={d.id}
                                className="rounded-xl bg-black/25 border border-emerald-400/20 px-3 py-2 flex items-center justify-between gap-2 text-[12px]"
                              >
                                <div className="min-w-0">
                                  <div className="font-bold text-white truncate">{targetName}</div>
                                  <div className="text-[10.5px] text-emerald-200/75 truncate">
                                    {d.label}
                                  </div>
                                </div>
                                <span className="px-2 py-0.5 rounded-lg bg-emerald-500 text-[#05180e] font-mono-num font-black text-[12px] shrink-0">
                                  −{d.percent}%
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* BLACK Owner Inline Publisher inside Ивент */}
                    {isBlackAdmin && (
                      <form
                        onSubmit={handlePublishPhoneEvent}
                        className={`rounded-2xl border border-rose-500/40 p-3.5 space-y-2.5 ${groupCardBg}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[13px] font-extrabold text-rose-400">
                            <Crown className="w-4 h-4 shrink-0" />
                            <span>Пост от BLACK (видят все)</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveApp('admin')}
                            className="text-[11px] font-bold text-emerald-400 hover:underline shrink-0"
                          >
                            Скидки ›
                          </button>
                        </div>
                        <input
                          type="text"
                          maxLength={80}
                          value={eventTitleInput}
                          onChange={(e) => {
                            setEventTitleInput(e.target.value);
                            setEventNotice(null);
                          }}
                          placeholder="Что будет? (напр. Ивент на выходных)"
                          className={`w-full h-9 rounded-xl border px-3 text-[12.5px] font-semibold ${controlBg}`}
                        />
                        <input
                          type="text"
                          maxLength={32}
                          value={eventTagInput}
                          onChange={(e) => setEventTagInput(e.target.value)}
                          placeholder="Тег (Ивент от BLACK)"
                          className={`w-full h-8 rounded-xl border px-3 text-[11.5px] ${controlBg}`}
                        />
                        <textarea
                          rows={3}
                          maxLength={500}
                          value={eventDescInput}
                          onChange={(e) => {
                            setEventDescInput(e.target.value);
                            setEventNotice(null);
                          }}
                          placeholder="Подробности ивента или обновы для всех игроков..."
                          className={`w-full rounded-xl border p-2.5 text-[12px] resize-none ${controlBg}`}
                        />
                        {eventNotice && (
                          <div
                            className={`text-[11.5px] font-semibold ${
                              eventNotice.ok ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {eventNotice.text}
                          </div>
                        )}
                        <button
                          type="submit"
                          disabled={eventBusy}
                          className="w-full h-9 rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-bold text-[12.5px] transition"
                        >
                          {eventBusy ? 'Публикация...' : 'Опубликовать в Ивент'}
                        </button>
                      </form>
                    )}

                    {/* Server Events Published by BLACK (visible to ALL players) */}
                    {serverEvents.length > 0 && (
                      <div className="space-y-2">
                        <div className="px-1 flex items-center justify-between text-[12px]">
                          <span className={`font-semibold ${mutedText}`}>
                            Новости и ивенты от BLACK
                          </span>
                          <button
                            type="button"
                            onClick={() => onRefreshLiveFeed?.()}
                            className="text-[11px] font-semibold text-rose-400 flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Обновить
                          </button>
                        </div>
                        {serverEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className={`rounded-2xl border p-3.5 space-y-2 ${groupCardBg}`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-rose-400">
                                  <Crown className="w-3.5 h-3.5 text-[#ffd34d] shrink-0" />
                                  <span>{ev.author}</span>
                                  <span className="opacity-50">·</span>
                                  <span className="truncate">{ev.tag}</span>
                                </div>
                                <div className="font-display font-extrabold text-[15px] leading-tight mt-0.5">
                                  {ev.title}
                                </div>
                              </div>
                              {isBlackAdmin && (
                                <button
                                  type="button"
                                  onClick={() => handleDeletePhoneEvent(ev.id)}
                                  aria-label="Удалить пост"
                                  className="w-7 h-7 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-400 flex items-center justify-center shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                            <p className={`text-[12.5px] leading-relaxed whitespace-pre-line ${mutedText}`}>
                              {ev.description}
                            </p>
                            <div className="text-[10.5px] opacity-50 font-mono-num">
                              {new Date(ev.createdAt).toLocaleString('ru-RU', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className={`rounded-2xl border p-4 space-y-2.5 ${groupCardBg}`}>
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-2">
                          <Flame className="w-5 h-5 text-[#ff6a1a]" />
                          <span className="font-display font-extrabold text-[16px]">
                            BLACK STANT · Обновление
                          </span>
                        </div>
                        <span className="text-[11.5px] font-bold text-emerald-500">
                          Идёт сейчас
                        </span>
                      </div>
                      <p className={`text-[12.5px] leading-relaxed ${mutedText}`}>
                        В магазине уже доступна новая White Siberia Nerpa (75 км/ч), прокачанный
                        KuKirin G2 Max, 2 бесплатных шлема и одежды, а также онлайн-обмен по @юз.
                      </p>
                      <div className="flex items-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={onRideNow}
                          className="h-10 px-4 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white text-[13px] font-bold"
                        >
                          Выехать в заезд
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isMainMenu) onClose();
                            onOpenShop();
                          }}
                          className={`h-10 px-4 rounded-xl border text-[13px] font-semibold ${controlBg}`}
                        >
                          Магазин
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className={`px-1 text-[12px] font-semibold ${mutedText}`}>
                        Какие обновы выйдут скоро
                      </div>
                      <div className="space-y-2.5">
                        {UPCOMING_UPDATES.map((upd) => {
                          const Icon = upd.icon;
                          return (
                            <div
                              key={upd.id}
                              className={`rounded-2xl border p-3.5 space-y-1.5 ${groupCardBg}`}
                            >
                              <div className="flex items-center gap-2">
                                <Icon className={`w-4.5 h-4.5 shrink-0 ${upd.accent}`} />
                                <div className="font-display font-bold text-[14.5px] leading-tight">
                                  {upd.title}
                                </div>
                              </div>
                              <div className={`text-[11px] font-semibold ${upd.accent}`}>
                                {upd.tag}
                              </div>
                              <p className={`text-[12px] leading-relaxed ${mutedText}`}>
                                {upd.desc}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── GARAGE ("Гараж" · от дешёвых к дорогим) ── */}
                {activeApp === 'garage' && (
                  <div className="space-y-2.5 pb-3 pt-1">
                    <div className="px-1 flex items-center justify-between text-[12px]">
                      <span className={mutedText}>
                        В гараже: <b className="font-mono-num">{sortedOwnedScooters.length}</b>
                      </span>
                      <span className={mutedText}>От простых к дорогим · Госс 65%</span>
                    </div>

                    {sortedOwnedScooters.map((id) => {
                      const s = getScooter(id);
                      const sVesc = getScooterEquippedVesc(scooterVescs, id, ownedVesc.includes(id));
                      const hasVesc = sVesc !== 'stock';
                      const hasMotor = ownedMotors.includes(id);
                      const sAkb = getScooterEquippedAkb(scooterAkbs, id);
                      const stats = getEffectiveScooterStats(s, sVesc, hasMotor, sAkb);
                      const govPrice = getGovSellPrice(id, hasVesc, hasMotor);
                      const isCur = currentScooterId === id;
                      const isConfirm = confirmGovId === id;

                      return (
                        <div key={id} className={`rounded-2xl border p-3 space-y-2.5 ${groupCardBg}`}>
                          <div className="flex items-center gap-3">
                            <div className="w-14 h-14 rounded-xl bg-[#e9eef4] p-1 shrink-0 flex items-center justify-center">
                              <ScooterThumb scooter={s} paint={paints[id]} />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="font-display font-bold text-[14.5px] leading-tight truncate">
                                {s.name}
                              </div>
                              <div className={`text-[11.5px] font-mono-num mt-0.5 ${mutedText}`}>
                                до {stats.maxKmh} км/ч · ×{s.multiplier}
                                {hasVesc ? ` · ${getScooterVesc(sVesc).brandTag}` : ''}
                                {hasMotor ? ' · 2М' : ''}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            {isCur ? (
                              <div className="h-9 px-3 rounded-xl bg-[#ff6a1a]/15 text-[#ff6a1a] text-[12px] font-bold flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                <span>Выбран</span>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  onSelectScooter(id);
                                  sound.playTick();
                                }}
                                className="h-9 px-3.5 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white text-[12.5px] font-bold transition"
                              >
                                Выбрать
                              </button>
                            )}

                            {id !== 'c3' && (
                              <>
                                {isConfirm ? (
                                  <div className="flex items-center gap-1.5 flex-1 justify-end">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        onSellScooterGov(id, govPrice);
                                        setConfirmGovId(null);
                                        sound.playCoinBank(govPrice);
                                      }}
                                      className="h-9 px-3 rounded-xl bg-[#ff3b30] text-white text-[12px] font-bold"
                                    >
                                      +{govPrice.toLocaleString('ru-RU')} бл.
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmGovId(null)}
                                      className={`h-9 px-3 rounded-xl border text-[12px] font-semibold ${controlBg}`}
                                    >
                                      Отмена
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmGovId(id)}
                                    className={`ml-auto h-9 px-3 rounded-xl border text-[12px] font-semibold text-rose-500 transition ${controlBg}`}
                                  >
                                    Слить · {govPrice.toLocaleString('ru-RU')}
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── TRADE ("Обмен" по @юз игрока + оффлайн обмен) ── */}
                {activeApp === 'trade' && (
                  <div className="space-y-3 pb-3 pt-1">
                    {incomingTrades.length > 0 && (
                      <div className={`rounded-2xl border overflow-hidden ${groupCardBg}`}>
                        <div className={`px-3.5 py-2 flex items-center justify-between border-b ${dividerClass}`}>
                          <span className="text-[12.5px] font-bold text-emerald-500">
                            Входящие обмены ({incomingTrades.length})
                          </span>
                          <button
                            type="button"
                            onClick={onRefreshTrades}
                            className="text-[11.5px] font-semibold text-emerald-500 flex items-center gap-1"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Обновить
                          </button>
                        </div>
                        <div className={`divide-y ${dividerClass}`}>
                          {incomingTrades.map((tr) => (
                            <div
                              key={tr.id}
                              className="p-3 flex items-center justify-between gap-2.5"
                            >
                              <div className="min-w-0">
                                <div className="text-[13px] font-bold truncate">
                                  От @{tr.fromUsername}
                                </div>
                                <div className={`text-[11.5px] truncate mt-0.5 ${mutedText}`}>
                                  Даёт: {tr.giveScooters.map((s) => getScooter(s as ScooterId).name).join(', ') || '—'}
                                  {tr.giveCoins > 0 ? ` · +${tr.giveCoins.toLocaleString('ru-RU')} бл.` : ''}
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={() => onOpenIncomingTrade(tr)}
                                className="h-9 px-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[12px] font-bold shrink-0"
                              >
                                Открыть
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Online P2P Trade by @юз */}
                    {!authUser ? (
                      <div className={`rounded-2xl border p-3.5 space-y-2.5 ${groupCardBg}`}>
                        <div className="text-[13.5px] font-bold">Обмен с игроками по @юз</div>
                        <div className={`text-[12px] leading-relaxed ${mutedText}`}>
                          Войди или создай аккаунт (@юз), чтобы отправлять и принимать обмены самокатами и блексами.
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            if (!isMainMenu) onClose();
                            onOpenAuth();
                          }}
                          className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white text-[13px] font-bold"
                        >
                          Войти по @юз
                        </button>
                      </div>
                    ) : (
                      <form
                        onSubmit={handleSendP2PTrade}
                        className={`rounded-2xl border p-3.5 space-y-3 ${groupCardBg}`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="text-[13.5px] font-bold">Обмен по @юз игрока</div>
                          <button
                            type="button"
                            onClick={onRefreshTrades}
                            className={`h-8 px-2.5 rounded-xl border text-[11.5px] font-semibold flex items-center gap-1 ${controlBg}`}
                          >
                            <RefreshCw className="w-3 h-3" />
                            Игроки
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          <input
                            type="text"
                            value={p2pTargetUsername}
                            onChange={(e) => {
                              setP2pTargetUsername(e.target.value);
                              setP2pError('');
                              setP2pSentNotice('');
                            }}
                            placeholder="Введи @юз игрока (например @romanon3d)"
                            className={`w-full h-10 rounded-xl border px-3 text-[12.5px] font-semibold ${controlBg}`}
                          />
                          {filteredTradePlayers.length > 0 && (
                            <div className="flex gap-1.5 overflow-x-auto pb-1 mobile-scroll">
                              {filteredTradePlayers.map((pl) => {
                                const selected = matchedTargetPlayer?.id === pl.id;
                                return (
                                  <button
                                    key={pl.id}
                                    type="button"
                                    onClick={() => {
                                      setP2pTargetUsername(`@${pl.username}`);
                                      setP2pWantScooters((prev) =>
                                        prev.filter((s) => pl.own.includes(s))
                                      );
                                      setP2pError('');
                                    }}
                                    className={`px-2.5 h-8 rounded-xl border text-[11.5px] font-semibold shrink-0 flex items-center gap-1 transition ${
                                      selected
                                        ? 'bg-emerald-500 text-white border-emerald-400'
                                        : controlBg
                                    }`}
                                  >
                                    <span>@{pl.username}</span>
                                    {pl.online && (
                                      <span className="text-[10px] opacity-75">онлайн</span>
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>

                        <div className={`space-y-2 pt-2.5 border-t ${dividerClass}`}>
                          <div className="text-[12px] font-bold text-amber-500">
                            Что ты добавляешь (отдаёшь):
                          </div>
                          {sellableScooters.length === 0 ? (
                            <div className={`text-[11.5px] ${mutedText}`}>
                              Нет самокатов кроме стартового C3 (можно добавить только блексы).
                            </div>
                          ) : (
                            <div className="grid grid-cols-2 gap-1.5 max-h-[150px] overflow-y-auto mobile-scroll pr-0.5">
                              {sellableScooters.map((id) => {
                                const sc = getScooter(id);
                                const active = p2pGiveScooters.includes(id);
                                return (
                                  <button
                                    key={id}
                                    type="button"
                                    onClick={() => handleToggleGiveScooter(id)}
                                    className={`min-h-[42px] rounded-xl border p-1.5 flex items-center gap-1.5 text-left transition ${
                                      active
                                        ? 'bg-amber-500/15 border-amber-500 text-amber-500'
                                        : controlBg
                                    }`}
                                  >
                                    <div className="w-7 h-7 rounded-lg bg-[#e9eef4] p-0.5 shrink-0 flex items-center justify-center">
                                      <ScooterThumb scooter={sc} paint={paints[id]} />
                                    </div>
                                    <span className="text-[11px] font-semibold truncate">
                                      {sc.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          <input
                            type="number"
                            min={0}
                            value={p2pGiveCoinsInput}
                            onChange={(e) => setP2pGiveCoinsInput(e.target.value)}
                            placeholder="Добавить блексы (0)"
                            className={`w-full h-9 rounded-xl border px-3 text-[12.5px] font-mono-num font-semibold ${controlBg}`}
                          />
                        </div>

                        <div className={`space-y-2 pt-2.5 border-t ${dividerClass}`}>
                          <div className="text-[12px] font-bold text-emerald-500">
                            Что хочешь от {matchedTargetPlayer ? `@${matchedTargetPlayer.username}` : 'игрока'}:
                          </div>
                          {matchedTargetPlayer ? (
                            matchedTargetPlayer.own.length === 0 ? (
                              <div className={`text-[11.5px] ${mutedText}`}>
                                У игрока пока только C3 — можешь запросить блексы.
                              </div>
                            ) : (
                              <div className="grid grid-cols-2 gap-1.5 max-h-[150px] overflow-y-auto mobile-scroll pr-0.5">
                                {matchedTargetPlayer.own.map((id) => {
                                  const sid = id as ScooterId;
                                  const sc = getScooter(sid);
                                  const active = p2pWantScooters.includes(sid);
                                  return (
                                    <button
                                      key={sid}
                                      type="button"
                                      onClick={() => handleToggleWantScooter(sid)}
                                      className={`min-h-[42px] rounded-xl border p-1.5 flex items-center gap-1.5 text-left transition ${
                                        active
                                          ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500'
                                          : controlBg
                                      }`}
                                    >
                                      <div className="w-7 h-7 rounded-lg bg-[#e9eef4] p-0.5 shrink-0 flex items-center justify-center">
                                        <ScooterThumb scooter={sc} />
                                      </div>
                                      <span className="text-[11px] font-semibold truncate">
                                        {sc.name}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                            )
                          ) : (
                            <div className="grid grid-cols-2 gap-1.5 max-h-[135px] overflow-y-auto mobile-scroll pr-0.5">
                              {SCOOTERS.filter((s) => s.id !== 'c3').map((sc) => {
                                const active = p2pWantScooters.includes(sc.id);
                                return (
                                  <button
                                    key={sc.id}
                                    type="button"
                                    onClick={() => handleToggleWantScooter(sc.id)}
                                    className={`min-h-[42px] rounded-xl border p-1.5 flex items-center gap-1.5 text-left transition ${
                                      active
                                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500'
                                        : controlBg
                                    }`}
                                  >
                                    <div className="w-7 h-7 rounded-lg bg-[#e9eef4] p-0.5 shrink-0 flex items-center justify-center">
                                      <ScooterThumb scooter={sc} />
                                    </div>
                                    <span className="text-[11px] font-semibold truncate">
                                      {sc.name}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                          <input
                            type="number"
                            min={0}
                            value={p2pWantCoinsInput}
                            onChange={(e) => setP2pWantCoinsInput(e.target.value)}
                            placeholder="Запросить блексы (0)"
                            className={`w-full h-9 rounded-xl border px-3 text-[12.5px] font-mono-num font-semibold ${controlBg}`}
                          />
                        </div>

                        {p2pError && (
                          <div className="text-[12px] font-semibold text-rose-500">{p2pError}</div>
                        )}
                        {p2pSentNotice && (
                          <div className="text-[12px] font-semibold text-emerald-500">
                            {p2pSentNotice}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={p2pBusy}
                          className="w-full h-10 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-white text-[13px] font-bold transition"
                        >
                          {p2pBusy ? 'Отправка...' : 'Отправить обмен игроку'}
                        </button>
                      </form>
                    )}

                    {outgoingTrades.length > 0 && (
                      <div className={`rounded-2xl border overflow-hidden ${groupCardBg}`}>
                        <div className={`px-3.5 py-2 text-[12.5px] font-bold border-b ${dividerClass}`}>
                          Отправленные обмены
                        </div>
                        <div className={`divide-y ${dividerClass}`}>
                          {outgoingTrades.map((tr) => (
                            <div
                              key={tr.id}
                              className="p-3 flex items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="text-[12.5px] font-bold truncate">
                                  Кому: @{tr.toUsername}
                                </div>
                                <div className={`text-[11px] ${mutedText}`}>
                                  {tr.status === 'pending'
                                    ? 'Ожидает ответа'
                                    : tr.status === 'accepted'
                                      ? 'Обмен выполнен'
                                      : tr.status === 'declined'
                                        ? 'Отклонён'
                                        : 'Отменён'}
                                </div>
                              </div>
                              {tr.status === 'pending' && (
                                <button
                                  type="button"
                                  onClick={() => handleCancelOutgoingTrade(tr.id)}
                                  className="h-8 px-2.5 rounded-xl bg-rose-500/15 text-rose-500 text-[11.5px] font-bold shrink-0"
                                >
                                  Отменить
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Offline Trade-In fallback */}
                    <div className={`rounded-2xl border p-3.5 space-y-2.5 ${groupCardBg}`}>
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-[13px] font-bold">Быстрый Трейд-ин</div>
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenTransfers();
                          }}
                          className="text-[11.5px] font-semibold text-[#ff6a1a] hover:underline"
                        >
                          Переводы ›
                        </button>
                      </div>

                      {sellableScooters.length === 0 ? (
                        <div className={`text-[11.5px] ${mutedText}`}>
                          Купи любой самокат кроме стартового C3 для быстрого обмена.
                        </div>
                      ) : (
                        <>
                          <select
                            value={tradeGiveId}
                            onChange={(e) => setTradeGiveId(e.target.value as ScooterId)}
                            className={`w-full h-9 rounded-xl border px-2.5 text-[12px] font-semibold ${controlBg}`}
                          >
                            {sellableScooters.map((id) => (
                              <option key={id} value={id} className="text-slate-900">
                                Отдаёшь: {getScooter(id).name} (~
                                {getScooterMarketValue(id).toLocaleString('ru-RU')} бл.)
                              </option>
                            ))}
                          </select>

                          {ownedScooters.includes(tradeGiveId) && (
                            <>
                              <select
                                value={customWantId}
                                onChange={(e) => setCustomWantId(e.target.value as ScooterId)}
                                className={`w-full h-9 rounded-xl border px-2.5 text-[12px] font-semibold ${controlBg}`}
                              >
                                {SCOOTERS.filter(
                                  (s) =>
                                    s.id !== 'c3' &&
                                    s.id !== tradeGiveId &&
                                    !s.donatePrice &&
                                    !s.caseOnly
                                ).map((s) => (
                                  <option key={s.id} value={s.id} className="text-slate-900">
                                    Получить: {s.name}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center justify-between text-[12px] font-mono-num">
                                <span className={mutedText}>
                                  {customTradeDiff > 0
                                    ? 'Твоя доплата'
                                    : customTradeDiff < 0
                                      ? 'Доплата тебе'
                                      : 'Ровный обмен'}
                                </span>
                                <span
                                  className={`font-bold ${
                                    customTradeDiff > 0 ? 'text-amber-500' : 'text-emerald-500'
                                  }`}
                                >
                                  {customTradeDiff > 0
                                    ? `-${customTradeDiff.toLocaleString('ru-RU')} бл.`
                                    : customTradeDiff < 0
                                      ? `+${Math.abs(customTradeDiff).toLocaleString('ru-RU')} бл.`
                                      : '0 бл.'}
                                </span>
                              </div>
                              <button
                                type="button"
                                disabled={customTradeDiff > 0 && coins < customTradeDiff}
                                onClick={() => {
                                  onTradeScooter(tradeGiveId, customWantId, customTradeDiff);
                                  sound.playBuy();
                                }}
                                className="w-full h-9 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white text-[12.5px] font-bold"
                              >
                                Обменять сейчас
                              </button>

                              <div className={`divide-y border-t pt-1 ${dividerClass}`}>
                                {tradeOffers.map((off) => {
                                  const want = getScooter(off.wantScooterId);
                                  const canPay = off.coinDiff <= 0 || coins >= off.coinDiff;
                                  return (
                                    <div
                                      key={off.id}
                                      className="py-2 flex items-center gap-2.5"
                                    >
                                      <div className="w-10 h-10 rounded-lg bg-[#e9eef4] p-0.5 shrink-0 flex items-center justify-center">
                                        <ScooterThumb scooter={want} />
                                      </div>
                                      <div className="min-w-0 flex-1">
                                        <div className="font-semibold text-[12px] truncate">
                                          {want.name}
                                        </div>
                                        <div className="text-[11px] font-mono-num font-bold text-emerald-500">
                                          {off.coinDiff > 0
                                            ? `-${off.coinDiff.toLocaleString('ru-RU')} бл.`
                                            : off.coinDiff < 0
                                              ? `+${Math.abs(off.coinDiff).toLocaleString('ru-RU')} бл.`
                                              : 'Без доплаты'}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        disabled={!canPay}
                                        onClick={() => {
                                          onTradeScooter(tradeGiveId, off.wantScooterId, off.coinDiff);
                                          sound.playBuy();
                                        }}
                                        className="h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-white text-[11.5px] font-bold shrink-0"
                                      >
                                        Обмен
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* ── MISSIONS ("Задания") ── */}
                {activeApp === 'missions' && (
                  <div className="space-y-2.5 pb-3 pt-1">
                    <div className="px-1 flex items-center justify-between gap-2">
                      <span className={`text-[12px] ${mutedText}`}>
                        Выполняй трюки и забирай блексы
                      </span>
                      {MISSIONS.every((m) => missions.claimed[m.id]) && (
                        <button
                          type="button"
                          onClick={() => {
                            onResetMissions();
                            sound.playTick();
                          }}
                          className="h-8 px-3 rounded-xl bg-[#ff6a1a] text-white text-[11.5px] font-bold shrink-0"
                        >
                          Обновить
                        </button>
                      )}
                    </div>

                    {MISSIONS.map((m) => {
                      const prog = Math.min(m.target, missions.progress[m.id] ?? 0);
                      const pct = Math.min(100, Math.round((prog / m.target) * 100));
                      const done = prog >= m.target;
                      const claimed = Boolean(missions.claimed[m.id]);

                      return (
                        <div key={m.id} className={`rounded-2xl border p-3.5 space-y-2 ${groupCardBg}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="font-bold text-[13.5px]">{m.title}</div>
                              <div className={`text-[11.5px] mt-0.5 ${mutedText}`}>{m.desc}</div>
                            </div>
                            <div className="font-mono-num text-[12.5px] font-bold text-amber-500 shrink-0">
                              +{m.reward.toLocaleString('ru-RU')}
                            </div>
                          </div>

                          <div className="h-1.5 rounded-full bg-black/15 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#ff6a1a] transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>

                          <div className="flex items-center justify-between text-[11.5px] font-mono-num">
                            <span className={mutedText}>
                              {prog.toLocaleString('ru-RU')} / {m.target.toLocaleString('ru-RU')}{' '}
                              {m.unit ?? ''}
                            </span>
                            {claimed ? (
                              <span className="text-emerald-500 font-semibold flex items-center gap-1">
                                <Check className="w-3.5 h-3.5" />
                                Получено
                              </span>
                            ) : done ? (
                              <button
                                type="button"
                                onClick={() => {
                                  onClaimMission(m.id, m.reward);
                                  sound.playCoinBank(m.reward);
                                }}
                                className="h-8 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-[11.5px]"
                              >
                                Забрать
                              </button>
                            ) : (
                              <span className={mutedText}>{pct}%</span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── SETTINGS ("Настройки") ── */}
                {activeApp === 'settings' && (
                  <div className="space-y-4 pb-4 pt-1">
                    {/* Appearance */}
                    <div className="space-y-1.5">
                      <div className={`px-1 text-[11.5px] font-semibold ${mutedText}`}>
                        Оформление и экран
                      </div>
                      <div className={`rounded-2xl border p-3.5 space-y-3 ${groupCardBg}`}>
                        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/10 dark:bg-white/[0.06]">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePhoneSettings({ ...phoneSettings, theme: 'dark' })
                            }
                            className={`h-10 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition ${
                              phoneSettings.theme === 'dark'
                                ? 'bg-[#2c313d] text-white shadow-sm'
                                : mutedText
                            }`}
                          >
                            <Moon className="w-3.5 h-3.5" />
                            Тёмная
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePhoneSettings({ ...phoneSettings, theme: 'light' })
                            }
                            className={`h-10 rounded-lg text-[12px] font-semibold flex items-center justify-center gap-1.5 transition ${
                              phoneSettings.theme === 'light'
                                ? 'bg-white text-[#111318] shadow-sm'
                                : mutedText
                            }`}
                          >
                            <Sun className="w-3.5 h-3.5" />
                            Светлая
                          </button>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[12px] mb-1.5">
                            <span className={mutedText}>Яркость экрана</span>
                            <span className="font-mono-num font-bold">{phoneSettings.brightness}%</span>
                          </div>
                          <input
                            type="range"
                            min={55}
                            max={100}
                            value={phoneSettings.brightness}
                            onChange={(e) =>
                              onUpdatePhoneSettings({
                                ...phoneSettings,
                                brightness: Number(e.target.value),
                              })
                            }
                            className="w-full accent-[#ff6a1a]"
                          />
                        </div>

                        <div className={`flex items-center justify-between pt-2.5 border-t ${dividerClass}`}>
                          <div className="text-[12px]">
                            Батарея <span className={mutedText}>·</span>{' '}
                            <b className="font-mono-num">{batteryPct}%</b>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePhoneSettings({
                                ...phoneSettings,
                                charging: !phoneSettings.charging,
                                simBattery: phoneSettings.charging
                                  ? phoneSettings.simBattery
                                  : Math.min(100, phoneSettings.simBattery + 5),
                              })
                            }
                            className={`h-9 px-3 rounded-xl border text-[11.5px] font-semibold flex items-center gap-1.5 transition ${
                              phoneSettings.charging
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                                : controlBg
                            }`}
                          >
                            <BatteryCharging className="w-3.5 h-3.5" />
                            {phoneSettings.charging ? 'Заряжается' : 'Зарядить'}
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Wallpapers */}
                    <div className="space-y-1.5">
                      <div className={`px-1 text-[11.5px] font-semibold ${mutedText}`}>
                        Обои экрана домой
                      </div>
                      <div className={`rounded-2xl border p-3 ${groupCardBg}`}>
                        <div className="grid grid-cols-3 gap-2">
                          {PHONE_WALLPAPERS.map((wp) => {
                            const active = phoneSettings.wallpaper === wp.id;
                            return (
                              <button
                                key={wp.id}
                                type="button"
                                onClick={() => {
                                  onUpdatePhoneSettings({
                                    ...phoneSettings,
                                    wallpaper: wp.id as PhoneWallpaperId,
                                  });
                                  sound.playTick();
                                }}
                                className={`h-14 rounded-xl p-1.5 flex items-end text-left border-2 transition ${
                                  active ? 'border-[#ff6a1a]' : 'border-transparent'
                                }`}
                                style={{ background: wp.preview }}
                              >
                                <span className="text-[9.5px] font-semibold text-white drop-shadow leading-tight">
                                  {wp.name}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Game Environment */}
                    <div className="space-y-1.5">
                      <div className={`px-1 text-[11.5px] font-semibold ${mutedText}`}>
                        Мир и управление
                      </div>
                      <div className={`rounded-2xl border p-3.5 space-y-3 ${groupCardBg}`}>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={onToggleTimeOfDay}
                            className={`h-10 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 transition ${controlBg}`}
                          >
                            {timeOfDay === 'night' ? (
                              <>
                                <Moon className="w-3.5 h-3.5 text-sky-400" />
                                <span>Ночь</span>
                              </>
                            ) : (
                              <>
                                <Sun className="w-3.5 h-3.5 text-amber-400" />
                                <span>День</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={onToggleMute}
                            className={`h-10 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 transition ${controlBg}`}
                          >
                            {muted ? (
                              <>
                                <VolumeX className="w-3.5 h-3.5 text-rose-500" />
                                <span>Звук выкл</span>
                              </>
                            ) : (
                              <>
                                <Volume2 className="w-3.5 h-3.5 text-emerald-500" />
                                <span>Звук вкл</span>
                              </>
                            )}
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          {MAPS.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => onSelectMap(m.id)}
                              className={`h-9 rounded-xl border text-[11px] font-semibold truncate px-1.5 transition ${
                                mapId === m.id
                                  ? 'bg-[#ff6a1a] text-white border-[#ff6a1a]'
                                  : controlBg
                              }`}
                            >
                              {m.name}
                            </button>
                          ))}
                        </div>

                        <div className="grid grid-cols-4 gap-1.5">
                          {WEATHERS.map((w) => (
                            <button
                              key={w.id}
                              type="button"
                              onClick={() => onSelectWeather(w.id)}
                              className={`h-9 rounded-xl border text-[11px] font-semibold truncate px-1 transition ${
                                weather === w.id
                                  ? 'bg-sky-500 text-white border-sky-500'
                                  : controlBg
                              }`}
                            >
                              {w.name}
                            </button>
                          ))}
                        </div>

                        <div className={`divide-y border-t pt-1 ${dividerClass}`}>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isMainMenu) onClose();
                              onOpenTransfers();
                            }}
                            className="w-full h-11 flex items-center justify-between text-[12.5px] font-semibold"
                          >
                            <span className="flex items-center gap-2">
                              <ArrowLeftRight className="w-4 h-4 text-emerald-500" />
                              <span>Переводы блексов</span>
                            </span>
                            <ChevronRight className="w-4 h-4 opacity-50" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isMainMenu) onClose();
                              onOpenTutorial();
                            }}
                            className="w-full h-11 flex items-center justify-between text-[12.5px] font-semibold"
                          >
                            <span className="flex items-center gap-2">
                              <HelpCircle className="w-4 h-4 text-sky-500" />
                              <span>Управление и трюки</span>
                            </span>
                            <ChevronRight className="w-4 h-4 opacity-50" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (!isMainMenu) onClose();
                              onOpenFullAdminSettings();
                            }}
                            className="w-full h-11 flex items-center justify-between text-[12.5px] font-semibold"
                          >
                            <span>Вещи и полные настройки</span>
                            <ChevronRight className="w-4 h-4 opacity-50" />
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Reset */}
                    <div className={`rounded-2xl border p-3.5 space-y-2 ${groupCardBg}`}>
                      <div className="text-[13px] font-bold text-rose-500">Начать заново</div>
                      <div className={`text-[11.5px] ${mutedText}`}>
                        Сбросит блексы, самокаты и задания к началу игры.
                      </div>
                      {confirmGameReset ? (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              onFullResetGame();
                              setConfirmGameReset(false);
                              sound.playTick();
                            }}
                            className="h-10 rounded-xl bg-[#ff3b30] text-white text-[12px] font-bold"
                          >
                            Да, сбросить всё
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmGameReset(false)}
                            className={`h-10 rounded-xl border text-[12px] font-semibold ${controlBg}`}
                          >
                            Отмена
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmGameReset(true)}
                          className={`w-full h-10 rounded-xl border text-rose-500 text-[12.5px] font-bold flex items-center justify-center gap-1.5 ${controlBg}`}
                        >
                          <RotateCcw className="w-4 h-4" />
                          <span>Начать игру заново</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* ── FULL CLASSIC ADMIN PANEL (как у обычного старого) ── */}
                {activeApp === 'admin' && (
                  <div className="space-y-3 pb-3 pt-1">
                    <div className="rounded-xl bg-[#141921] border border-white/10 p-3 flex items-center justify-between text-xs text-white">
                      <div>
                        <span className="text-white/55">Зашло всего: </span>
                        <b className="font-mono-num">{totalPlayers.toLocaleString('ru-RU')}</b>
                      </div>
                      <div>
                        <span className="text-white/55">Онлайн: </span>
                        <b className="font-mono-num text-emerald-400">
                          {onlinePlayersCount.toLocaleString('ru-RU')}
                        </b>
                      </div>
                    </div>

                    <AdminPanelBody
                      totalPlayers={totalPlayers}
                      coins={coins}
                      blackoff={blackoff}
                      authUser={authUser}
                      currentScooterId={currentScooterId}
                      ownedScooters={ownedScooters}
                      ownedVesc={ownedVesc}
                      ownedMotors={ownedMotors}
                      ownedScootersCount={ownedScooters.length}
                      ownedHelmetsCount={ownedHelmetsCount}
                      ownedOutfitsCount={ownedOutfitsCount}
                      onAddCoins={onAddCoins}
                      onRemoveCoins={onRemoveCoins}
                      onResetCoins={onResetCoins}
                      onSetCoins={onSetCoins}
                      onAddBlackoff={onAddBlackoff}
                      onRemoveBlackoff={onRemoveBlackoff}
                      onResetBlackoff={onResetBlackoff}
                      onSetBlackoff={onSetBlackoff}
                      onSetSelfVip={onSetSelfVip}
                      onAdminSelectScooter={onAdminSelectScooter}
                      onAdminUnlockAllScooters={onAdminUnlockAllScooters}
                      onFullResetSelf={onFullResetGame}
                      onLogout={onLogout}
                      onLiveFeedChanged={onRefreshLiveFeed}
                      onSessionChange={(unlocked, sess) => {
                        setIsBlackAdmin(
                          Boolean(unlocked && sess && sess.staffId === 'black' && sess.role === 'owner')
                        );
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Authentic iOS Home Indicator */}
              <div className="relative z-20 py-1.5 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  aria-label="Домой"
                  onClick={() => {
                    if (activeApp !== 'home') {
                      setActiveApp('home');
                    } else if (!isMainMenu) {
                      onClose();
                    }
                  }}
                  className={`w-32 h-[5px] rounded-full transition opacity-75 hover:opacity-100 ${
                    activeApp === 'home' || useDarkCanvas ? 'bg-white' : 'bg-[#111318]'
                  }`}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Live Garage + Front-Facing Rider Showcase (Desktop & Landscape) */}
      <div className="hidden md:flex flex-1 min-w-0 h-full rounded-[28px] bg-[#0e131b]/92 border border-white/12 p-4 lg:p-5 flex-col justify-between gap-3 shadow-[0_24px_75px_rgba(0,0,0,0.75)] overflow-y-auto mobile-scroll">
        {/* Top Brand + Player + Telemetry Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#ff8b4a]">
              BLACK STANT · ГАРАЖ И ПЕРСОНАЖ
            </div>
            <h2 className="font-display text-2xl lg:text-3xl font-black text-white leading-tight truncate mt-0.5">
              {currentScooter.name}
            </h2>
            <div className="mt-1 flex items-center gap-2 text-xs text-white/65 font-mono-num flex-wrap">
              <span>{currentScooter.subtitle}</span>
              <span>·</span>
              <span className="text-white font-bold">до {currentStats.maxKmh} км/ч</span>
              <span>·</span>
              <span>Тяга ×{currentStats.power}</span>
              <span>·</span>
              <span className="text-amber-300 font-bold">
                🪙 {Math.floor(coins).toLocaleString('ru-RU')}
              </span>
              <span>·</span>
              <span className="text-cyan-300 font-bold">
                💎 {Math.floor(blackoff).toLocaleString('ru-RU')} blackoff
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playTick();
                onToggleTimeOfDay();
              }}
              className="h-10 px-3 rounded-xl bg-white/8 hover:bg-white/14 border border-white/12 text-white text-xs font-bold flex items-center gap-1.5 transition"
            >
              {timeOfDay === 'night' ? (
                <>
                  <Sun className="w-4 h-4 text-amber-300" />
                  <span>Ночь</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-sky-300" />
                  <span>День</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onRideNow}
              className="h-10 px-5 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white font-display font-extrabold text-sm flex items-center gap-2 shadow-lg transition"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Выехать</span>
            </button>
          </div>
        </div>

        {/* Large Animated Stage: Front-Facing Rider + Your Scooter */}
        <RiderAvatarStage
          outfitId={currentOutfitId}
          helmetId={currentHelmetId}
          scooter={currentScooter}
          paint={paints[currentScooter.id]}
          lightId={currentLight}
          underglowId={currentUnderglow}
          timeOfDay={timeOfDay}
          showcase
        />

        {/* Quick Garage Switcher Strip right next to the iPhone */}
        <div className="rounded-2xl bg-black/35 border border-white/10 p-3 space-y-2 shrink-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-white/80 flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-[#ff8b4a]" />
              Твой гараж ({sortedOwnedScooters.length})
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playTick();
                  setActiveApp('garage');
                }}
                className="text-[11px] font-bold text-white/75 hover:text-white"
              >
                Управление ›
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isMainMenu) onClose();
                  onOpenShop();
                }}
                className="text-[11px] font-bold text-[#ff8b4a] hover:underline"
              >
                Магазин ›
              </button>
            </div>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1 mobile-scroll">
            {sortedOwnedScooters.map((id) => {
              const s = getScooter(id);
              const active = currentScooterId === id;
              const sVesc = getScooterEquippedVesc(scooterVescs, id, ownedVesc.includes(id));
              const sAkb = getScooterEquippedAkb(scooterAkbs, id);
              const st = getEffectiveScooterStats(
                s,
                sVesc,
                ownedMotors.includes(id),
                sAkb
              );
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    sound.playTick();
                    onSelectScooter(id);
                  }}
                  className={`min-w-[144px] rounded-xl border p-2 flex items-center gap-2 text-left transition shrink-0 ${
                    active
                      ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-[0_0_0_1px_rgba(255,106,26,0.35)]'
                      : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-white/80'
                  }`}
                >
                  <div className="w-10 h-10 rounded-lg bg-[#e9eef4] p-0.5 shrink-0 flex items-center justify-center">
                    <ScooterThumb scooter={s} paint={paints[id]} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11.5px] font-bold leading-tight truncate">{s.name}</div>
                    <div className="text-[10px] font-mono-num text-white/55 mt-0.5">
                      {st.maxKmh} км/ч
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick Customization Strip: Helmets & Outfits */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-2.5 shrink-0">
          {/* Helmet Picker */}
          <div className="rounded-2xl bg-black/35 border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white/75 flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-teal-400" />
                Шлем ({ownedHelmets.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!isMainMenu) onClose();
                  onOpenHelmets();
                }}
                className="text-[11px] font-bold text-[#ff8b4a] hover:underline"
              >
                Открыть все ›
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ownedHelmets.map((hid) => {
                const h = getHelmet(hid);
                const active = currentHelmetId === hid;
                return (
                  <button
                    key={hid}
                    type="button"
                    onClick={() => {
                      sound.playTick();
                      onSelectHelmet(hid);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-teal-500 border-teal-400 text-[#051a17]'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-white/85'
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

          {/* Outfit Picker */}
          <div className="rounded-2xl bg-black/35 border border-white/10 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white/75 flex items-center gap-1.5">
                <Shirt className="w-3.5 h-3.5 text-purple-400" />
                Одежда ({ownedOutfits.length})
              </span>
              <button
                type="button"
                onClick={() => {
                  if (!isMainMenu) onClose();
                  onOpenOutfits();
                }}
                className="text-[11px] font-bold text-purple-300 hover:underline"
              >
                Гардероб ›
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {ownedOutfits.map((oid) => {
                const o = getOutfit(oid);
                const active = currentOutfitId === oid;
                return (
                  <button
                    key={oid}
                    type="button"
                    onClick={() => {
                      sound.playTick();
                      onSelectOutfit(oid);
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                      active
                        ? 'bg-purple-500 border-purple-400 text-white'
                        : 'bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-white/85'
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
      </div>
    </div>
  );
}
