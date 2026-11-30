import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  Check,
  Cpu,
  Lightbulb,
  Moon,
  Paintbrush,
  RotateCcw,
  Settings2,
  Sun,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  getEffectiveScooterStats,
  getScooter,
  getScooterAkb,
  getScooterEquippedAkb,
  getScooterEquippedVesc,
  getScooterLight,
  getScooterOwnedAkbs,
  getScooterOwnedVescs,
  getScooterPaintKey,
  getScooterPaintPreviewHex,
  getScooterUnderglow,
  getScooterUnderglowHex,
  getScooterVesc,
  getSecondMotorPower,
  getSecondMotorPrice,
  hasScooterPaint,
  SCOOTER_AKBS,
  SCOOTER_LIGHTS,
  SCOOTER_PAINT_SWATCHES,
  SCOOTER_PAINT_ZONES,
  SCOOTER_UNDERGLOWS,
  SCOOTER_VESCS,
  SCOOTERS,
  type AkbId,
  type LightId,
  type ScooterAkbMap,
  type ScooterId,
  type ScooterPaint,
  type ScooterPaintMap,
  type ScooterPaintZone,
  type ScooterSpec,
  type ScooterVescMap,
  type UnderglowId,
  type VescId,
} from '../data/scooters';
import { loadScooterImageCached } from './GameCanvas';
import { renderPaintedScooterCanvas } from '../utils/wheelRig';
import { DeckWorkbenchModal, MASTER_INSTALL_FEE } from './DeckWorkbenchModal';
import { MotorWorkbenchModal } from './MotorWorkbenchModal';

type CustomTab = 'paint' | 'light' | 'vesc' | 'motor' | 'akb';

interface ScooterThumbProps {
  scooter: ScooterSpec;
  paint?: ScooterPaint;
  className?: string;
  fetchPriority?: 'high' | 'low' | 'auto';
}

