export type ScooterId =
  | 'c3'
  | 'xiaomi'
  | 'gm'
  | 'm2'
  | 'ec02'
  | 'g1'
  | 'g77'
  | 'wish01'
  | 'wish02pro'
  | 'surron'
  | 'starkvarg'
  | 'g2'
  | 'f3'
  | 'g2max'
  | 'teverun'
  | 'g2ultra'
  | 'nerpa'
  | 'g2pro'
  | 'thunder1'
  | 'lx11'
  | 'thunder3'
  | 'g4custom'
  | 'g4max'
  | 'g5';

export interface ScooterSpec {
  id: ScooterId;
  name: string;
  subtitle: string;
  price: number;
  donatePrice?: number; // Цена в донат-валюте blackoff (эксклюзив только за донат)
  blackoffPrice?: number; // Альтернативная цена в донат-валюте blackoff (в донат-магазине)
  caseOnly?: boolean; // Выпадает только из кейса
  isNew?: boolean; // Бейдж «НОВИНКА» в магазине
  power: number;      // pw — мощность газа
  multiplier: number; // m — множитель монет
  maxKmh: number;     // реальная максимальная скорость (км/ч)
  maxTunedKmh?: number; // потолок скорости в фулл-тюнинге (Веск + 2-й мотор + АКБ)
  accent: string;
  underglow?: string;
  seated?: boolean;   // Сидячая посадка (M2, Wish 01)
  seatX?: number;
  seatY?: number;
  /** Координаты заднего крыла или бугеля (0..1) для реального чирка об асфальт */
  fenderX?: number;
  fenderY?: number;
  scrapeKind?: 'fender' | 'bugel';
  scrapePadPx?: number;
  /** Режим покраски: 'single' (1 цвет, например G2 Pro) или 'dual' (2 окраса: корпус + акцент) */
  paintMode?: 'single' | 'dual';
  /** Двухтонный монохромный транспорт (чёрный + серебристый/белый без цветных вставок) */
  twoToneMono?: boolean;
  /** Сохранить бирюзовую подсветку деки при перекраске акцента (F3) */
  skipCyanLed?: boolean;
  spriteSrc: string;      // Быстрый прозрачный WebP (развёрнут направо)
  originalSrc: string;    // Прозрачный PNG (fallback)
  // Калибровка спрайта в нормализованных координатах (0..1)
  spriteH: number;
  aspect: number;
  rearX: number;
  rearY: number;
  frontX: number;
  frontY: number;
  bottomY: number;
  deckY: number;
  backFootX: number;
  backFootY?: number;
  backFootAngle?: number;
  frontFootX: number;
  gripX: number;
  gripY: number;
  headlightX?: number;
  headlightY?: number;
  underglowStartX?: number;
  underglowEndX?: number;
  underglowY?: number;
  baseTiltDeg: number;
}

export type ScooterPaintZone =
  | 'swingarm'
  | 'deck'
  | 'stem'
  | 'bars'
  | 'secondary'
  | 'primary';

export interface ScooterPaint {
  primary?: string;
  secondary?: string;
  swingarm?: string;
  deck?: string;
  stem?: string;
  bars?: string;
}

export const SCOOTER_PAINT_FIELDS: readonly ScooterPaintZone[] = [
  'swingarm',
  'deck',
  'stem',
  'bars',
  'secondary',
  'primary',
];

export interface ScooterPaintZoneMeta {
  id: ScooterPaintZone;
  label: string;
  shortLabel: string;
  hint: string;
}

export const SCOOTER_PAINT_ZONES: ScooterPaintZoneMeta[] = [
  {
    id: 'swingarm',
    label: 'Маятник',
    shortLabel: 'Маятник',
    hint: 'Передний и задний маятник, вилка, бугель',
  },
  {
    id: 'deck',
    label: 'Дека / Рама',
    shortLabel: 'Дека',
    hint: 'Основная дека, корпус, подножка и рама',
  },
  {
    id: 'stem',
    label: 'Рулевая',
    shortLabel: 'Рулевая',
    hint: 'Рулевая стойка, колонка и гусь',
  },
  {
    id: 'bars',
    label: 'Руль',
    shortLabel: 'Руль',
    hint: 'Руль, вынос и грипсы',
  },
  {
    id: 'secondary',
    label: 'Акценты',
    shortLabel: 'Акценты',
    hint: 'Пружины, суппорты и цветные вставки',
  },
  {
    id: 'primary',
    label: 'Весь корпус',
    shortLabel: 'Весь',
    hint: 'Базовый цвет всего корпуса (где не выбран свой)',
  },
];

export function hasScooterPaint(p?: ScooterPaint | null): boolean {
  return Boolean(
    p && (p.primary || p.secondary || p.swingarm || p.deck || p.stem || p.bars)
  );
}

export function getScooterPaintKey(p?: ScooterPaint | null): string {
  if (!p) return '';
  return `${p.primary ?? ''}:${p.secondary ?? ''}:${p.swingarm ?? ''}:${p.deck ?? ''}:${p.stem ?? ''}:${p.bars ?? ''}`;
}

export function getScooterPaintPreviewHex(p?: ScooterPaint | null): string | undefined {
  if (!p) return undefined;
  return p.swingarm ?? p.deck ?? p.stem ?? p.bars ?? p.secondary ?? p.primary;
}

export type ScooterPaintMap = Partial<Record<ScooterId, ScooterPaint>>;

export interface ScooterAkbEntry {
  owned: AkbId[];
  cur: AkbId;
}

export type ScooterAkbMap = Partial<Record<ScooterId, ScooterAkbEntry>>;

export interface PaintSwatch {
  id: string;
  name: string;
  hex: string;
}

export type LightId =
  | 'stock'
  | 'amber'
  | 'xenon'
  | 'cyan'
  | 'lime'
  | 'purple'
  | 'red'
  | 'pink'
  | 'gold';

