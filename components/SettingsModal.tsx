import { useEffect, useState } from 'react';
import {
  X,
  Volume2,
  VolumeX,
  Users,
  ShieldCheck,
  Lock,
  Send,
  Wallet,
  Gift,
  Crown,
  ExternalLink,
  Sun,
  Moon,
  CloudRain,
  CloudFog,
  Snowflake,
  MapPin,
  Shirt,
  Shield,
  ShoppingBag,
  HelpCircle,
  ChevronRight,
} from 'lucide-react';
import { PWAInstallButton } from './PWAInstallButton';
import { AdminPanelBody } from './AdminPanelBody';
import { formatWalletId, loadWalletProfile } from '../utils/transfers';
import { type ScooterId } from '../data/scooters';
import {
  MAPS,
  WEATHERS,
  type MapId,
  type TimeOfDay,
  type WeatherId,
} from '../data/maps';
import {
  getStoredAdminSession,
  getStoredAdminToken,
  type AdminSessionInfo,
  type AuthUser,
} from '../utils/accountApi';

interface SettingsModalProps {
  muted: boolean;
  onToggleMute: () => void;
  mapId: MapId;
  onSelectMap: (id: MapId) => void;
  timeOfDay: TimeOfDay;
  onToggleTimeOfDay: () => void;
  weather: WeatherId;
  onSelectWeather: (id: WeatherId) => void;
  currentScooterName: string;
  currentOutfitName: string;
  currentHelmetName: string;
  onOpenShop: () => void;
  onOpenOutfits: () => void;
  onOpenHelmets: () => void;
  onOpenTutorial: () => void;
  onOpenPromo: () => void;
  totalPlayers: number;
  coins: number;
  blackoff?: number;
  authUser: AuthUser | null;
  currentScooterId: ScooterId;
  ownedScooters: ScooterId[];
  ownedVesc?: ScooterId[];
  ownedMotors?: ScooterId[];
  ownedScootersCount: number;
  ownedHelmetsCount: number;
  ownedOutfitsCount: number;
  initialPayLink?: string;
  onAddCoins: (amount: number) => void;
  onRemoveCoins: (amount: number) => void;
  onResetCoins: () => void;
  onSetCoins: (amount: number) => void;
  onAddBlackoff?: (amount: number) => void;
  onRemoveBlackoff?: (amount: number) => void;
  onResetBlackoff?: () => void;
  onSetBlackoff?: (amount: number) => void;
  onSetSelfVip?: (vip: boolean) => void;
  onAdminSelectScooter: (id: ScooterId) => void;
  onAdminUnlockAllScooters: () => void;
  onFullResetSelf: () => void;
  onLogout: () => void;
  onOpenReceiveWallet: () => void;
  onLiveFeedChanged?: () => void;
  onClose: () => void;
}