export function ScooterThumb({
  scooter,
  paint,
  className = 'w-full h-full object-contain drop-shadow-sm',
  fetchPriority = 'auto',
}: ScooterThumbProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const hasPaint = hasScooterPaint(paint);
  const paintKey = getScooterPaintKey(paint);

  useEffect(() => {
    if (!hasPaint) {
      setCanvasReady(false);
      return;
    }
    let cancelled = false;
    loadScooterImageCached(scooter, true).then((img) => {
      if (cancelled || !img || !canvasRef.current) return;
      const out = renderPaintedScooterCanvas(img, scooter.id, paint, canvasRef.current);
      if (out) setCanvasReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [scooter, hasPaint, paintKey]);

  if (hasPaint) {
    return (
      <>
        <canvas
          ref={canvasRef}
          className={`${className} ${canvasReady ? 'block' : 'hidden'}`}
        />
        {!canvasReady && (
          <img
            src={scooter.spriteSrc}
            alt={scooter.name}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className={className}
          />
        )}
      </>
    );
  }

  return (
    <img
      src={scooter.spriteSrc}
      alt={scooter.name}
      loading="eager"
      decoding="async"
      fetchPriority={fetchPriority}
      referrerPolicy="no-referrer"
      onError={(e) => {
        if (!e.currentTarget.dataset.fallback && scooter.originalSrc !== scooter.spriteSrc) {
          e.currentTarget.dataset.fallback = '1';
          e.currentTarget.src = scooter.originalSrc;
        }
      }}
      className={className}
    />
  );
}

interface PaintModalProps {
  coins: number;
  currentScooterId: ScooterId;
  ownedScooters: ScooterId[];
  paints: ScooterPaintMap;
  ownedLights: LightId[];
  currentLight: LightId;
  ownedUnderglows: UnderglowId[];
  currentUnderglow: UnderglowId;
  scooterAkbs: ScooterAkbMap;
  scooterVescs: ScooterVescMap;
  ownedVesc: ScooterId[];
  ownedMotors: ScooterId[];
  onSetPaint: (scooterId: ScooterId, paint: ScooterPaint | null) => void;
  onSelectLight: (id: LightId) => void;
  onBuyLight: (id: LightId) => void;
  onSelectUnderglow: (id: UnderglowId) => void;
  onBuyUnderglow: (id: UnderglowId) => void;
  onBuyVescToInventory: (scooterId: ScooterId, id: VescId) => boolean;
  onBuyAkbToInventory: (scooterId: ScooterId, id: AkbId) => boolean;
  onCompleteDeckInstall: (
    scooterId: ScooterId,
    vescId: VescId,
    akbId: AkbId,
    fee: number
  ) => boolean;
  onDeductCoins: (amount: number) => boolean;
  onCompleteMotorInstall: (scooterId: ScooterId, totalFee: number) => boolean;
  onSelectScooter: (scooterId: ScooterId) => void;
  onClose: () => void;
}

export function PaintModal({
  coins,
  currentScooterId,
  ownedScooters,
  paints,
  ownedLights,
  currentLight,
  ownedUnderglows,
  currentUnderglow,
  scooterAkbs,
  scooterVescs,
  ownedVesc,
  ownedMotors,
  onSetPaint,
  onSelectLight,
  onBuyLight,
  onSelectUnderglow,
  onBuyUnderglow,
  onBuyVescToInventory,
  onBuyAkbToInventory,
  onCompleteDeckInstall,
  onDeductCoins,
  onCompleteMotorInstall,
  onSelectScooter,
  onClose,
}: PaintModalProps) {
  const [selectedId, setSelectedId] = useState<ScooterId>(currentScooterId);
  const [tab, setTab] = useState<CustomTab>('light');
  const [paintZone, setPaintZone] = useState<ScooterPaintZone>('swingarm');
  const [lightSubTab, setLightSubTab] = useState<'headlight' | 'underglow'>('headlight');
  const [previewNight, setPreviewNight] = useState(false);
  const [workbench, setWorkbench] = useState<{
    focus: 'vesc' | 'akb';
    targetVesc?: VescId;
    targetAkb?: AkbId;
  } | null>(null);
  const [motorWorkbenchOpen, setMotorWorkbenchOpen] = useState(false);
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [previewReady, setPreviewReady] = useState(false);

  const scooter = getScooter(selectedId);
  const paint: ScooterPaint = paints[selectedId] ?? {};
  const paintKey = getScooterPaintKey(paint);
  const anyCustomPaint = hasScooterPaint(paint);
  const paintedZones = SCOOTER_PAINT_ZONES.filter((z) => Boolean(paint[z.id]));
  const activeZoneMeta =
    SCOOTER_PAINT_ZONES.find((z) => z.id === paintZone) ?? SCOOTER_PAINT_ZONES[0];
  const activeZoneColor = paint[paintZone];
  const ownedList = SCOOTERS.filter((s) => ownedScooters.includes(s.id));
  const activeLight = getScooterLight(currentLight);
  const activeUnderglowSpec = getScooterUnderglow(currentUnderglow);
  const activeUnderglowHex = getScooterUnderglowHex(scooter, currentUnderglow);

  const ownedAkbs = getScooterOwnedAkbs(scooterAkbs, selectedId);
  const currentAkb = getScooterEquippedAkb(scooterAkbs, selectedId);
  const activeAkb = getScooterAkb(currentAkb);

  const legacyHasVesc = ownedVesc.includes(selectedId);
  const ownedVescs = getScooterOwnedVescs(scooterVescs, selectedId, legacyHasVesc);
  const currentVescId = getScooterEquippedVesc(scooterVescs, selectedId, legacyHasVesc);
  const activeVesc = getScooterVesc(currentVescId);
  const hasVesc = currentVescId !== 'stock';

  const hasSecondMotor = ownedMotors.includes(selectedId);
  const motorPrice = getSecondMotorPrice(scooter);
  const motorPower = getSecondMotorPower(scooter);

  const effStats = getEffectiveScooterStats(scooter, currentVescId, hasSecondMotor, currentAkb);
  const fullComboStats = getEffectiveScooterStats(scooter, 'vesc_race', true, currentAkb);
  const showNightGlow = previewNight || tab === 'light';

  const f3UnderglowOverride = scooter.skipCyanLed
    ? currentUnderglow === 'default'
      ? undefined
      : currentUnderglow === 'off'
        ? null
        : activeUnderglowHex
    : undefined;

  useEffect(() => {
    let cancelled = false;
    setPreviewReady(false);
    loadScooterImageCached(scooter, true).then((img) => {
      if (cancelled || !img || !previewCanvasRef.current) return;
      const rendered = renderPaintedScooterCanvas(
        img,
        scooter.id,
        paint,
        previewCanvasRef.current,
        f3UnderglowOverride
      );
      if (rendered) setPreviewReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [scooter, paintKey, f3UnderglowOverride]);

  const updateColor = (slot: ScooterPaintZone, hex?: string) => {
    const next: ScooterPaint = { ...paint };
    if (hex) {
      next[slot] = hex;
    } else {
      delete next[slot];
    }
    if (!hasScooterPaint(next)) {
      onSetPaint(selectedId, null);
    } else {
      onSetPaint(selectedId, next);
    }
  };

  const handleReset = () => {
    onSetPaint(selectedId, null);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-40 flex items-start justify-center p-3.5 sm:p-4 bg-[#0a0d12]/82 backdrop-blur-[3px] overflow-y-auto mobile-scroll"
        style={{
          paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
          paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
        }}
      >
      <div className="w-full max-w-xl rounded-2xl bg-[#161c24]/98 border border-white/10 p-4 sm:p-6 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-[#ff8b4a] shrink-0" />
              Кастомизация
            </h2>
            <p className="text-xs text-white/65 font-mono-num mt-0.5">
              Баланс: 🪙 {Math.floor(coins).toLocaleString('ru-RU')}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-semibold text-xs sm:text-sm flex items-center gap-1.5 border border-white/10 transition shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Назад
          </button>
        </div>

        {/* Owned scooter selector */}
        {ownedList.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-2 mb-3 mobile-scroll">
            {ownedList.map((s) => {
              const active = s.id === selectedId;
              const hasCustom = hasScooterPaint(paints[s.id]);
              const previewHex = getScooterPaintPreviewHex(paints[s.id]);
              const sHasUpgrades =
                getScooterEquippedVesc(scooterVescs, s.id, ownedVesc.includes(s.id)) !== 'stock' ||
                ownedMotors.includes(s.id) ||
                getScooterEquippedAkb(scooterAkbs, s.id) !== 'stock';
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setSelectedId(s.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap border transition flex items-center gap-1.5 shrink-0 ${
                    active
                      ? 'bg-[#ff6a1a] text-white border-[#ff6a1a]'
                      : 'bg-[#1e2631] hover:bg-[#27313f] text-white/80 border-white/10'
                  }`}
                >
                  <span>{s.name}</span>
                  {sHasUpgrades && <Zap className="w-3 h-3 text-[#ffd34d] shrink-0" />}
                  {hasCustom && (
                    <span
                      className="w-2 h-2 rounded-full border border-white/70"
                      style={{
                        backgroundColor: previewHex ?? '#ff6a1a',
                      }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Live Studio Preview */}
        <div
          className={`rounded-xl p-4 mb-3.5 flex flex-col items-center justify-center relative overflow-hidden border transition-colors ${
            showNightGlow
              ? 'bg-[#0e1522] border-sky-400/25'
              : 'bg-[#e8edf3] border-white/15'
          }`}
        >

          <button
            type="button"
            onClick={() => setPreviewNight((v) => !v)}
            title={showNightGlow ? 'Светлый фон' : 'Ночной фон (проверить фару)'}
            className={`absolute top-2.5 right-2.5 z-10 h-8 px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 border transition ${
              showNightGlow
                ? 'bg-white/10 hover:bg-white/18 text-white border-white/15'
                : 'bg-[#161c24]/80 hover:bg-[#161c24] text-white border-black/15'
            }`}
          >
            {showNightGlow ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-300" />
                День
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-sky-300" />
                Ночь
              </>
            )}
          </button>

          <div className="relative w-full h-44 sm:h-48 flex items-center justify-center">
            {showNightGlow && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-[8%] top-[24%] w-48 h-28 rounded-full blur-2xl opacity-75"
                style={{
                  background: `radial-gradient(ellipse at 18% 48%, ${activeLight.coreHex} 0%, ${activeLight.beamHex} 42%, transparent 78%)`,
                }}
              />
            )}
            {activeUnderglowHex && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1.5 w-48 h-7 blur-xl transition-opacity"
                style={{
                  opacity: showNightGlow ? 0.85 : 0.42,
                  background: `radial-gradient(ellipse at center, ${activeUnderglowHex} 0%, transparent 74%)`,
                }}
              />
            )}
            <canvas
              ref={previewCanvasRef}
              className={`relative z-[1] max-w-full max-h-full object-contain drop-shadow-md ${
                previewReady ? 'block' : 'hidden'
              }`}
            />
            {!previewReady && (
              <img
                src={scooter.spriteSrc}
                alt={scooter.name}
                className="relative z-[1] max-w-full max-h-full object-contain drop-shadow-md"
              />
            )}
          </div>

          <div className="mt-2 px-3 py-1 rounded-lg bg-[#161c24]/90 text-white text-xs font-bold flex items-center gap-2 flex-wrap justify-center">
            <span>{scooter.name}</span>
            <span className="font-mono-num text-white/75">до {effStats.maxKmh} км/ч</span>
            <span className="font-mono-num text-white/60">Газ ×{effStats.power}</span>
            {hasVesc && (
              <span className="text-emerald-300 inline-flex items-center gap-0.5">
                <Cpu className="w-3 h-3" />
                {activeVesc.brandTag}
              </span>
            )}
            {hasSecondMotor && (
              <span className="text-[#ffd34d] inline-flex items-center gap-0.5">
                <Zap className="w-3 h-3" />
                2-й мотор
              </span>
            )}
            {activeAkb.bonusKmh > 0 && (
              <span className="text-sky-300 inline-flex items-center gap-0.5">
                <BatteryCharging className="w-3 h-3" />
                +{activeAkb.bonusKmh} км/ч
              </span>
            )}
            {selectedId === currentScooterId && (
              <span className="text-emerald-300 font-semibold">· Выбран</span>
            )}
          </div>
        </div>

        {/* 4 Square Upgrade & Light Tiles: Свет / Веск / Мотор / АКБ + Покраска switcher */}
        <div className="mb-3.5 space-y-2">
          <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5">
            {/* Square 1: Свет */}
            <button
              type="button"
              onClick={() => setTab('light')}
              className={`aspect-square min-h-[78px] sm:min-h-[92px] rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-center gap-1 text-center transition ${
                tab === 'light'
                  ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-lg'
                  : 'bg-[#1e2631] border-white/10 text-white/80 hover:border-white/25 hover:text-white'
              }`}
            >
              <span
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl border border-white/20 flex items-center justify-center shrink-0"
                style={{
                  background: `radial-gradient(circle, ${activeLight.coreHex}28 0%, #111722 85%)`,
                  boxShadow: tab === 'light' ? `0 0 14px ${activeLight.beamHex}55` : undefined,
                }}
              >
                <Lightbulb className="w-4 h-4 sm:w-4.5 sm:h-4.5" style={{ color: activeLight.beamHex }} />
              </span>
              <span className="font-display text-[11px] sm:text-sm font-extrabold leading-none">
                Свет
              </span>
              <span className="text-[9px] sm:text-[10px] font-semibold text-white/60 leading-tight line-clamp-1 max-w-full">
                {activeUnderglowHex ? activeUnderglowSpec.name : activeLight.name}
              </span>
            </button>

            {/* Square 2: Веск */}
            <button
              type="button"
              onClick={() => setTab('vesc')}
              className={`aspect-square min-h-[78px] sm:min-h-[92px] rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-center gap-1 text-center transition ${
                tab === 'vesc'
                  ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-lg'
                  : 'bg-[#1e2631] border-white/10 text-white/80 hover:border-white/25 hover:text-white'
              }`}
            >
              <span
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                  hasVesc
                    ? 'bg-emerald-500/18 border-emerald-400/45 text-emerald-300'
                    : 'bg-[#111722] border-white/15 text-emerald-300'
                }`}
              >
                <Cpu className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </span>
              <span className="font-display text-[11px] sm:text-sm font-extrabold leading-none">
                Веск
              </span>
              <span
                className={`text-[9px] sm:text-[10px] font-bold font-mono-num leading-tight ${
                  hasVesc ? 'text-emerald-300' : 'text-white/65'
                }`}
              >
                {hasVesc ? activeVesc.brandTag : 'Сток'}
              </span>
            </button>

            {/* Square 3: Мотор */}
            <button
              type="button"
              onClick={() => setTab('motor')}
              className={`aspect-square min-h-[78px] sm:min-h-[92px] rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-center gap-1 text-center transition ${
                tab === 'motor'
                  ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-lg'
                  : 'bg-[#1e2631] border-white/10 text-white/80 hover:border-white/25 hover:text-white'
              }`}
            >
              <span
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                  hasSecondMotor
                    ? 'bg-amber-400/18 border-amber-300/45 text-[#ffd34d]'
                    : 'bg-[#111722] border-white/15 text-[#ffd34d]'
                }`}
              >
                <Zap className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </span>
              <span className="font-display text-[11px] sm:text-sm font-extrabold leading-none">
                Мотор
              </span>
              <span
                className={`text-[9px] sm:text-[10px] font-bold font-mono-num leading-tight ${
                  hasSecondMotor ? 'text-[#ffd34d]' : 'text-white/65'
                }`}
              >
                {hasSecondMotor ? 'Стоит' : `${motorPrice.toLocaleString('ru-RU')} 🪙`}
              </span>
            </button>

            {/* Square 4: АКБ */}
            <button
              type="button"
              onClick={() => setTab('akb')}
              className={`aspect-square min-h-[78px] sm:min-h-[92px] rounded-2xl p-1.5 sm:p-2 border flex flex-col items-center justify-center gap-1 text-center transition ${
                tab === 'akb'
                  ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-lg'
                  : 'bg-[#1e2631] border-white/10 text-white/80 hover:border-white/25 hover:text-white'
              }`}
            >
              <span
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                  activeAkb.bonusKmh > 0
                    ? 'bg-sky-500/20 border-sky-400/50 text-sky-300'
                    : 'bg-[#111722] border-white/15 text-sky-300'
                }`}
              >
                <BatteryCharging className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
              </span>
              <span className="font-display text-[11px] sm:text-sm font-extrabold leading-none">
                АКБ
              </span>
              <span
                className={`text-[9px] sm:text-[10px] font-bold font-mono-num leading-tight ${
                  activeAkb.bonusKmh > 0 ? 'text-sky-300' : 'text-white/65'
                }`}
              >
                {activeAkb.bonusKmh > 0 ? `+${activeAkb.bonusKmh} км/ч` : 'Сток'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setTab('paint')}
            className={`w-full h-11 rounded-xl px-3.5 border flex items-center justify-between text-xs sm:text-sm font-extrabold transition ${
              tab === 'paint'
                ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                : 'bg-[#1e2631] border-white/10 text-white/80 hover:border-white/25 hover:text-white'
            }`}
          >
            <span className="flex items-center gap-2">
              <Paintbrush className="w-4 h-4 shrink-0" />
              Покраска по деталям
            </span>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold opacity-90">
              {paintedZones.length > 0 ? (
                <>
                  <span className="flex items-center -space-x-1">
                    {paintedZones.slice(0, 4).map((z) => (
                      <span
                        key={z.id}
                        className="w-3 h-3 rounded-full border border-white/80"
                        style={{ backgroundColor: paint[z.id] }}
                      />
                    ))}
                  </span>
                  <span>
                    {paintedZones.length === 1
                      ? paintedZones[0].shortLabel
                      : `${paintedZones.length} дет.`}
                  </span>
                </>
              ) : (
                'Сток'
              )}
            </span>
          </button>
        </div>

        {/* Tab 1: Per-Part Paint */}
        {tab === 'paint' && (
          <div className="space-y-2.5 mb-3">
            {/* Part Selector Grid */}
            <div className="rounded-xl bg-[#1e2631] border border-white/8 p-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-bold uppercase tracking-wider text-white/55">
                  Выбери часть для покраски
                </span>
                <span className="text-[11px] text-white/45">Колёса и одежда не красятся</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {SCOOTER_PAINT_ZONES.map((z) => {
                  const selected = paintZone === z.id;
                  const hex = paint[z.id];
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setPaintZone(z.id)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition flex items-center justify-between gap-2 ${
                        selected
                          ? 'bg-[#ff6a1a]/18 border-[#ff6a1a] text-white shadow-sm'
                          : 'bg-[#141921] border-white/8 text-white/75 hover:border-white/20 hover:text-white'
                      }`}
                    >
                      <span className="text-xs font-extrabold truncate">{z.label}</span>
                      {hex ? (
                        <span
                          className="w-4 h-4 rounded-md border border-white/60 shrink-0"
                          style={{ backgroundColor: hex }}
                        />
                      ) : (
                        <span className="text-[10px] font-semibold text-white/40 shrink-0">
                          {z.id !== 'primary' && z.id !== 'secondary' && paint.primary
                            ? 'База'
                            : 'Сток'}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {paintedZones.length > 0 && (
                <div className="mt-2.5 pt-2 border-t border-white/8 flex flex-wrap items-center gap-1.5">
                  <span className="text-[10px] font-bold text-white/45 mr-0.5">Покрашено:</span>
                  {paintedZones.map((z) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => updateColor(z.id, undefined)}
                      title={`Сбросить: ${z.label}`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/8 hover:bg-white/15 border border-white/12 text-[10px] font-bold text-white/85 transition"
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/50"
                        style={{ backgroundColor: paint[z.id] }}
                      />
                      <span>{z.shortLabel}</span>
                      <X className="w-2.5 h-2.5 text-white/55" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Active Zone Color Picker */}
            <div className="rounded-xl bg-[#1e2631] border border-white/8 p-3.5">
              <div className="flex items-start justify-between gap-2 mb-2.5">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-extrabold text-white">
                    {activeZoneMeta.label}
                  </div>
                  <div className="text-[11px] text-white/55 leading-snug">
                    {activeZoneMeta.hint}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => updateColor(paintZone, undefined)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold border transition ${
                      !activeZoneColor
                        ? 'bg-white/18 text-white border-white/40'
                        : 'bg-white/5 hover:bg-white/12 text-white/70 border-white/10'
                    }`}
                  >
                    Сток
                  </button>
                  <label className="cursor-pointer px-2 py-1 rounded-md bg-white/8 hover:bg-white/14 border border-white/15 text-[11px] font-bold text-white/85 flex items-center gap-1.5">
                    <span
                      className="w-3.5 h-3.5 rounded-sm border border-white/40"
                      style={{
                        backgroundColor:
                          activeZoneColor ??
                          (paintZone === 'secondary' ? scooter.accent : paint.primary ?? '#181c24'),
                      }}
                    />
                    Свой
                    <input
                      type="color"
                      value={
                        activeZoneColor ??
                        (paintZone === 'secondary' ? scooter.accent : paint.primary ?? '#ff6a1a')
                      }
                      onChange={(e) => updateColor(paintZone, e.target.value)}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
              <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
                {SCOOTER_PAINT_SWATCHES.map((sw) => {
                  const active = activeZoneColor?.toLowerCase() === sw.hex.toLowerCase();
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.name}
                      onClick={() => updateColor(paintZone, sw.hex)}
                      className={`h-8 rounded-lg border transition flex items-center justify-center ${
                        active
                          ? 'border-white scale-105 ring-2 ring-[#ff6a1a]'
                          : 'border-white/20 hover:scale-105'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    >
                      {active && (
                        <Check
                          className={`w-3.5 h-3.5 ${
                            sw.id === 'white' || sw.id === 'yellow' || sw.id === 'lime'
                              ? 'text-slate-900'
                              : 'text-white'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Headlight & Underglow LED Shop */}
        {tab === 'light' && (
          <div className="rounded-xl bg-[#1e2631] border border-white/8 p-3.5 mb-3">
            <div className="grid grid-cols-2 gap-1.5 mb-3">
              <button
                type="button"
                onClick={() => setLightSubTab('headlight')}
                className={`h-9 rounded-lg text-xs font-extrabold border transition ${
                  lightSubTab === 'headlight'
                    ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                    : 'bg-[#141921] border-white/10 text-white/75 hover:text-white'
                }`}
              >
                Фара ({activeLight.name})
              </button>
              <button
                type="button"
                onClick={() => setLightSubTab('underglow')}
                className={`h-9 rounded-lg text-xs font-extrabold border transition ${
                  lightSubTab === 'underglow'
                    ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                    : 'bg-[#141921] border-white/10 text-white/75 hover:text-white'
                }`}
              >
                Подсветка снизу
              </button>
            </div>

            {lightSubTab === 'headlight' ? (
              <>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    Цвет фары (виден ночью и на линзе)
                  </span>
                  <span className="text-[11px] font-bold text-sky-300">{activeLight.name}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto mobile-scroll pr-0.5">
                  {SCOOTER_LIGHTS.map((l) => {
                    const owned = l.price === 0 || ownedLights.includes(l.id);
                    const selected = currentLight === l.id;
                    const canAfford = coins >= l.price;
                    return (
                      <div
                        key={l.id}
                        className={`rounded-xl p-2.5 border flex items-center justify-between gap-2.5 transition ${
                          selected
                            ? 'bg-[#253140] border-[#ff6a1a]'
                            : 'bg-[#141921] border-white/8'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg border border-white/25 shrink-0"
                            style={{
                              background: `radial-gradient(circle, ${l.coreHex} 10%, ${l.beamHex} 80%)`,
                              boxShadow: `0 0 12px ${l.beamHex}`,
                            }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{l.name}</div>
                            <div className="text-[10px] text-white/55 truncate">{l.subtitle}</div>
                          </div>
                        </div>
                        {selected ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a]/18 text-[#ff8b4a] font-bold text-[11px] shrink-0">
                            Выбран
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onSelectLight(l.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white font-bold text-[11px] shrink-0 transition"
                          >
                            Выбрать
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyLight(l.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-bold text-[11px] font-mono-num shrink-0 transition"
                          >
                            {l.price.toLocaleString('ru-RU')} 🪙
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="text-xs sm:text-sm font-extrabold text-white">
                    Подсветка снизу и на деке F3
                  </span>
                  <span className="text-[11px] font-bold text-sky-300">
                    {activeUnderglowSpec.name}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto mobile-scroll pr-0.5">
                  {SCOOTER_UNDERGLOWS.map((ug) => {
                    const owned = ug.price === 0 || ownedUnderglows.includes(ug.id);
                    const selected = currentUnderglow === ug.id;
                    const canAfford = coins >= ug.price;
                    const swatchHex =
                      ug.id === 'default'
                        ? (scooter.underglow ?? '#38bdf8')
                        : ug.hex ?? '#1f2937';
                    return (
                      <div
                        key={ug.id}
                        className={`rounded-xl p-2.5 border flex items-center justify-between gap-2.5 transition ${
                          selected
                            ? 'bg-[#253140] border-[#ff6a1a]'
                            : 'bg-[#141921] border-white/8'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg border border-white/25 shrink-0 flex items-center justify-center text-[10px] font-bold text-white/70"
                            style={{
                              background:
                                ug.id === 'off'
                                  ? '#11161f'
                                  : `radial-gradient(circle, #ffffff 6%, ${swatchHex} 78%)`,
                              boxShadow: ug.id === 'off' ? undefined : `0 0 12px ${swatchHex}`,
                            }}
                          >
                            {ug.id === 'off' ? 'OFF' : ''}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-white truncate">{ug.name}</div>
                            <div className="text-[10px] text-white/55 truncate">{ug.subtitle}</div>
                          </div>
                        </div>
                        {selected ? (
                          <span className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a]/18 text-[#ff8b4a] font-bold text-[11px] shrink-0">
                            Выбрана
                          </span>
                        ) : owned ? (
                          <button
                            type="button"
                            onClick={() => onSelectUnderglow(ug.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white font-bold text-[11px] shrink-0 transition"
                          >
                            Выбрать
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyUnderglow(ug.id)}
                            className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-bold text-[11px] font-mono-num shrink-0 transition"
                          >
                            {ug.price.toLocaleString('ru-RU')} 🪙
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}

        {/* Tab 3: Tiered VESC Controllers + Interactive Deck Opening */}
        {tab === 'vesc' && (
          <div className="rounded-xl bg-[#1e2631] border border-white/8 p-3.5 sm:p-4 mb-3 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-emerald-300" />
                  Спец. Веск для {scooter.name}
                </div>
                <div className="text-xs text-white/60 mt-0.5 leading-snug">
                  Покупается отдельно на каждый самокат, как АКБ. Чтобы поставить внутрь — откройте деку (открутите болты и снимите XT60!) или отдайте мастеру за {MASTER_INSTALL_FEE.toLocaleString('ru-RU')} 🪙.
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-emerald-500/18 border border-emerald-400/35 text-emerald-300 text-[11px] font-bold font-mono-num shrink-0">
                {hasVesc ? activeVesc.brandTag : 'Сток'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setWorkbench({ focus: 'vesc' })}
              className="w-full h-10 rounded-xl bg-[#ff6a1a]/18 hover:bg-[#ff6a1a]/28 border border-[#ff6a1a]/60 text-[#ffb085] font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
            >
              <Wrench className="w-4 h-4 text-[#ff8b4a]" />
              Открыть деку (крутить болты / мастер)
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SCOOTER_VESCS.map((v) => {
                const owned = v.price === 0 || ownedVescs.includes(v.id);
                const selected = currentVescId === v.id;
                const canAfford = coins >= v.price;
                const previewMax = getEffectiveScooterStats(
                  scooter,
                  v.id,
                  hasSecondMotor,
                  currentAkb
                ).maxKmh;
                return (
                  <div
                    key={v.id}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-2.5 transition ${
                      selected
                        ? 'bg-[#253140] border-[#ff6a1a]'
                        : 'bg-[#141921] border-white/8'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: v.color }}
                        />
                        <span className="truncate">{v.name}</span>
                        {v.speedBonusPct > 0 && (
                          <span className="text-emerald-300 font-mono-num shrink-0">
                            +{v.speedBonusPct}%
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-white/55 truncate mt-0.5">
                        {v.subtitle} · до {previewMax} км/ч
                      </div>
                    </div>
                    {selected ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-emerald-500/18 text-emerald-300 font-bold text-[11px] shrink-0">
                        В деке
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => setWorkbench({ focus: 'vesc', targetVesc: v.id })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white font-bold text-[11px] shrink-0 transition"
                      >
                        Поставить
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (onBuyVescToInventory(selectedId, v.id)) {
                            setWorkbench({ focus: 'vesc', targetVesc: v.id });
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-bold text-[11px] font-mono-num shrink-0 transition"
                      >
                        {v.price.toLocaleString('ru-RU')} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 4: Brushless 2nd Hub Motor (+72% torque, +18% speed / combined with VESC) */}
        {tab === 'motor' && (
          <div className="rounded-xl bg-[#1e2631] border border-white/8 p-4 mb-3 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-20 h-20 rounded-xl bg-[#111720] border border-white/10 p-1.5 flex items-center justify-center shrink-0">
                <img
                  src="/assets/parts/hub_motor.webp"
                  alt="Электромотор BLDC"
                  onError={(e) => {
                    if (!e.currentTarget.dataset.fb) {
                      e.currentTarget.dataset.fb = '1';
                      e.currentTarget.src = '/assets/parts/hub_motor.png';
                    }
                  }}
                  className="w-full h-full object-contain drop-shadow"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-[#ffd34d] shrink-0" />
                    <span>2-й электромотор (BLDC)</span>
                  </div>
                  {hasSecondMotor && (
                    <span className="px-2 py-0.5 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[10px] font-extrabold shrink-0">
                      Установлен
                    </span>
                  )}
                </div>
                <div className="text-xs text-white/60 mt-1 leading-snug">
                  Открути гайки оси, отключи разъём фаз и поставь мотор-колесо сам — или отдай мастеру! С топ-Веск до {fullComboStats.maxKmh} км/ч.
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-[#141921] border border-white/8 p-2.5">
                <div className="text-[11px] text-white/50">Мощность и старт (+72%)</div>
                <div className="font-mono-num font-extrabold text-white mt-0.5">
                  ×{scooter.power} →{' '}
                  <span className="text-[#ffd34d]">
                    ×{hasSecondMotor ? effStats.power : hasVesc ? getEffectiveScooterStats(scooter, currentVescId, true, currentAkb).power : motorPower}
                  </span>
                </div>
              </div>
              <div className="rounded-lg bg-[#141921] border border-white/8 p-2.5">
                <div className="text-[11px] text-white/50">Макс. скорость</div>
                <div className="font-mono-num font-extrabold text-white mt-0.5">
                  {getEffectiveScooterStats(scooter, currentVescId, true, currentAkb).maxKmh} км/ч{' '}
                  {hasVesc ? `(+ ${activeVesc.brandTag})` : '(+18%)'}
                </div>
              </div>
            </div>

            {hasSecondMotor ? (
              <div className="space-y-2">
                <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/30 p-3 text-xs text-emerald-200 font-semibold">
                  На {scooter.name} уже установлен 2-й электромотор — тяга ×{effStats.power}, до {effStats.maxKmh} км/ч!
                </div>
                <button
                  type="button"
                  onClick={() => setMotorWorkbenchOpen(true)}
                  className="w-full h-10 rounded-xl bg-[#242e3b] hover:bg-[#2e3b4c] border border-white/12 text-white/90 font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Wrench className="w-4 h-4 text-[#ffd34d]" />
                  Открыть верстак электромотора
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={coins < motorPrice}
                onClick={() => setMotorWorkbenchOpen(true)}
                className="w-full h-11 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                <Wrench className="w-4 h-4" />
                Установить 2-й электромотор ({motorPrice.toLocaleString('ru-RU')} 🪙)
              </button>
            )}
          </div>
        )}

        {/* Tab 5: АКБ (Per-Scooter Batteries +10 / +20 / +50 km/h) */}
        {tab === 'akb' && (
          <div className="rounded-xl bg-[#1e2631] border border-white/8 p-3.5 sm:p-4 mb-3 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-extrabold text-white flex items-center gap-1.5">
                  <BatteryCharging className="w-4 h-4 text-sky-300" />
                  Батарея (АКБ) для {scooter.name}
                </div>
                <div className="text-xs text-white/60 mt-0.5 leading-snug">
                  Покупается отдельно на каждый самокат. Меняется через открытие деки (болт-в-болт + XT60!) или у мастера за {MASTER_INSTALL_FEE.toLocaleString('ru-RU')} 🪙
                  {scooter.maxTunedKmh ? ` · предел модели до ${scooter.maxTunedKmh} км/ч` : ''}.
                </div>
              </div>
              <span className="px-2 py-1 rounded-lg bg-sky-500/18 border border-sky-400/35 text-sky-300 text-[11px] font-bold font-mono-num shrink-0">
                {activeAkb.bonusKmh > 0 ? `+${activeAkb.bonusKmh} км/ч` : 'Сток'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setWorkbench({ focus: 'akb' })}
              className="w-full h-10 rounded-xl bg-sky-500/16 hover:bg-sky-500/26 border border-sky-400/50 text-sky-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
            >
              <Wrench className="w-4 h-4 text-sky-300" />
              Открыть деку (заменить АКБ / мастер)
            </button>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SCOOTER_AKBS.map((akb) => {
                const owned = akb.price === 0 || ownedAkbs.includes(akb.id);
                const selected = currentAkb === akb.id;
                const canAfford = coins >= akb.price;
                const previewMax = getEffectiveScooterStats(
                  scooter,
                  currentVescId,
                  hasSecondMotor,
                  akb.id
                ).maxKmh;
                return (
                  <div
                    key={akb.id}
                    className={`rounded-xl p-3 border flex items-center justify-between gap-2.5 transition ${
                      selected
                        ? 'bg-[#253140] border-[#ff6a1a]'
                        : 'bg-[#141921] border-white/8'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                        <span>{akb.name}</span>
                        {akb.bonusKmh > 0 && (
                          <span className="text-sky-300 font-mono-num">+{akb.bonusKmh}</span>
                        )}
                      </div>
                      <div className="text-[10px] text-white/55 truncate mt-0.5">
                        {akb.subtitle} · до {previewMax} км/ч
                      </div>
                    </div>
                    {selected ? (
                      <span className="px-2.5 py-1.5 rounded-lg bg-sky-500/18 text-sky-300 font-bold text-[11px] shrink-0">
                        В деке
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => setWorkbench({ focus: 'akb', targetAkb: akb.id })}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white font-bold text-[11px] shrink-0 transition"
                      >
                        Поставить
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (onBuyAkbToInventory(selectedId, akb.id)) {
                            setWorkbench({ focus: 'akb', targetAkb: akb.id });
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-bold text-[11px] font-mono-num shrink-0 transition"
                      >
                        {akb.price.toLocaleString('ru-RU')} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          {tab === 'paint' ? (
            <button
              type="button"
              onClick={handleReset}
              disabled={!anyCustomPaint}
              className="h-10 px-3.5 rounded-xl bg-white/6 hover:bg-white/12 disabled:opacity-35 text-white/85 font-bold text-xs sm:text-sm flex items-center gap-1.5 border border-white/10 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Сбросить всю краску
            </button>
          ) : (
            <div className="text-[11px] text-white/50">Изменения сохраняются сразу</div>
          )}

          <div className="flex items-center gap-2 ml-auto">
            {selectedId !== currentScooterId && (
              <button
                type="button"
                onClick={() => {
                  onSelectScooter(selectedId);
                  onClose();
                }}
                className="h-10 px-4 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-bold text-xs sm:text-sm border border-white/10 transition"
              >
                Выбрать {scooter.name}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white font-display font-bold text-sm transition"
            >
              Готово
            </button>
          </div>
        </div>
      </div>
      </div>

      {workbench && (
        <DeckWorkbenchModal
          scooter={scooter}
          paint={paint}
          coins={coins}
          ownedVescs={ownedVescs}
          equippedVesc={currentVescId}
          ownedAkbs={ownedAkbs}
          equippedAkb={currentAkb}
          hasSecondMotor={hasSecondMotor}
          initialFocus={workbench.focus}
          initialTargetVesc={workbench.targetVesc}
          initialTargetAkb={workbench.targetAkb}
          onBuyVescToInventory={onBuyVescToInventory}
          onBuyAkbToInventory={onBuyAkbToInventory}
          onCompleteDeckInstall={onCompleteDeckInstall}
          onDeductCoins={onDeductCoins}
          onClose={() => setWorkbench(null)}
        />
      )}

      {motorWorkbenchOpen && (
        <MotorWorkbenchModal
          scooter={scooter}
          paint={paint}
          coins={coins}
          hasSecondMotor={hasSecondMotor}
          motorPrice={motorPrice}
          equippedVesc={currentVescId}
          equippedAkb={currentAkb}
          onCompleteMotorInstall={onCompleteMotorInstall}
          onDeductCoins={onDeductCoins}
          onClose={() => setMotorWorkbenchOpen(false)}
        />
      )}
    </>
  );
}