export interface ScooterLightSpec {
  id: LightId;
  name: string;
  subtitle: string;
  price: number;
  beamHex: string;
  coreHex: string;
}

export const SCOOTER_LIGHTS: ScooterLightSpec[] = [
  {
    id: 'stock',
    name: 'Белый сток',
    subtitle: 'Заводской галоген',
    price: 0,
    beamHex: '#dff0ff',
    coreHex: '#ffffff',
  },
  {
    id: 'amber',
    name: 'Жёлтый JDM',
    subtitle: 'Тёплый противотуманный свет',
    price: 1500,
    beamHex: '#fbbf24',
    coreHex: '#fef3c7',
  },
  {
    id: 'xenon',
    name: 'Ледяной ксенон',
    subtitle: 'Яркий 6500K ксенон',
    price: 3000,
    beamHex: '#38bdf8',
    coreHex: '#e0f2fe',
  },
  {
    id: 'cyan',
    name: 'Бирюзовый неон',
    subtitle: 'Холодный бирюзовый LED',
    price: 4500,
    beamHex: '#06b6d4',
    coreHex: '#cffafe',
  },
  {
    id: 'lime',
    name: 'Токсик лайм',
    subtitle: 'Кислотно-зелёный луч',
    price: 6000,
    beamHex: '#4ade80',
    coreHex: '#dcfce7',
  },
  {
    id: 'purple',
    name: 'Ультрафиолет',
    subtitle: 'Фиолетовый кастом-LED',
    price: 8000,
    beamHex: '#a855f7',
    coreHex: '#f3e8ff',
  },
  {
    id: 'red',
    name: 'Красный демон',
    subtitle: 'Агрессивная красная оптика',
    price: 10000,
    beamHex: '#ef4444',
    coreHex: '#fee2e2',
  },
  {
    id: 'pink',
    name: 'Розовый неон',
    subtitle: 'Яркий стрит-неон',
    price: 12000,
    beamHex: '#ec4899',
    coreHex: '#fce7f3',
  },
  {
    id: 'gold',
    name: 'Золотой ксенон',
    subtitle: 'Люкс золотая линза',
    price: 15000,
    beamHex: '#f59e0b',
    coreHex: '#fef9c3',
  },
];

export const VALID_LIGHT_IDS: LightId[] = SCOOTER_LIGHTS.map((l) => l.id);

export function getScooterLight(id?: string): ScooterLightSpec {
  return SCOOTER_LIGHTS.find((l) => l.id === id) ?? SCOOTER_LIGHTS[0];
}

export type UnderglowId =
  | 'default'
  | 'off'
  | 'blue'
  | 'cyan'
  | 'purple'
  | 'red'
  | 'orange'
  | 'lime'
  | 'pink'
  | 'white'
  | 'gold';

export interface ScooterUnderglowSpec {
  id: UnderglowId;
  name: string;
  subtitle: string;
  price: number;
  hex: string | null;
}

export const SCOOTER_UNDERGLOWS: ScooterUnderglowSpec[] = [
  {
    id: 'default',
    name: 'Заводская',
    subtitle: 'Штатная подсветка модели',
    price: 0,
    hex: null,
  },
  {
    id: 'blue',
    name: 'Синий неон',
    subtitle: 'Глубокая синяя подсветка',
    price: 1500,
    hex: '#2563eb',
  },
  {
    id: 'cyan',
    name: 'Бирюзовый неон',
    subtitle: 'Фирменный неон F3 / Thunder',
    price: 2000,
    hex: '#2bd4ff',
  },
  {
    id: 'purple',
    name: 'Фиолетовый',
    subtitle: 'Неоновый ультрафиолет',
    price: 2500,
    hex: '#a855f7',
  },
  {
    id: 'red',
    name: 'Красный неон',
    subtitle: 'Агрессивная подсветка деки',
    price: 2500,
    hex: '#ef4444',
  },
  {
    id: 'orange',
    name: 'Оранжевый огонь',
    subtitle: 'Яркий оранжевый неон',
    price: 2500,
    hex: '#ff6a1a',
  },
  {
    id: 'lime',
    name: 'Токсик лайм',
    subtitle: 'Кислотно-зелёный низ',
    price: 3000,
    hex: '#4ade80',
  },
  {
    id: 'pink',
    name: 'Розовый стрит',
    subtitle: 'Стильный розовый неон',
    price: 3000,
    hex: '#ec4899',
  },
  {
    id: 'white',
    name: 'Ледяной белый',
    subtitle: 'Чистый белый неон',
    price: 3500,
    hex: '#e2e8f0',
  },
  {
    id: 'gold',
    name: 'Золотой люкс',
    subtitle: 'Тёплое золотое свечение',
    price: 4000,
    hex: '#f59e0b',
  },
  {
    id: 'off',
    name: 'Выкл',
    subtitle: 'Без подсветки снизу',
    price: 0,
    hex: null,
  },
];

export const VALID_UNDERGLOW_IDS: UnderglowId[] = SCOOTER_UNDERGLOWS.map((u) => u.id);

export function getScooterUnderglow(id?: string): ScooterUnderglowSpec {
  return SCOOTER_UNDERGLOWS.find((u) => u.id === id) ?? SCOOTER_UNDERGLOWS[0];
}

export function getScooterUnderglowHex(s: ScooterSpec, id?: string): string | null {
  if (id === 'off') return null;
  if (!id || id === 'default') return s.underglow ?? null;
  return getScooterUnderglow(id).hex ?? s.underglow ?? null;
}

export type AkbId = 'stock' | 'akb_10' | 'akb_20' | 'akb_50';

export interface ScooterAkbSpec {
  id: AkbId;
  name: string;
  subtitle: string;
  price: number;
  bonusKmh: number;
}