export function SettingsModal({
  muted,
  onToggleMute,
  mapId,
  onSelectMap,
  timeOfDay,
  onToggleTimeOfDay,
  weather,
  onSelectWeather,
  currentScooterName,
  currentOutfitName,
  currentHelmetName,
  onOpenShop,
  onOpenOutfits,
  onOpenHelmets,
  onOpenTutorial,
  onOpenPromo,
  totalPlayers,
  coins,
  blackoff = 0,
  authUser,
  currentScooterId,
  ownedScooters,
  ownedVesc = [],
  ownedMotors = [],
  ownedScootersCount,
  ownedHelmetsCount,
  ownedOutfitsCount,
  initialPayLink = '',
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
  onFullResetSelf,
  onLogout,
  onOpenReceiveWallet,
  onLiveFeedChanged,
  onClose,
}: SettingsModalProps) {
  const hasRememberedAdmin = Boolean(getStoredAdminToken());
  const [adminOpen, setAdminOpen] = useState(Boolean(initialPayLink) || hasRememberedAdmin);
  const [adminUnlocked, setAdminUnlocked] = useState(hasRememberedAdmin);
  const [adminSession, setAdminSession] = useState<AdminSessionInfo | null>(() =>
    getStoredAdminSession()
  );
  const [myWallet] = useState(() => loadWalletProfile());

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center p-3 sm:p-5 bg-[#090c11]/85 backdrop-blur-sm overflow-y-auto mobile-scroll"
      style={{
        paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
      }}
    >
      <div className="w-full max-w-md md:max-w-3xl rounded-3xl bg-[#12171f] border border-white/[0.08] p-4 sm:p-6 shadow-2xl my-auto text-left space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              Настройки
            </h2>
            <p className="text-xs text-white/55 mt-1">
              Звук, атмосфера, экипировка и профиль
              {authUser?.username ? ` · ${authUser.username}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть настройки"
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.98] flex items-center justify-center text-white/80 transition shrink-0 focus-visible:outline-2 focus-visible:outline-[#ff6a1a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Actions Strip */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[48px] rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition px-3 active:scale-[0.98] whitespace-nowrap ${
              muted
                ? 'bg-[#181f29] border-white/[0.08] text-white/70 hover:text-white'
                : 'bg-[#ff6a1a]/15 border-[#ff6a1a]/40 text-white hover:bg-[#ff6a1a]/25'
            }`}
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="truncate">Звук выкл</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-[#ff8b4a] shrink-0" />
                <span className="truncate">Звук вкл</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenTutorial();
            }}
            className="min-h-[48px] rounded-2xl bg-[#181f29] hover:bg-white/[0.07] border border-white/[0.08] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition px-3 active:scale-[0.98] whitespace-nowrap"
          >
            <HelpCircle className="w-4 h-4 text-sky-300 shrink-0" />
            <span className="truncate">Управление</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenPromo();
            }}
            className="min-h-[48px] rounded-2xl bg-[#ff6a1a]/15 hover:bg-[#ff6a1a]/25 border border-[#ff6a1a]/35 text-[#ffc599] text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition px-3 active:scale-[0.98] whitespace-nowrap"
          >
            <Gift className="w-4 h-4 text-[#ff8b4a] shrink-0" />
            <span className="truncate">Промокод</span>
          </button>
        </div>

        {/* 2-Column Main Settings Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* World, Time & Weather */}
          <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#ff8b4a]" />
                <span>Локация и погода</span>
              </div>
              <div className="flex items-center p-1 rounded-xl bg-[#11161d] border border-white/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    if (timeOfDay !== 'day') onToggleTimeOfDay();
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    timeOfDay === 'day'
                      ? 'bg-amber-500/20 text-amber-200'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>День</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (timeOfDay !== 'night') onToggleTimeOfDay();
                  }}
                  className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                    timeOfDay === 'night'
                      ? 'bg-indigo-500/25 text-indigo-200'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Ночь</span>
                </button>
              </div>
            </div>

            <div>
              <div className="text-xs text-white/50 font-medium mb-2">Погода</div>
              <div className="grid grid-cols-4 gap-1.5">
                {WEATHERS.map((w) => {
                  const active = weather === w.id;
                  const Icon =
                    w.id === 'rain'
                      ? CloudRain
                      : w.id === 'fog'
                        ? CloudFog
                        : w.id === 'snow'
                          ? Snowflake
                          : Sun;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => onSelectWeather(w.id)}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border flex flex-col sm:flex-row items-center justify-center gap-1 transition px-1.5 ${
                        active
                          ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                          : 'bg-[#11161d] border-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate max-w-full">{w.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="text-xs text-white/50 font-medium mb-2">Карта</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {MAPS.map((mp) => {
                  const active = mapId === mp.id;
                  return (
                    <button
                      key={mp.id}
                      type="button"
                      onClick={() => onSelectMap(mp.id)}
                      className={`min-h-[44px] rounded-xl text-xs font-semibold border transition px-2 truncate ${
                        active
                          ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                          : 'bg-[#11161d] border-white/[0.06] text-white/65 hover:text-white hover:bg-white/[0.04]'
                      }`}
                    >
                      {mp.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Rider Gear Interactive Rows */}
          <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/[0.07]">
              <div className="text-sm font-bold text-white flex items-center gap-2">
                <Shirt className="w-4 h-4 text-[#ff8b4a]" />
                <span>Гараж и вещи</span>
              </div>
              <span className="text-xs text-white/50 font-mono-num">
                {ownedScootersCount + ownedOutfitsCount + ownedHelmetsCount} шт.
              </span>
            </div>

            <div className="divide-y divide-white/[0.07] flex-1 flex flex-col justify-center">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenShop();
                }}
                className="w-full min-h-[56px] py-2 flex items-center justify-between gap-3 text-left hover:opacity-85 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-[#ff6a1a]/12 text-[#ff8b4a] flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/50">Самокат · {ownedScootersCount} в гараже</div>
                    <div className="text-sm font-semibold text-white truncate">{currentScooterName}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/40 group-hover:text-white/80 shrink-0 transition" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenOutfits();
                }}
                className="w-full min-h-[56px] py-2 flex items-center justify-between gap-3 text-left hover:opacity-85 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] text-white/85 flex items-center justify-center shrink-0">
                    <Shirt className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/50">Одежда · {ownedOutfitsCount} шт.</div>
                    <div className="text-sm font-semibold text-white truncate">{currentOutfitName}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/40 group-hover:text-white/80 shrink-0 transition" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenHelmets();
                }}
                className="w-full min-h-[56px] py-2 flex items-center justify-between gap-3 text-left hover:opacity-85 transition group"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-white/[0.06] text-white/85 flex items-center justify-center shrink-0">
                    <Shield className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-white/50">Шлем · {ownedHelmetsCount} шт.</div>
                    <div className="text-sm font-semibold text-white truncate">{currentHelmetName}</div>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-white/40 group-hover:text-white/80 shrink-0 transition" />
              </button>
            </div>
          </div>
        </div>

        {/* Account, Wallet, PWA & Support Row */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          {/* Wallet, Players & Support List */}
          <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] px-4 divide-y divide-white/[0.07]">
            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
                  <Wallet className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">Кошелёк переводов</div>
                  <div className="text-xs text-white/50 font-mono-num">
                    {formatWalletId(myWallet.walletId)}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onOpenReceiveWallet}
                className="min-h-[40px] px-3.5 rounded-xl bg-emerald-500/18 hover:bg-emerald-500/28 border border-emerald-400/25 text-emerald-200 font-semibold text-xs transition whitespace-nowrap shrink-0"
              >
                Код и ссылка
              </button>
            </div>

            <a
              href="https://t.me/durov0113"
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 flex items-center justify-between gap-3 hover:opacity-85 transition"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-sky-500/18 text-sky-300 flex items-center justify-center shrink-0">
                  <Send className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">Поддержка в Telegram</div>
                  <div className="text-xs text-sky-300 font-mono-num">@durov0113</div>
                </div>
              </div>
              <span className="min-h-[40px] px-3.5 rounded-xl bg-sky-500/20 text-sky-200 font-semibold text-xs flex items-center gap-1.5 whitespace-nowrap shrink-0">
                <span>Написать</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </span>
            </a>

            <div className="py-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-[#ff6a1a]/15 text-[#ff8b4a] flex items-center justify-center shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-white">Всего игроков</div>
                  <div className="text-xs text-white/50">Зарегистрировано в игре</div>
                </div>
              </div>
              <div className="font-mono-num text-lg font-extrabold text-white">
                {totalPlayers.toLocaleString('ru-RU')}
              </div>
            </div>
          </div>

          {/* PWA Install & Team Credits */}
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl bg-[#16221c] border border-emerald-400/20 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-white">Приложение BLACK STANT</span>
                <span className="text-xs text-emerald-300 font-medium">На экран «Домой»</span>
              </div>
              <p className="text-xs text-white/60 leading-relaxed">
                Установи игру на телефон или компьютер для запуска на весь экран без браузера.
              </p>
              <PWAInstallButton />
            </div>

            <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 flex-1">
              <div className="text-sm font-bold text-white pb-2.5 border-b border-white/[0.07]">
                Команда BLACK STANT
              </div>
              <div className="divide-y divide-white/[0.06] text-xs">
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 font-bold text-white truncate">
                    <Crown className="w-3.5 h-3.5 text-[#ffd34d] shrink-0" />
                    <span className="truncate">BLACKDA4K</span>
                  </span>
                  <span className="text-[#ffd34d] font-medium shrink-0">Создатель</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-white/90 truncate">Shampyr (shampyp)</span>
                  <span className="text-white/55 text-right shrink-0">Тестер · Модератор · Помощник</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-white/90 truncate">StantF1</span>
                  <span className="text-white/55 text-right shrink-0">Тестер · Помощник</span>
                </div>
                <div className="py-2 flex items-center justify-between gap-2">
                  <span className="font-semibold text-white/90 truncate">BMX_PIDAR (BMXER_PIDOR)</span>
                  <span className="text-white/55 text-right shrink-0">Тестер</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Panel Section */}
        <div className="rounded-2xl bg-[#161c25] border border-white/[0.07] p-4">
          <button
            type="button"
            onClick={() => setAdminOpen((v) => !v)}
            className="w-full min-h-[44px] flex items-center justify-between text-left"
          >
            <div className="flex items-center gap-2.5">
              {adminUnlocked ? (
                <ShieldCheck className="w-5 h-5 text-[#4ade80]" />
              ) : (
                <Lock className="w-5 h-5 text-[#ff8b4a]" />
              )}
              <span className="font-display font-bold text-base text-white">Админ-панель</span>
            </div>
            <span className="text-xs font-semibold text-white/55">
              {adminUnlocked
                ? `${adminSession?.actor || 'Админ'}`
                : adminOpen
                  ? 'Скрыть'
                  : 'Открыть'}
            </span>
          </button>

          {adminOpen && (
            <div className="mt-3.5 border-t border-white/[0.07] pt-3.5">
              <AdminPanelBody
                totalPlayers={totalPlayers}
                coins={coins}
                blackoff={blackoff}
                authUser={authUser}
                currentScooterId={currentScooterId}
                ownedScooters={ownedScooters}
                ownedVesc={ownedVesc}
                ownedMotors={ownedMotors}
                ownedScootersCount={ownedScootersCount}
                ownedHelmetsCount={ownedHelmetsCount}
                ownedOutfitsCount={ownedOutfitsCount}
                initialPayLink={initialPayLink}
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
                onFullResetSelf={onFullResetSelf}
                onLogout={onLogout}
                onLiveFeedChanged={onLiveFeedChanged}
                onSessionChange={(unlocked, sess) => {
                  setAdminUnlocked(unlocked);
                  setAdminSession(sess);
                }}
              />
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[48px] px-5 rounded-2xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.99] text-white font-display font-bold text-sm border border-white/[0.08] transition"
        >
          Готово
        </button>
      </div>
    </div>
  );
}
