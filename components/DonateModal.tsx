import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Coins,
  Crown,
  Gem,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  UserPlus,
  XCircle,
} from 'lucide-react';
import {
  getScooterBlackoffPrice,
  SCOOTERS,
  type ScooterId,
} from '../data/scooters';
import {
  createDonateOrder,
  fetchMyDonateOrders,
  type AuthUser,
  type DonateOrderItem,
} from '../utils/accountApi';
import { sound } from '../utils/sound';

interface DonateModalProps {
  coins: number;
  blackoff: number;
  vip: boolean;
  user: AuthUser | null;
  ownedScooters: ScooterId[];
  busyScooterId?: ScooterId | null;
  shopNotice?: string;
  onBuyBlackoffScooter: (id: ScooterId) => void;
  onOrdersSynced?: (bals: { blackoff: number; vip: boolean; coins: number }) => void;
  onOpenRegister: () => void;
  onClose: () => void;
}

interface CoinPack {
  id: string;
  amount: number;
  label: string;
  shortLabel: string;
  priceUsd: number;
  note: string;
  featured?: boolean;
}

const TELEGRAM_HANDLE = 'durov0113';

function usdToStars(usd: number): number {
  return Math.max(25, Math.round(usd * 50));
}

const BLACKOFF_PACKS: CoinPack[] = [
  {
    id: 'blackoff_10k',
    amount: 10000,
    label: '10 000 blackoff',
    shortLabel: '10К blackoff',
    priceUsd: 4,
    note: 'Старт донат-валюты',
  },
  {
    id: 'blackoff_25k',
    amount: 25000,
    label: '25 000 blackoff',
    shortLabel: '25К blackoff',
    priceUsd: 9,
    note: 'Хватит на Kugoo G4 Max',
  },
  {
    id: 'blackoff_50k',
    amount: 50000,
    label: '50 000 blackoff',
    shortLabel: '50К blackoff',
    priceUsd: 16,
    note: 'Хватит на Kugoo G5 (100 км/ч)',
  },
  {
    id: 'blackoff_100k',
    amount: 100000,
    label: '100 000 blackoff',
    shortLabel: '100К blackoff',
    priceUsd: 29,
    note: 'G4 Max + G5 и ещё останется',
  },
  {
    id: 'blackoff_250k',
    amount: 250000,
    label: '250 000 blackoff',
    shortLabel: '250К blackoff',
    priceUsd: 65,
    note: 'Крупный запас донат-валюты',
  },
  {
    id: 'blackoff_500k',
    amount: 500000,
    label: '500 000 blackoff',
    shortLabel: '500К blackoff',
    priceUsd: 115,
    note: 'Полмиллиона blackoff',
  },
  {
    id: 'blackoff_1m',
    amount: 1000000,
    label: '1 000 000 blackoff',
    shortLabel: '1 лям blackoff',
    priceUsd: 199,
    note: 'Максимум · 1 лям донат-валюты blackoff',
    featured: true,
  },
];

const COIN_PACKS: CoinPack[] = [
  {
    id: 'coins_10k',
    amount: 10000,
    label: '10 000 блексов',
    shortLabel: '10К блексов',
    priceUsd: 0.5,
    note: 'Старт на Kugoo G2',
  },
  {
    id: 'coins_50k',
    amount: 50000,
    label: '50 000 блексов',
    shortLabel: '50К блексов',
    priceUsd: 1,
    note: 'Хватит на Kugoo F3',
  },
  {
    id: 'coins_100k',
    amount: 100000,
    label: '100 000 блексов',
    shortLabel: '100К блексов',
    priceUsd: 2,
    note: 'Сразу на Kugoo G2 Pro',
  },
  {
    id: 'coins_500k',
    amount: 500000,
    label: '500 000 блексов',
    shortLabel: '500К блексов',
    priceUsd: 4,
    note: 'Хватит на Dualtron Thunder 3',
  },
  {
    id: 'coins_1m',
    amount: 1000000,
    label: '1 000 000 блексов',
    shortLabel: '1 лям блексов',
    priceUsd: 6,
    note: 'Максимальная выгода · 3 кейса + гараж',
    featured: true,
  },
];