export const SCOOTER_AKBS: ScooterAkbSpec[] = [
  {
    id: 'stock',
    name: 'Сток АКБ',
    subtitle: 'Заводская батарея',
    price: 0,
    bonusKmh: 0,
  },
  {
    id: 'akb_10',
    name: 'АКБ +10 км/ч',
    subtitle: 'Усиленная ячейка · +10 к скорости',
    price: 10000,
    bonusKmh: 10,
  },
  {
    id: 'akb_20',
    name: 'АКБ +20 км/ч',
    subtitle: 'Высокотоковый пак · +20 к скорости',
    price: 20000,
    bonusKmh: 20,
  },
  {
    id: 'akb_50',
    name: 'АКБ +50 км/ч',
    subtitle: 'Про спорт батарея · +50 к скорости',
    price: 50000,
    bonusKmh: 50,
  },
];

export const VALID_AKB_IDS: AkbId[] = SCOOTER_AKBS.map((a) => a.id);

export function getScooterAkb(id?: string): ScooterAkbSpec {
  return SCOOTER_AKBS.find((a) => a.id === id) ?? SCOOTER_AKBS[0];
}

export function getScooterOwnedAkbs(
  map: ScooterAkbMap | undefined,
  scooterId: ScooterId
): AkbId[] {
  const list = map?.[scooterId]?.owned;
  if (!Array.isArray(list)) return ['stock'];
  const valid = list.filter((id): id is AkbId => VALID_AKB_IDS.includes(id));
  if (!valid.includes('stock')) valid.unshift('stock');
  return valid;
}

export function getScooterEquippedAkb(
  map: ScooterAkbMap | undefined,
  scooterId: ScooterId
): AkbId {
  const entry = map?.[scooterId];
  if (!entry) return 'stock';
  const owned = getScooterOwnedAkbs(map, scooterId);
  return entry.cur && VALID_AKB_IDS.includes(entry.cur) && owned.includes(entry.cur)
    ? entry.cur
    : 'stock';
}

export type VescId = 'stock' | 'vesc_street' | 'vesc_pro' | 'vesc_race';

export interface ScooterVescSpec {
  id: VescId;
  name: string;
  subtitle: string;
  price: number;
  speedBonusPct: number;
  powerMult: number;
  color: string;
  brandTag: string;
}

export const SCOOTER_VESCS: ScooterVescSpec[] = [
  {
    id: 'stock',
    name: 'Сток контроллер',
    subtitle: 'Заводской контроллер без прошивки',
    price: 0,
    speedBonusPct: 0,
    powerMult: 1.0,
    color: '#64748b',
    brandTag: 'STOCK',
  },
  {
    id: 'vesc_street',
    name: 'Flipsky 75100 Street',
    subtitle: 'FOC-контроллер · +18% скорость · +6% рывок',
    price: 12000,
    speedBonusPct: 18,
    powerMult: 1.06,
    color: '#38bdf8',
    brandTag: '75100',
  },
  {
    id: 'vesc_pro',
    name: 'Ubox 100V Pro',
    subtitle: 'Спец. Веск · +35% скорость · +12% рывок',
    price: 25000,
    speedBonusPct: 35,
    powerMult: 1.12,
    color: '#10b981',
    brandTag: 'UBOX',
  },
  {
    id: 'vesc_race',
    name: 'Spintend Race FOC',
    subtitle: 'Топовый спорт-Веск · +48% скорость · +22% рывок',
    price: 55000,
    speedBonusPct: 48,
    powerMult: 1.22,
    color: '#f59e0b',
    brandTag: 'RACE',
  },
];

export const VALID_VESC_IDS: VescId[] = SCOOTER_VESCS.map((v) => v.id);

export interface ScooterVescEntry {
  owned: VescId[];
  cur: VescId;
}

export type ScooterVescMap = Partial<Record<ScooterId, ScooterVescEntry>>;

export function getScooterVesc(id?: string): ScooterVescSpec {
  return SCOOTER_VESCS.find((v) => v.id === id) ?? SCOOTER_VESCS[0];
}

export function getScooterOwnedVescs(
  map: ScooterVescMap | undefined,
  scooterId: ScooterId,
  legacyHasVesc = false
): VescId[] {
  const list = map?.[scooterId]?.owned;
  const valid = Array.isArray(list)
    ? list.filter((id): id is VescId => VALID_VESC_IDS.includes(id))
    : ([] as VescId[]);
  if (!valid.includes('stock')) valid.unshift('stock');
  if (legacyHasVesc && !valid.includes('vesc_pro')) {
    valid.push('vesc_pro');
  }
  return valid;
}

export function getScooterEquippedVesc(
  map: ScooterVescMap | undefined,
  scooterId: ScooterId,
  legacyHasVesc = false
): VescId {
  const entry = map?.[scooterId];
  const owned = getScooterOwnedVescs(map, scooterId, legacyHasVesc);
  if (entry?.cur && VALID_VESC_IDS.includes(entry.cur) && owned.includes(entry.cur)) {
    return entry.cur;
  }
  if (legacyHasVesc && owned.includes('vesc_pro')) return 'vesc_pro';
  return 'stock';
}

export function getVescPrice(s: ScooterSpec, vescId: VescId = 'vesc_pro'): number {
  if (vescId === 'stock') return 0;
  const spec = getScooterVesc(vescId);
  if (spec.price > 0) return spec.price;
  return s.price > 0 ? Math.round((s.price * 0.3) / 100) * 100 : 1500;
}

export function getSecondMotorPrice(s: ScooterSpec): number {
  return s.price > 0 ? Math.round((s.price * 0.3) / 100) * 100 : 1500;
}

export function getVescMaxKmh(s: ScooterSpec, vescId: VescId = 'vesc_pro'): number {
  return getEffectiveScooterStats(s, vescId, false, 'stock').maxKmh;
}

export function getSecondMotorPower(s: ScooterSpec): number {
  return Number((s.power * 1.72).toFixed(2));
}

export function getEffectiveScooterStats(
  s: ScooterSpec,
  vescOrBool: boolean | VescId = false,
  hasSecondMotor = false,
  akbId: AkbId = 'stock'
): { maxKmh: number; power: number } {
  const vescId: VescId =
    typeof vescOrBool === 'boolean' ? (vescOrBool ? 'vesc_pro' : 'stock') : vescOrBool;
  const vescSpec = getScooterVesc(vescId);
  const vescMult = 1 + vescSpec.speedBonusPct / 100;
  const motorExtra =
    vescId === 'stock'
      ? 0.18
      : vescId === 'vesc_street'
        ? 0.2
        : vescId === 'vesc_pro'
          ? 0.23
          : 0.24;
  const speedMult = hasSecondMotor ? Number((vescMult + motorExtra).toFixed(2)) : vescMult;
  const akbBonus = getScooterAkb(akbId).bonusKmh;
  const basePower = hasSecondMotor ? getSecondMotorPower(s) : s.power;
  const power = Number((basePower * vescSpec.powerMult).toFixed(2));

  const rawMax = Math.round(s.maxKmh * speedMult) + akbBonus;
  let maxKmh = rawMax;
  if (typeof s.maxTunedKmh === 'number' && s.maxTunedKmh > s.maxKmh) {
    const maxPossibleRaw = Math.round(s.maxKmh * 1.72) + 50;
    const rawDelta = Math.max(0, rawMax - s.maxKmh);
    const maxDelta = Math.max(1, maxPossibleRaw - s.maxKmh);
    const capDelta = s.maxTunedKmh - s.maxKmh;
    maxKmh = Math.min(
      s.maxTunedKmh,
      Math.round(s.maxKmh + (rawDelta / maxDelta) * capDelta)
    );
  }
  maxKmh = Math.min(s.seated ? 162 : 156, maxKmh);

  return {
    maxKmh,
    power,
  };
}

export const SCOOTER_PAINT_SWATCHES: PaintSwatch[] = [
  { id: 'black', name: 'Чёрный', hex: '#181c24' },
  { id: 'graphite', name: 'Графит', hex: '#475569' },
  { id: 'white', name: 'Белый', hex: '#f1f5f9' },
  { id: 'orange', name: 'Оранжевый', hex: '#ff6a1a' },
  { id: 'red', name: 'Красный', hex: '#ef4444' },
  { id: 'yellow', name: 'Жёлтый', hex: '#facc15' },
  { id: 'lime', name: 'Лайм', hex: '#4ade80' },
  { id: 'cyan', name: 'Бирюза', hex: '#06b6d4' },
  { id: 'blue', name: 'Синий', hex: '#3b82f6' },
  { id: 'purple', name: 'Фиолет', hex: '#a855f7' },
  { id: 'pink', name: 'Розовый', hex: '#ec4899' },
  { id: 'gold', name: 'Золотой', hex: '#f59e0b' },
];