function buildTelegramDonateUrl(
  itemTitle: string,
  priceUsd: number,
  payMethod: 'usd' | 'stars',
  username?: string | null,
  orderId?: string
): string {
  const stars = usdToStars(priceUsd);
  const priceLabel =
    payMethod === 'stars'
      ? `⭐ ${stars.toLocaleString('ru-RU')} звёзд ТГ ($${priceUsd})`
      : `$${priceUsd} (или ⭐ ${stars.toLocaleString('ru-RU')} звёзд ТГ)`;
  const accountPart = username ? ` Мой ник в игре: @${username}.` : '';
  const orderPart = orderId ? ` Заявка №${orderId.slice(-6)}.` : '';
  const text = `Привет! Хочу купить донат в BLACK STANT: ${itemTitle} за ${priceLabel}.${accountPart}${orderPart}`;
  return `https://t.me/${TELEGRAM_HANDLE}?text=${encodeURIComponent(text)}`;
}

export function DonateModal({
  coins,
  blackoff,
  vip,
  user,
  ownedScooters,
  busyScooterId,
  shopNotice,
  onBuyBlackoffScooter,
  onOrdersSynced,
  onOpenRegister,
  onClose,
}: DonateModalProps) {
  const [payMethod, setPayMethod] = useState<'usd' | 'stars'>('usd');
  const [orders, setOrders] = useState<DonateOrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [creatingPackId, setCreatingPackId] = useState<string | null>(null);
  const [orderNotice, setOrderNotice] = useState<{
    ok: boolean;
    text: string;
    tgUrl?: string;
  } | null>(null);

  const blackoffScooters = useMemo(
    () =>
      SCOOTERS.filter((s) => getScooterBlackoffPrice(s) > 0).sort(
        (a, b) => getScooterBlackoffPrice(a) - getScooterBlackoffPrice(b)
      ),
    []
  );

  const loadOrders = useCallback(async () => {
    if (!user) {
      setOrders([]);
      return;
    }
    setOrdersLoading(true);
    const res = await fetchMyDonateOrders();
    setOrdersLoading(false);
    if (res.ok) {
      setOrders(res.data.orders);
      onOrdersSynced?.({
        blackoff: res.data.blackoff,
        vip: res.data.vip,
        coins: res.data.coins,
      });
    }
  }, [user, onOrdersSynced]);

  useEffect(() => {
    if (!user) return;
    void loadOrders();
    const id = window.setInterval(() => {
      void loadOrders();
    }, 8000);
    return () => window.clearInterval(id);
  }, [user, loadOrders]);

  const handleCreateOrder = async (
    packId: string,
    title: string,
    priceUsd: number
  ) => {
    if (!user) {
      onOpenRegister();
      return;
    }
    if (creatingPackId) return;
    setCreatingPackId(packId);
    setOrderNotice(null);
    const res = await createDonateOrder(packId, payMethod);
    setCreatingPackId(null);
    if (!res.ok) {
      setOrderNotice({ ok: false, text: res.error });
      return;
    }
    sound.playBuy();
    setOrders((prev) => [res.data, ...prev.filter((o) => o.id !== res.data.id)]);
    const tgUrl = buildTelegramDonateUrl(
      title,
      priceUsd,
      payMethod,
      user.username,
      res.data.id
    );
    setOrderNotice({
      ok: true,
      text: `Заявка отправлена по сети для @${user.username}! Напиши @${TELEGRAM_HANDLE} для оплаты — после подтверждения BLACK награда придёт автоматически.`,
      tgUrl,
    });
  };

  const directTgUrl = `https://t.me/${TELEGRAM_HANDLE}?text=${encodeURIComponent(
    user?.username
      ? `Привет! Вопрос по донату в BLACK STANT. Мой ник: @${user.username}`
      : 'Привет! Вопрос по донату в BLACK STANT.'
  )}`;

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center p-3.5 sm:p-4 bg-[#0a0d12]/80 backdrop-blur-[2px] overflow-y-auto mobile-scroll"
      style={{
        paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#161c24]/95 border border-white/10 p-4 sm:p-6 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
              Донат-магазин
            </h2>
            <p className="text-xs sm:text-sm text-white/60 mt-1">
              Сетевые заявки + оплата в $ или звёздах ТГ через{' '}
              <span className="text-sky-300 font-semibold">@{TELEGRAM_HANDLE}</span>
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs text-white/70 font-mono-num">
              <span>🪙 {Math.floor(coins).toLocaleString('ru-RU')}</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="text-cyan-300 font-bold">
                💎 {Math.floor(blackoff).toLocaleString('ru-RU')} blackoff
              </span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span>{vip ? 'VIP активен (×2)' : 'Статус: обычный'}</span>
              {user && (
                <>
                  <span className="text-white/25" aria-hidden="true">·</span>
                  <span className="text-emerald-300 font-sans font-semibold">@{user.username}</span>
                </>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="h-10 px-4 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-semibold text-sm flex items-center gap-1.5 border border-white/10 transition whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад
          </button>
        </div>

        {/* Payment Method Toggle ($ vs Telegram Stars) */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0f141c] border border-white/10 mb-3.5">
          <button
            type="button"
            onClick={() => setPayMethod('usd')}
            className={`h-9 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition ${
              payMethod === 'usd'
                ? 'bg-emerald-500 text-[#051a0f] shadow'
                : 'text-white/70 hover:text-white'
            }`}
          >
            💵 Оплата в $ USD
          </button>
          <button
            type="button"
            onClick={() => setPayMethod('stars')}
            className={`h-9 rounded-lg text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition ${
              payMethod === 'stars'
                ? 'bg-[#ffd34d] text-[#181303] shadow'
                : 'text-white/70 hover:text-white'
            }`}
          >
            <Star className="w-3.5 h-3.5 fill-current" />
            Звёзды ТГ (1$ = 50⭐)
          </button>
        </div>

        {/* Account hint so admin knows who to credit */}
        {!user && (
          <div className="mb-3.5 rounded-xl bg-[#1e2631] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3">
            <p className="text-xs text-white/75 leading-snug">
              Войди в аккаунт, чтобы оформлять донат-заявки по сети и получать валюту автоматически после проверки BLACK.
            </p>
            <button
              type="button"
              onClick={onOpenRegister}
              className="h-9 px-3 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white text-xs font-bold flex items-center gap-1.5 transition whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#ff8b4a]" />
              Войти
            </button>
          </div>
        )}

        {/* Network order status feedback banner */}
        {orderNotice && (
          <div
            className={`mb-3.5 rounded-xl border px-3.5 py-2.5 text-xs space-y-2 ${
              orderNotice.ok
                ? 'bg-emerald-500/14 border-emerald-400/40 text-emerald-100'
                : 'bg-rose-500/15 border-rose-400/40 text-rose-200'
            }`}
          >
            <p className="font-semibold leading-snug">{orderNotice.text}</p>
            {orderNotice.tgUrl && (
              <a
                href={orderNotice.tgUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-[#041422] font-extrabold text-xs transition"
              >
                <Send className="w-3.5 h-3.5" />
                Написать @{TELEGRAM_HANDLE} для оплаты
              </a>
            )}
          </div>
        )}

        <div className="space-y-4 max-h-[60dvh] overflow-y-auto pr-0.5 mobile-scroll">
          {/* Live Network Orders Strip */}
          {user && orders.length > 0 && (
            <div className="rounded-xl bg-[#111923] border border-sky-400/30 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-extrabold text-white flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-sky-300" />
                  Мои заявки по сети ({orders.length})
                </div>
                <button
                  type="button"
                  disabled={ordersLoading}
                  onClick={() => void loadOrders()}
                  className="h-7 px-2.5 rounded-lg bg-white/8 hover:bg-white/15 text-white/80 text-[11px] font-bold flex items-center gap-1 transition"
                >
                  <RefreshCw className={`w-3 h-3 ${ordersLoading ? 'animate-spin' : ''}`} />
                  Обновить
                </button>
              </div>
              <div className="space-y-1.5 max-h-32 overflow-y-auto mobile-scroll pr-0.5">
                {orders.slice(0, 6).map((ord) => (
                  <div
                    key={ord.id}
                    className="rounded-lg bg-[#17212e] border border-white/8 px-2.5 py-1.5 flex items-center justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{ord.title}</div>
                      <div className="text-[10px] text-white/55 font-mono-num">
                        ${ord.priceUsd} · ⭐ {ord.priceStars.toLocaleString('ru-RU')} ТГ
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {ord.status === 'pending' && (
                        <>
                          <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-200 font-bold text-[10px]">
                            ⏳ Ждёт BLACK
                          </span>
                          <a
                            href={buildTelegramDonateUrl(
                              ord.title,
                              ord.priceUsd,
                              ord.payMethod,
                              user.username,
                              ord.id
                            )}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-6 px-2 rounded bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 font-bold text-[10px] flex items-center gap-1 transition"
                          >
                            <Send className="w-2.5 h-2.5" />
                            Чат
                          </a>
                        </>
                      )}
                      {ord.status === 'approved' && (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-[10px] flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          Выдано
                        </span>
                      )}
                      {ord.status === 'rejected' && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-400/40 text-rose-300 font-bold text-[10px] flex items-center gap-1">
                          <XCircle className="w-3 h-3" />
                          Отклонено
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Donate Currency blackoff Packs */}
          <div className="rounded-xl bg-[#141f2b] border border-cyan-400/35 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                  <Gem className="w-4 h-4 text-cyan-300" />
                  Донат-валюта blackoff
                </h3>
                <p className="text-xs text-white/65 mt-0.5">
                  За <b className="text-cyan-300">blackoff</b> можно купить любой электросамокат и питбайк внизу!
                </p>
              </div>
              <span className="text-[11px] text-cyan-200/80 font-mono-num shrink-0">
                10К = $4 · ⭐200
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {BLACKOFF_PACKS.map((pack) => {
                const stars = usdToStars(pack.priceUsd);
                const isBusy = creatingPackId === pack.id;
                return (
                  <div
                    key={pack.id}
                    className={`rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3 border transition ${
                      pack.featured
                        ? 'sm:col-span-2 bg-[#162738] border-cyan-400/60'
                        : 'bg-[#192330] border-cyan-300/15 hover:border-cyan-300/40'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num text-lg sm:text-xl font-extrabold text-cyan-200 leading-tight">
                        💎 {pack.amount.toLocaleString('ru-RU')}
                      </div>
                      <div className="text-xs text-white/65 mt-1">
                        {pack.shortLabel} · {pack.note}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right font-mono-num leading-tight">
                        <div className="text-base sm:text-lg font-black text-[#ffd34d]">
                          ${pack.priceUsd}
                        </div>
                        <div className="text-[11px] font-extrabold text-amber-200/90">
                          ⭐ {stars.toLocaleString('ru-RU')} ТГ
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(creatingPackId)}
                        onClick={() =>
                          void handleCreateOrder(pack.id, pack.label, pack.priceUsd)
                        }
                        className="h-11 px-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 active:scale-[0.98] text-[#071520] font-display font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        {isBusy ? '...' : 'Заказать'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* VIP Featured Card */}
          <div className="rounded-xl bg-[#1d242f] border border-[#ffd34d]/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-xl bg-[#ffd34d]/15 border border-[#ffd34d]/35 flex items-center justify-center shrink-0">
                <Crown className="w-6 h-6 text-[#ffd34d]" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="font-display text-lg sm:text-xl font-extrabold text-white leading-tight">
                    VIP Статус
                  </h3>
                  {vip && (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Уже активен
                    </span>
                  )}
                </div>
                <p className="text-xs sm:text-sm text-white/70 mt-1 leading-snug">
                  Удваивает все блексы за вилли и трюки (×2) · золотой статус VIP в игре и топе
                </p>
              </div>
            </div>

            <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/8">
              <div className="flex items-baseline gap-2 font-mono-num">
                <span className="text-2xl font-black text-[#ffd34d]">$2</span>
                <span className="text-xs font-extrabold text-amber-200/95">
                  ⭐ {usdToStars(2)} ТГ
                </span>
              </div>
              <button
                type="button"
                disabled={Boolean(creatingPackId)}
                onClick={() =>
                  void handleCreateOrder('vip_status', 'VIP статус (×2 блексы)', 2)
                }
                className="h-11 px-5 rounded-xl bg-[#ffd34d] hover:bg-[#ffe07d] disabled:opacity-50 active:scale-[0.98] text-[#11151c] font-display font-extrabold text-sm flex items-center justify-center gap-1.5 transition whitespace-nowrap"
              >
                <Send className="w-4 h-4 shrink-0" />
                {creatingPackId === 'vip_status' ? '...' : 'Купить VIP'}
              </button>
            </div>
          </div>

          {/* Coin Packs */}
          <div>
            <div className="flex items-center justify-between mb-2.5 px-0.5">
              <h3 className="font-display text-base font-bold text-white flex items-center gap-1.5">
                <Coins className="w-4 h-4 text-[#ff8b4a]" />
                Пакеты блексов
              </h3>
              <span className="text-xs text-white/45">Сеть · $ / ⭐ ТГ</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {COIN_PACKS.map((pack) => {
                const stars = usdToStars(pack.priceUsd);
                const isBusy = creatingPackId === pack.id;
                return (
                  <div
                    key={pack.id}
                    className={`rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-3 border transition ${
                      pack.featured
                        ? 'sm:col-span-2 bg-[#202936] border-[#ff6a1a]/55'
                        : 'bg-[#1b222c] border-white/8 hover:border-white/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-num text-lg sm:text-xl font-extrabold text-white leading-tight">
                        🪙 {pack.amount.toLocaleString('ru-RU')}
                      </div>
                      <div className="text-xs text-white/60 mt-1">
                        {pack.shortLabel} · {pack.note}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <div className="text-right font-mono-num leading-tight">
                        <div className="text-base sm:text-lg font-black text-[#ffd34d]">
                          ${pack.priceUsd}
                        </div>
                        <div className="text-[11px] font-extrabold text-amber-200/90">
                          ⭐ {stars.toLocaleString('ru-RU')} ТГ
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={Boolean(creatingPackId)}
                        onClick={() =>
                          void handleCreateOrder(pack.id, pack.label, pack.priceUsd)
                        }
                        className="h-11 px-3.5 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-50 active:scale-[0.98] text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 transition whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5 shrink-0" />
                        {isBusy ? '...' : 'Заказать'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ALL Scooters Buyable with blackoff (Bottom Shop) */}
          <div className="rounded-xl bg-[#131d29] border border-cyan-400/40 p-3.5 sm:p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <h3 className="font-display text-base sm:text-lg font-extrabold text-white flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-300" />
                  Самокаты за blackoff 💎
                </h3>
                <p className="text-xs text-white/60 mt-0.5">
                  Все {blackoffScooters.length} самокатов и питбайков доступны за донат-монеты blackoff!
                </p>
              </div>
              <span className="font-mono-num text-xs font-extrabold text-cyan-300">
                💎 {Math.floor(blackoff).toLocaleString('ru-RU')}
              </span>
            </div>

            {shopNotice && (
              <div className="rounded-lg bg-amber-500/15 border border-amber-400/40 px-3 py-2 text-xs font-bold text-amber-200">
                {shopNotice}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {blackoffScooters.map((sc) => {
                const price = getScooterBlackoffPrice(sc);
                const isOwned = ownedScooters.includes(sc.id);
                const isBusy = busyScooterId === sc.id;
                const canAfford = blackoff >= price;
                return (
                  <div
                    key={sc.id}
                    className={`rounded-xl p-3 flex items-center justify-between gap-2.5 border transition ${
                      isOwned
                        ? 'bg-emerald-950/35 border-emerald-400/35'
                        : sc.donatePrice
                          ? 'bg-[#19283a] border-cyan-400/45'
                          : 'bg-[#18222f] border-white/10 hover:border-cyan-300/35'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-14 h-12 rounded-lg bg-[#e8edf3] p-1 flex items-center justify-center shrink-0">
                        <img
                          src={sc.spriteSrc}
                          alt={sc.name}
                          referrerPolicy="no-referrer"
                          onError={(e) => {
                            e.currentTarget.src = sc.originalSrc;
                          }}
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-display text-sm font-extrabold text-white truncate">
                            {sc.name}
                          </span>
                          {sc.donatePrice && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/45 text-cyan-200 text-[9px] font-black">
                              ДОНАТ
                            </span>
                          )}
                          {sc.isNew && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-400/20 border border-amber-300/45 text-amber-200 text-[9px] font-black">
                              NEW
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-white/60 font-mono-num mt-0.5">
                          до {sc.maxKmh} км/ч · ×{sc.multiplier}
                        </div>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isOwned ? (
                        <button
                          type="button"
                          onClick={() => onBuyBlackoffScooter(sc.id)}
                          className="h-9 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/45 text-emerald-200 text-xs font-extrabold whitespace-nowrap transition"
                        >
                          ✓ Взять
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={Boolean(busyScooterId)}
                          onClick={() => onBuyBlackoffScooter(sc.id)}
                          className={`h-9 px-3 rounded-lg font-mono-num text-xs font-black transition whitespace-nowrap ${
                            canAfford
                              ? 'bg-cyan-500 hover:bg-cyan-400 text-[#051824]'
                              : 'bg-[#253140] hover:bg-[#2f3e50] text-cyan-200/80 border border-cyan-400/25'
                          }`}
                        >
                          {isBusy ? '...' : `💎 ${price.toLocaleString('ru-RU')}`}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Direct Support Footer */}
          <div className="pt-2 border-t border-white/8 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-xs text-white/55">
            <span>Нажми «Заказать» — заявка сразу попадёт к BLACK, и откроется ссылка на чат @{TELEGRAM_HANDLE}.</span>
            <a
              href={directTgUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sky-300 hover:text-sky-200 font-semibold flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              Написать в Telegram
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