export const SCOOTERS: ScooterSpec[] = [
  {
    id: 'c3',
    name: 'С3',
    subtitle: 'Начальный · 350W',
    price: 0,
    power: 1,
    multiplier: 1,
    maxKmh: 30,
    maxTunedKmh: 50,
    accent: '#e0372c',
    twoToneMono: true,
    spriteSrc: '/assets/scooters/c3.webp?v=6',
    originalSrc: '/assets/scooters/c3.png?v=2',
    spriteH: 186,
    aspect: 429 / 447,
    rearX: 0.1098,
    rearY: 0.8767,
    frontX: 0.8972,
    frontY: 0.9090,
    bottomY: 0.972,
    deckY: 0.855,
    backFootX: 0.222,
    backFootY: 0.778,
    backFootAngle: 0.78,
    frontFootX: 0.44,
    gripX: 0.77,
    gripY: 0.045,
    headlightX: 0.795,
    headlightY: 0.048,
    baseTiltDeg: -2.45,
  },
  {
    id: 'xiaomi',
    name: 'Xiaomi Scooter',
    subtitle: 'Городской · 350W',
    price: 8000,
    blackoffPrice: 2000,
    isNew: true,
    power: 1.15,
    multiplier: 1.5,
    maxKmh: 30,
    maxTunedKmh: 52,
    accent: '#f97316',
    twoToneMono: false,
    spriteSrc: '/assets/scooters/xiaomi.webp?v=2',
    originalSrc: '/assets/scooters/xiaomi.png?v=2',
    spriteH: 192,
    aspect: 542 / 540,
    rearX: 0.1040,
    rearY: 0.8975,
    frontX: 0.8858,
    frontY: 0.8980,
    bottomY: 0.9910,
    deckY: 0.8407,
    backFootX: 0.235,
    backFootY: 0.770,
    backFootAngle: 0.78,
    frontFootX: 0.46,
    gripX: 0.7654,
    gripY: 0.0667,
    headlightX: 0.760,
    headlightY: 0.120,
    baseTiltDeg: 0,
  },
  {
    id: 'g2',
    name: 'Kugoo G2',
    subtitle: 'Уличный хит · 800W',
    price: 10000,
    blackoffPrice: 2500,
    power: 1.38,
    multiplier: 2.5,
    maxKmh: 45,
    maxTunedKmh: 95,
    accent: '#ff6a1a',
    spriteSrc: '/assets/scooters/g2.webp?v=12',
    originalSrc: '/assets/scooters/g2.png?v=12',
    spriteH: 198,
    aspect: 514 / 526,
    rearX: 0.1214,
    rearY: 0.8961,
    frontX: 0.8920,
    frontY: 0.8948,
    bottomY: 0.998,
    deckY: 0.785,
    backFootX: 0.242,
    backFootY: 0.713,
    backFootAngle: 0.79,
    frontFootX: 0.435,
    gripX: 0.707,
    gripY: 0.055,
    headlightX: 0.755,
    headlightY: 0.085,
    baseTiltDeg: 0,
  },
  {
    id: 'm2',
    name: 'Kugoo M2',
    subtitle: 'Городской · 350W',
    price: 12000,
    blackoffPrice: 3000,
    power: 1.46,
    multiplier: 3.0,
    maxKmh: 35,
    maxTunedKmh: 55,
    accent: '#eab308',
    spriteSrc: '/assets/scooters/m2.webp?v=7',
    originalSrc: '/assets/scooters/m2.png?v=7',
    spriteH: 204,
    aspect: 471 / 522,
    rearX: 0.1038,
    rearY: 0.9068,
    frontX: 0.8972,
    frontY: 0.9082,
    bottomY: 0.985,
    deckY: 0.8542,
    backFootX: 0.2,
    backFootY: 0.781,
    backFootAngle: 0.79,
    frontFootX: 0.415,
    gripX: 0.74,
    gripY: 0.0742,
    headlightX: 0.91,
    headlightY: 0.742,
    baseTiltDeg: 0,
  },
  {
    id: 'gm',
    name: 'G2 Master',
    subtitle: 'Двухмоторный · 2000W',
    price: 15000,
    blackoffPrice: 3500,
    power: 1.5,
    multiplier: 3.2,
    maxKmh: 60,
    maxTunedKmh: 112,
    accent: '#ff8a1a',
    spriteSrc: '/assets/scooters/gm.webp?v=12',
    originalSrc: '/assets/scooters/gm.png?v=12',
    spriteH: 200,
    aspect: 520 / 540,
    rearX: 0.1051,
    rearY: 0.9032,
    frontX: 0.9092,
    frontY: 0.8906,
    bottomY: 0.998,
    deckY: 0.796,
    backFootX: 0.237,
    backFootY: 0.724,
    backFootAngle: 0.79,
    frontFootX: 0.43,
    gripX: 0.730,
    gripY: 0.045,
    headlightX: 0.912,
    headlightY: 0.678,
    baseTiltDeg: 0,
  },
  {
    id: 'ec02',
    name: 'Kukirin EC02',
    subtitle: 'Сити-круизёр · 500W',
    price: 18000,
    blackoffPrice: 4000,
    isNew: true,
    power: 1.54,
    multiplier: 3.5,
    maxKmh: 45,
    maxTunedKmh: 85,
    accent: '#ff6a1a',
    seated: true,
    seatX: 0.365,
    seatY: 0.475,
    fenderX: 0.015,
    fenderY: 0.66,
    scrapeKind: 'fender',
    scrapePadPx: 5,
    spriteSrc: '/assets/scooters/ec02.webp?v=1',
    originalSrc: '/assets/scooters/ec02.png?v=1',
    spriteH: 212,
    aspect: 599 / 540,
    rearX: 0.1850,
    rearY: 0.8426,
    frontX: 0.8585,
    frontY: 0.8537,
    bottomY: 0.996,
    deckY: 0.755,
    backFootX: 0.51,
    frontFootX: 0.56,
    gripX: 0.678,
    gripY: 0.236,
    headlightX: 0.768,
    headlightY: 0.282,
    underglowStartX: 0.34,
    underglowEndX: 0.65,
    underglowY: 0.92,
    baseTiltDeg: 0,
  },
  {
    id: 'g1',
    name: 'Kugoo G1',
    subtitle: 'Двухмоторный · 2000W',
    price: 24000,
    blackoffPrice: 4500,
    isNew: true,
    power: 1.58,
    multiplier: 3.8,
    maxKmh: 60,
    maxTunedKmh: 108,
    accent: '#ef4444',
    underglow: '#ef4444',
    spriteSrc: '/assets/scooters/g1.webp?v=1',
    originalSrc: '/assets/scooters/g1.png?v=1',
    spriteH: 204,
    aspect: 495 / 540,
    rearX: 0.1034,
    rearY: 0.8863,
    frontX: 0.8897,
    frontY: 0.9074,
    bottomY: 0.9947,
    deckY: 0.772,
    backFootX: 0.215,
    backFootY: 0.720,
    backFootAngle: 0.65,
    frontFootX: 0.44,
    gripX: 0.805,
    gripY: 0.065,
    headlightX: 0.84,
    headlightY: 0.72,
    baseTiltDeg: -1.68,
  },
  {
    id: 'g77',
    name: 'Bootfor G77',
    subtitle: 'Городской · 560W',
    price: 35000,
    blackoffPrice: 6000,
    power: 1.62,
    multiplier: 4.4,
    maxKmh: 30,
    maxTunedKmh: 52,
    accent: '#0ea5e9',
    spriteSrc: '/assets/scooters/g77.webp?v=6',
    originalSrc: '/assets/scooters/g77.png?v=5',
    spriteH: 196,
    aspect: 532 / 540,
    rearX: 0.132,
    rearY: 0.895,
    frontX: 0.892,
    frontY: 0.895,
    bottomY: 0.997,
    deckY: 0.852,
    backFootX: 0.216,
    backFootY: 0.778,
    backFootAngle: 0.78,
    frontFootX: 0.425,
    gripX: 0.737,
    gripY: 0.045,
    headlightX: 0.785,
    headlightY: 0.075,
    baseTiltDeg: 0,
  },
  {
    id: 'wish01',
    name: 'Kugoo Wish 01',
    subtitle: 'Электропитбайк · 1500W',
    price: 45000,
    blackoffPrice: 7500,
    power: 1.72,
    multiplier: 5,
    maxKmh: 55,
    maxTunedKmh: 105,
    accent: '#f97316',
    seated: true,
    seatX: 0.41,
    seatY: 0.36,
    fenderX: 0.059,
    fenderY: 0.378,
    scrapeKind: 'fender',
    scrapePadPx: 5,
    spriteSrc: '/assets/scooters/wish01.webp?v=6',
    originalSrc: '/assets/scooters/wish01.png?v=4',
    spriteH: 186,
    aspect: 729 / 540,
    rearX: 0.155,
    rearY: 0.790,
    frontX: 0.8435,
    frontY: 0.7815,
    bottomY: 0.996,
    deckY: 0.755,
    backFootX: 0.43,
    frontFootX: 0.46,
    gripX: 0.655,
    gripY: 0.042,
    headlightX: 0.772,
    headlightY: 0.248,
    underglowStartX: 0.435,
    underglowEndX: 0.545,
    underglowY: 0.776,
    baseTiltDeg: 0,
  },
  {
    id: 'f3',
    name: 'Kugoo F3',
    subtitle: 'Полный привод · 2400W',
    price: 50000,
    blackoffPrice: 8500,
    power: 1.82,
    multiplier: 5.8,
    maxKmh: 70,
    maxTunedKmh: 120,
    accent: '#ff7a00',
    underglow: '#2bd4ff',
    skipCyanLed: true,
    spriteSrc: '/assets/scooters/f3.webp?v=12',
    originalSrc: '/assets/scooters/f3.png?v=12',
    spriteH: 204,
    aspect: 508 / 540,
    rearX: 0.1121,
    rearY: 0.8955,
    frontX: 0.8983,
    frontY: 0.9020,
    bottomY: 0.996,
    deckY: 0.791,
    backFootX: 0.232,
    backFootY: 0.719,
    backFootAngle: 0.79,
    frontFootX: 0.435,
    gripX: 0.762,
    gripY: 0.045,
    headlightX: 0.782,
    headlightY: 0.088,
    baseTiltDeg: 0,
  },
  {
    id: 'g2max',
    name: 'Kugoo G2 Max',
    subtitle: 'Флагман Max · 1000W',
    price: 60000,
    blackoffPrice: 9500,
    power: 1.9,
    multiplier: 6.5,
    maxKmh: 55,
    maxTunedKmh: 105,
    accent: '#a855f7',
    spriteSrc: '/assets/scooters/g2max.webp?v=15',
    originalSrc: '/assets/scooters/g2max.png?v=15',
    spriteH: 204,
    aspect: 538 / 540,
    rearX: 0.1022,
    rearY: 0.8935,
    frontX: 0.8950,
    frontY: 0.8935,
    bottomY: 0.998,
    deckY: 0.772,
    backFootX: 0.225,
    backFootY: 0.718,
    backFootAngle: 0.62,
    frontFootX: 0.44,
    gripX: 0.692,
    gripY: 0.064,
    headlightX: 0.916,
    headlightY: 0.656,
    baseTiltDeg: 0,
  },
  {
    id: 'teverun',
    name: 'Teverun Blade Mini',
    subtitle: 'Двухмоторный · 1600W',
    price: 70000,
    blackoffPrice: 11000,
    power: 1.95,
    multiplier: 7.2,
    maxKmh: 60,
    maxTunedKmh: 112,
    accent: '#facc15',
    spriteSrc: '/assets/scooters/teverun.webp?v=12',
    originalSrc: '/assets/scooters/teverun.png?v=12',
    spriteH: 206,
    aspect: 508 / 540,
    rearX: 0.1093,
    rearY: 0.9103,
    frontX: 0.9022,
    frontY: 0.9060,
    bottomY: 0.998,
    deckY: 0.822,
    backFootX: 0.246,
    backFootY: 0.75,
    backFootAngle: 0.78,
    frontFootX: 0.445,
    gripX: 0.797,
    gripY: 0.032,
    headlightX: 0.812,
    headlightY: 0.175,
    baseTiltDeg: 0,
  },
  {
    id: 'g2ultra',
    name: 'Kukirin G2 Ultra',
    subtitle: 'Двухмоторный · 1600W',
    price: 70000,
    blackoffPrice: 11500,
    power: 1.98,
    multiplier: 7.6,
    maxKmh: 65,
    maxTunedKmh: 118,
    accent: '#f97316',
    spriteSrc: '/assets/scooters/g2ultra.webp?v=12',
    originalSrc: '/assets/scooters/g2ultra.png?v=12',
    spriteH: 206,
    aspect: 503 / 540,
    rearX: 0.1209,
    rearY: 0.8978,
    frontX: 0.8946,
    frontY: 0.9020,
    bottomY: 0.998,
    deckY: 0.800,
    backFootX: 0.242,
    backFootY: 0.732,
    backFootAngle: 0.79,
    frontFootX: 0.435,
    gripX: 0.722,
    gripY: 0.048,
    headlightX: 0.755,
    headlightY: 0.105,
    baseTiltDeg: 0,
  },
  {
    id: 'nerpa',
    name: 'White Siberia Nerpa',
    subtitle: 'Сибиряк · 3000W',
    price: 75000,
    blackoffPrice: 12500,
    isNew: true,
    power: 1.98,
    multiplier: 7.5,
    maxKmh: 75,
    maxTunedKmh: 124,
    accent: '#e2e8f0',
    underglow: '#38bdf8',
    spriteSrc: '/assets/scooters/nerpa.webp?v=1',
    originalSrc: '/assets/scooters/nerpa.png?v=1',
    spriteH: 208,
    aspect: 512 / 540,
    rearX: 0.1055,
    rearY: 0.8926,
    frontX: 0.9102,
    frontY: 0.8889,
    bottomY: 0.9926,
    deckY: 0.780,
    backFootX: 0.255,
    backFootY: 0.715,
    backFootAngle: 0.65,
    frontFootX: 0.445,
    gripX: 0.775,
    gripY: 0.048,
    headlightX: 0.790,
    headlightY: 0.175,
    baseTiltDeg: -0.5,
  },
  {
    id: 'g4custom',
    name: 'G4 Кастом',
    subtitle: 'Кастом стрит · 2000W',
    price: 80000,
    blackoffPrice: 13500,
    isNew: true,
    power: 1.96,
    multiplier: 7.4,
    maxKmh: 90,
    maxTunedKmh: 132,
    accent: '#ef4444',
    spriteSrc: '/assets/scooters/g4custom.webp?v=15',
    originalSrc: '/assets/scooters/g4custom.png?v=15',
    spriteH: 208,
    aspect: 572 / 540,
    rearX: 0.1014,
    rearY: 0.8917,
    frontX: 0.8680,
    frontY: 0.8935,
    bottomY: 0.998,
    deckY: 0.785,
    backFootX: 0.215,
    backFootY: 0.720,
    backFootAngle: 0.48,
    frontFootX: 0.44,
    gripX: 0.655,
    gripY: 0.033,
    headlightX: 0.715,
    headlightY: 0.068,
    baseTiltDeg: 0,
  },
  {
    id: 'thunder1',
    name: 'Dualtron Thunder 1',
    subtitle: 'Легенда · 5400W',
    price: 82000,
    blackoffPrice: 14500,
    isNew: true,
    power: 2.02,
    multiplier: 7.8,
    maxKmh: 70,
    maxTunedKmh: 122,
    accent: '#3b82f6',
    underglow: '#2bd4ff',
    spriteSrc: '/assets/scooters/thunder1.webp?v=1',
    originalSrc: '/assets/scooters/thunder1.png?v=1',
    spriteH: 210,
    aspect: 502 / 540,
    rearX: 0.1265,
    rearY: 0.8787,
    frontX: 0.8665,
    frontY: 0.8574,
    bottomY: 0.9926,
    deckY: 0.752,
    backFootX: 0.255,
    backFootY: 0.700,
    backFootAngle: 0.62,
    frontFootX: 0.45,
    gripX: 0.720,
    gripY: 0.042,
    headlightX: 0.865,
    headlightY: 0.618,
    baseTiltDeg: 1.45,
  },
  {
    id: 'wish02pro',
    name: 'Kugoo Wish 02 Pro',
    subtitle: 'Электропитбайк · 2500W',
    price: 85000,
    blackoffPrice: 15500,
    power: 1.92,
    multiplier: 6.4,
    maxKmh: 70,
    maxTunedKmh: 120,
    accent: '#f97316',
    seated: true,
    seatX: 0.38,
    seatY: 0.33,
    spriteSrc: '/assets/scooters/wish02pro.webp?v=6',
    originalSrc: '/assets/scooters/wish02pro.png?v=1',
    spriteH: 194,
    aspect: 698 / 490,
    rearX: 0.173,
    rearY: 0.7515,
    frontX: 0.8257,
    frontY: 0.734,
    bottomY: 0.991,
    deckY: 0.76,
    backFootX: 0.44,
    frontFootX: 0.47,
    gripX: 0.642,
    gripY: 0.11,
    headlightX: 0.758,
    headlightY: 0.285,
    underglowStartX: 0.425,
    underglowEndX: 0.532,
    underglowY: 0.768,
    baseTiltDeg: 0,
  },
  {
    id: 'g2pro',
    name: 'Kugoo G2 Pro',
    subtitle: 'Стант кастом 95',
    price: 100000,
    blackoffPrice: 18000,
    power: 2.05,
    multiplier: 8.5,
    maxKmh: 100,
    maxTunedKmh: 142,
    accent: '#d946ef',
    paintMode: 'single',
    fenderX: 0.008,
    fenderY: 0.561,
    scrapeKind: 'bugel',
    scrapePadPx: 5,
    spriteSrc: '/assets/scooters/g2pro.webp?v=6',
    originalSrc: '/assets/scooters/g2pro.png?v=2',
    spriteH: 214,
    aspect: 514 / 540,
    rearX: 0.1674,
    rearY: 0.8907,
    frontX: 0.8908,
    frontY: 0.8923,
    bottomY: 0.994,
    deckY: 0.753,
    backFootX: 0.185,
    backFootY: 0.640,
    backFootAngle: 0.62,
    frontFootX: 0.455,
    gripX: 0.635,
    gripY: 0.025,
    headlightX: 0.822,
    headlightY: 0.148,
    baseTiltDeg: 0,
  },
  {
    id: 'lx11',
    name: 'Kugoo Kirin LX11+',
    subtitle: 'Монстр 11" · 6000W',
    price: 135000,
    blackoffPrice: 21000,
    isNew: true,
    power: 2.16,
    multiplier: 8.9,
    maxKmh: 85,
    maxTunedKmh: 142,
    accent: '#facc15',
    underglow: '#facc15',
    spriteSrc: '/assets/scooters/lx11.webp?v=1',
    originalSrc: '/assets/scooters/lx11.png?v=1',
    spriteH: 214,
    aspect: 480 / 540,
    rearX: 0.1208,
    rearY: 0.8907,
    frontX: 0.8812,
    frontY: 0.8926,
    bottomY: 0.9944,
    deckY: 0.770,
    backFootX: 0.235,
    backFootY: 0.710,
    backFootAngle: 0.56,
    frontFootX: 0.45,
    gripX: 0.785,
    gripY: 0.036,
    headlightX: 0.755,
    headlightY: 0.425,
    baseTiltDeg: 0,
  },
  {
    id: 'surron',
    name: 'Sur-Ron Light Bee X',
    subtitle: 'Электропитбайк · 6000W',
    price: 160000,
    blackoffPrice: 24000,
    power: 2.14,
    multiplier: 8.8,
    maxKmh: 75,
    maxTunedKmh: 135,
    accent: '#cbd5e1',
    seated: true,
    twoToneMono: true,
    seatX: 0.38,
    seatY: 0.31,
    spriteSrc: '/assets/scooters/surron.webp?v=6',
    originalSrc: '/assets/scooters/surron.png?v=1',
    spriteH: 196,
    aspect: 883 / 532,
    rearX: 0.171,
    rearY: 0.7302,
    frontX: 0.8283,
    frontY: 0.7299,
    bottomY: 0.9985,
    deckY: 0.69,
    backFootX: 0.425,
    frontFootX: 0.455,
    gripX: 0.662,
    gripY: 0.075,
    headlightX: 0.708,
    headlightY: 0.228,
    underglowStartX: 0.445,
    underglowEndX: 0.548,
    underglowY: 0.766,
    baseTiltDeg: 0,
  },
  {
    id: 'g4max',
    name: 'Kugoo G4 Max',
    subtitle: 'Полный привод · 4800W',
    price: 220000,
    donatePrice: 25000,
    power: 2.08,
    multiplier: 10,
    maxKmh: 105,
    maxTunedKmh: 146,
    accent: '#ff5500',
    underglow: '#ff6a1a',
    spriteSrc: '/assets/scooters/g4max.webp?v=14',
    originalSrc: '/assets/scooters/g4max.png?v=14',
    spriteH: 214,
    aspect: 514 / 540,
    rearX: 0.1411,
    rearY: 0.8852,
    frontX: 0.8881,
    frontY: 0.8981,
    bottomY: 0.996,
    deckY: 0.787,
    backFootX: 0.275,
    backFootY: 0.728,
    backFootAngle: 0.42,
    frontFootX: 0.48,
    gripX: 0.773,
    gripY: 0.076,
    headlightX: 0.912,
    headlightY: 0.646,
    baseTiltDeg: -0.6,
  },
  {
    id: 'g5',
    name: 'Kugoo G5',
    subtitle: 'Бодрый зверь · 4000W',
    price: 0,
    donatePrice: 50000,
    isNew: true,
    power: 2.28,
    multiplier: 9.5,
    maxKmh: 100,
    maxTunedKmh: 148,
    accent: '#ef4444',
    underglow: '#ef4444',
    spriteSrc: '/assets/scooters/g5.webp?v=2',
    originalSrc: '/assets/scooters/g5.png?v=2',
    spriteH: 212,
    aspect: 551 / 540,
    rearX: 0.1261,
    rearY: 0.8944,
    frontX: 0.8838,
    frontY: 0.8944,
    bottomY: 0.9889,
    deckY: 0.7852,
    backFootX: 0.27,
    backFootY: 0.715,
    backFootAngle: 0.55,
    frontFootX: 0.46,
    gripX: 0.7180,
    gripY: 0.0556,
    headlightX: 0.855,
    headlightY: 0.618,
    baseTiltDeg: 0,
  },
  {
    id: 'thunder3',
    name: 'Dualtron Thunder 3',
    subtitle: 'Гиперсамокат · 10800W',
    price: 500000,
    blackoffPrice: 65000,
    power: 2.32,
    multiplier: 6,
    maxKmh: 135,
    maxTunedKmh: 155,
    accent: '#06b6d4',
    underglow: '#06b6d4',
    spriteSrc: '/assets/scooters/thunder3.webp?v=14',
    originalSrc: '/assets/scooters/thunder3.png?v=14',
    spriteH: 214,
    aspect: 486 / 540,
    rearX: 0.1344,
    rearY: 0.9018,
    frontX: 0.8861,
    frontY: 0.9053,
    bottomY: 0.998,
    deckY: 0.761,
    backFootX: 0.236,
    backFootY: 0.698,
    backFootAngle: 0.72,
    frontFootX: 0.42,
    gripX: 0.735,
    gripY: 0.047,
    headlightX: 0.948,
    headlightY: 0.678,
    baseTiltDeg: 0,
  },
  {
    id: 'starkvarg',
    name: 'Stark VARG',
    subtitle: 'Электрокросс · 80 л.с.',
    price: 650000,
    blackoffPrice: 85000,
    caseOnly: true,
    power: 2.48,
    multiplier: 11.5,
    maxKmh: 95,
    maxTunedKmh: 162,
    accent: '#94a3b8',
    seated: true,
    twoToneMono: true,
    seatX: 0.39,
    seatY: 0.27,
    fenderX: 0.022,
    fenderY: 0.21,
    scrapeKind: 'fender',
    scrapePadPx: 6,
    spriteSrc: '/assets/scooters/starkvarg.webp?v=6',
    originalSrc: '/assets/scooters/starkvarg.png?v=1',
    spriteH: 198,
    aspect: 460 / 273,
    rearX: 0.1595,
    rearY: 0.7385,
    frontX: 0.8366,
    frontY: 0.7311,
    bottomY: 0.997,
    deckY: 0.64,
    backFootX: 0.415,
    frontFootX: 0.445,
    gripX: 0.602,
    gripY: 0.045,
    headlightX: 0.682,
    headlightY: 0.215,
    underglowStartX: 0.428,
    underglowEndX: 0.578,
    underglowY: 0.716,
    baseTiltDeg: 0,
  },
];

export function getScooterBlackoffPrice(s: ScooterSpec): number {
  if (typeof s.donatePrice === 'number' && s.donatePrice > 0) return s.donatePrice;
  if (typeof s.blackoffPrice === 'number' && s.blackoffPrice > 0) return s.blackoffPrice;
  return 0;
}

export function getScooter(id: ScooterId): ScooterSpec {
  return SCOOTERS.find((s) => s.id === id) ?? SCOOTERS[0];
}
