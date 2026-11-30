import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  ShieldAlert,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  getEffectiveScooterStats,
  type AkbId,
  type ScooterId,
  type ScooterPaint,
  type ScooterSpec,
  type VescId,
} from '../data/scooters';
import { sound } from '../utils/sound';

export const MASTER_MOTOR_FEE = 1500;
export const MASTER_MOTOR_SHOCK_FEE = 2000;
export const SELF_MOTOR_SHOCK_FEE = 1000;

interface MotorWorkbenchModalProps {
  scooter: ScooterSpec;
  paint?: ScooterPaint;
  coins: number;
  hasSecondMotor: boolean;
  motorPrice: number;
  equippedVesc: VescId;
  equippedAkb: AkbId;
  onCompleteMotorInstall: (scooterId: ScooterId, totalFee: number) => boolean;
  onDeductCoins: (amount: number) => boolean;
  onClose: () => void;
}

export function MotorWorkbenchModal({
  scooter,
  paint,
  coins,
  hasSecondMotor,
  motorPrice,
  equippedVesc,
  equippedAkb,
  onCompleteMotorInstall,
  onDeductCoins,
  onClose,
}: MotorWorkbenchModalProps) {
  const effectiveMotorCost = hasSecondMotor ? 0 : motorPrice;

  // True = tightened, False = unscrewed
  const [axleNuts, setAxleNuts] = useState<[boolean, boolean]>([true, true]);
  const [phaseConnected, setPhaseConnected] = useState(true);
  const [motorSeated, setMotorSeated] = useState(hasSecondMotor);
  const [installedNow, setInstalledNow] = useState(hasSecondMotor);
  const [shocked, setShocked] = useState(false);
  const [shockFlash, setShockFlash] = useState(false);
  const [nudgeMsg, setNudgeMsg] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);

  const unscrewedCount = axleNuts.filter((n) => !n).length;
  const tightenedCount = axleNuts.filter(Boolean).length;
  const allUnscrewed = unscrewedCount === 2;

  const previewStats = getEffectiveScooterStats(
    scooter,
    equippedVesc,
    motorSeated || hasSecondMotor,
    equippedAkb
  );
  const upgradedStats = getEffectiveScooterStats(scooter, equippedVesc, true, equippedAkb);

  const forkColor = paint?.swingarm ?? paint?.primary ?? '#2a323f';
  const accentColor = paint?.secondary ?? scooter.accent ?? '#ff6a1a';

  const scrollToTop = () => {
    scrollWrapRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const flashNudge = (msg: string) => {
    setNudgeMsg(msg);
    scrollToTop();
  };

  const triggerShock = () => {
    sound.playElectricShock();
    setShocked(true);
    setShockFlash(true);
    setNudgeMsg(null);
    scrollToTop();
    window.setTimeout(() => setShockFlash(false), 620);
  };

  const handleNutClick = (idx: 0 | 1) => {
    if (shocked) return;

    const next: [boolean, boolean] = [...axleNuts] as [boolean, boolean];

    // If motor isn't mounted yet, we're loosening axle nuts to swap the hub motor
    if (!motorSeated) {
      if (next[idx]) {
        next[idx] = false;
        sound.playBoltTurn();
        setAxleNuts(next);
        setDoneMessage(null);
        setNudgeMsg(null);
      } else {
        flashNudge(
          allUnscrewed
            ? 'Обе гайки откручены! Снимите разъём фаз и поставьте электромотор.'
            : 'Эта гайка уже откручена — открутите вторую.'
        );
      }
      return;
    }

    // Motor is seated in the fork: tighten both nuts to lock installation
    if (!phaseConnected) {
      flashNudge('Сначала подключите силовой разъём фаз и Холла перед затяжкой гаек!');
      return;
    }

    if (!next[idx]) {
      next[idx] = true;
      sound.playBoltTurn();
      setAxleNuts(next);
      setNudgeMsg(null);

      if (next[0] && next[1]) {
        if (!installedNow && coins < effectiveMotorCost) {
          flashNudge(
            `Недостаточно монет для установки мотора (нужно ${effectiveMotorCost.toLocaleString('ru-RU')} 🪙).`
          );
          return;
        }
        const ok = onCompleteMotorInstall(scooter.id, installedNow ? 0 : effectiveMotorCost);
        if (ok) {
          sound.playBuy();
          setInstalledNow(true);
          setDoneMessage(
            `2-й электромотор установлен в вилку ${scooter.name}! Тяга ×${upgradedStats.power} · до ${upgradedStats.maxKmh} км/ч.`
          );
          scrollToTop();
        }
      }
    } else {
      next[idx] = false;
      sound.playBoltTurn();
      setAxleNuts(next);
      setDoneMessage(null);
      setNudgeMsg(null);
    }
  };

  const handleTogglePhasePlug = () => {
    if (shocked) return;
    if (!allUnscrewed && phaseConnected) {
      flashNudge('Сначала открутите обе гайки оси колеса (0/2 → 2/2).');
      return;
    }
    if (!motorSeated && !phaseConnected) {
      flashNudge('Сначала вставьте 2-й электромотор в дропауты вилки!');
      return;
    }
    sound.playPlugSnap();
    setPhaseConnected((prev) => !prev);
    setNudgeMsg(null);
  };

  const handleMountMotor = () => {
    if (shocked) return;
    if (!allUnscrewed) {
      flashNudge(`Сначала открутите обе гайки оси (${unscrewedCount}/2)!`);
      return;
    }
    if (phaseConnected) {
      // Touching motor hub leads with live battery/phase plug shocks the rider!
      triggerShock();
      return;
    }
    if (!installedNow && coins < effectiveMotorCost) {
      flashNudge(
        `Недостаточно монет для покупки электромотора (${effectiveMotorCost.toLocaleString('ru-RU')} 🪙).`
      );
      return;
    }
    sound.playPlugSnap();
    setMotorSeated(true);
    setNudgeMsg(null);
  };

  const handleSelfRepairShock = () => {
    if (!shocked) return;
    const fee = coins >= SELF_MOTOR_SHOCK_FEE ? SELF_MOTOR_SHOCK_FEE : 0;
    if (fee > 0 && !onDeductCoins(fee)) return;
    sound.playPlugSnap();
    setPhaseConnected(false);
    setShocked(false);
    setNudgeMsg('Питание отключено и датчик Холла заменён — теперь установите электромотор!');
  };

  const handleMasterInstall = () => {
    const workFee = shocked ? MASTER_MOTOR_SHOCK_FEE : MASTER_MOTOR_FEE;
    const totalFee = (installedNow ? 0 : effectiveMotorCost) + workFee;
    if (coins < totalFee) {
      flashNudge(`Недостаточно монет для мастера (нужно ${totalFee.toLocaleString('ru-RU')} 🪙).`);
      return;
    }
    const ok = onCompleteMotorInstall(scooter.id, totalFee);
    if (!ok) return;
    sound.playBuy();
    setShocked(false);
    setMotorSeated(true);
    setInstalledNow(true);
    setPhaseConnected(true);
    setAxleNuts([true, true]);
    setNudgeMsg(null);
    setDoneMessage(
      `Мастер установил 2-й электромотор на ${scooter.name}! Тяга ×${upgradedStats.power} · до ${upgradedStats.maxKmh} км/ч.`
    );
    scrollToTop();
  };

  // Dynamic guided step hint
  let stepTitle = '';
  let stepSub = '';
  let stepTone: 'info' | 'warn' | 'danger' | 'success' = 'info';

  if (shocked) {
    stepTone = 'danger';
    stepTitle = '⚡ ТОКОМ УДАРИЛО! Силовой разъём фаз не был отключён!';
    stepSub =
      'Вы полезли менять мотор-колесо под напряжением — сгорел шлейф Холла. Замените разъём или отдайте мастеру.';
  } else if (doneMessage) {
    stepTone = 'success';
    stepTitle = doneMessage;
    stepSub = 'Электромотор затянут в дропаутах — двойная тяга и полный привод готовы к заезду.';
  } else if (!allUnscrewed && !motorSeated) {
    stepTone = 'info';
    stepTitle = `Подсказка: Открутите обе гайки оси колеса (${unscrewedCount}/2)`;
    stepSub = 'Нажимайте на гайки слева и справа на вилке или отдайте установку мастеру.';
  } else if (allUnscrewed && phaseConnected && !motorSeated) {
    stepTone = 'warn';
    stepTitle = 'Подсказка: Отключите разъём фаз / Холла перед заменой колеса!';
    stepSub = 'Если ставить мотор-колесо с подключённым кабелем — ударит током.';
  } else if (allUnscrewed && !phaseConnected && !motorSeated) {
    stepTone = 'info';
    stepTitle = 'Подсказка: Нажмите на слот, чтобы поставить 2-й электромотор';
    stepSub = `Бесщёточное мотор-колесо встанет в вилку (стоимость детали: ${effectiveMotorCost.toLocaleString('ru-RU')} 🪙 списанием после сборки).`;
  } else if (motorSeated && !phaseConnected) {
    stepTone = 'info';
    stepTitle = 'Подсказка: Подключите разъём фаз / Холла к новому мотору';
    stepSub = 'После подключения кабеля затяните обе осевые гайки.';
  } else if (motorSeated && phaseConnected && tightenedCount < 2) {
    stepTone = 'warn';
    stepTitle = `Подсказка: Затяните обе гайки оси (${tightenedCount}/2), чтобы завершить!`;
    stepSub = 'Нажмите на каждую открученную гайку — после затяжки мотор сразу заработает.';
  } else {
    stepTone = 'success';
    stepTitle = `На ${scooter.name} уже стоит 2-й электромотор!`;
    stepSub = `Текущая тяга ×${previewStats.power} · максималка до ${previewStats.maxKmh} км/ч.`;
  }

  const bannerClasses =
    stepTone === 'danger'
      ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
      : stepTone === 'warn'
        ? 'bg-amber-500/16 border-amber-400/50 text-amber-100'
        : stepTone === 'success'
          ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-100'
          : 'bg-sky-500/15 border-sky-400/40 text-sky-100';

  const masterTotalCost =
    (installedNow ? 0 : effectiveMotorCost) +
    (shocked ? MASTER_MOTOR_SHOCK_FEE : MASTER_MOTOR_FEE);

  return (
    <div
      ref={scrollWrapRef}
      className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-4 bg-[#05080d]/95 backdrop-blur-sm overflow-y-auto mobile-scroll"
      style={{
        paddingTop: 'max(12px, env(safe-area-inset-top, 12px))',
        paddingBottom: 'max(12px, env(safe-area-inset-bottom, 12px))',
      }}
    >
      <div
        className={`w-full max-w-2xl rounded-2xl bg-[#141a23] border p-4 sm:p-5 shadow-2xl my-auto transition-transform ${
          shockFlash
            ? 'border-cyan-300 ring-4 ring-cyan-400/50 translate-x-0.5 -translate-y-0.5'
            : 'border-white/12'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 mb-3">
          <div className="min-w-0">
            <h3 className="font-display text-lg sm:text-xl font-extrabold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#ffd34d] shrink-0" />
              <span className="truncate">Установка электромотора · {scooter.name}</span>
            </h3>
            <p className="text-xs text-white/65 font-mono-num mt-0.5">
              Баланс: 🪙 {Math.floor(coins).toLocaleString('ru-RU')} · Гайки оси: {unscrewedCount}/2 откручено · Фазы:{' '}
              <span className={phaseConnected ? 'text-amber-300 font-bold' : 'text-emerald-300 font-bold'}>
                {phaseConnected ? 'ПОДКЛЮЧЕНЫ' : 'СНЯТЫ'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center shrink-0 transition"
            aria-label="Закрыть верстак мотора"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Hint Banner */}
        <div className={`rounded-xl border px-3.5 py-2.5 mb-3.5 transition-colors ${bannerClasses}`}>
          <div className="text-xs sm:text-sm font-extrabold leading-snug">{stepTitle}</div>
          <div className="text-[11px] opacity-85 mt-0.5 leading-snug">{stepSub}</div>
          {nudgeMsg && !shocked && (
            <div className="mt-1.5 text-[11px] font-bold text-amber-200 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{nudgeMsg}</span>
            </div>
          )}
        </div>

        {/* Shock Recovery Panel */}
        {shocked && (
          <div className="rounded-xl bg-rose-950/70 border border-rose-400/55 p-3.5 mb-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-white">
                  Короткое замыкание на фазном жгуте!
                </div>
                <div className="text-[11px] text-rose-100/80 mt-0.5">
                  Перед заменой мотор-колеса обязательно отключайте разъём фаз и датчиков Холла.
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSelfRepairShock}
                className="h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-3 flex items-center justify-center gap-1.5 transition"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>
                  Снять разъём и заменить шлейф (
                  {coins >= SELF_MOTOR_SHOCK_FEE
                    ? `${SELF_MOTOR_SHOCK_FEE.toLocaleString('ru-RU')} 🪙`
                    : 'Бесплатно'}
                  )
                </span>
              </button>
              <button
                type="button"
                disabled={coins < masterTotalCost}
                onClick={handleMasterInstall}
                className="h-11 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-extrabold text-xs px-3 flex items-center justify-center gap-1.5 transition"
              >
                <Wrench className="w-4 h-4 shrink-0" />
                <span>Отдать мастеру ({masterTotalCost.toLocaleString('ru-RU')} 🪙)</span>
              </button>
            </div>
          </div>
        )}

        {/* Interactive Front/Drive Fork + Brushless Hub Motor Workbench */}
        <div
          className={`relative rounded-2xl border p-4 mb-3.5 overflow-hidden select-none transition ${
            shockFlash ? 'bg-[#121a28] border-cyan-300' : 'bg-[#11161e] border-white/12'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(circle at 50% 45%, rgba(255,170,60,0.06), transparent 62%), repeating-linear-gradient(135deg, rgba(255,255,255,0.02) 0px, rgba(255,255,255,0.02) 1px, transparent 1px, transparent 28px)',
          }}
        >
          {shockFlash && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 bg-cyan-300/25 flex items-center justify-center"
            >
              <Zap className="w-16 h-16 text-amber-300 drop-shadow-[0_0_24px_#38bdf8] animate-ping" />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] items-center gap-4">
            {/* Left/Center: Swingarm Fork Dropout + Hub Motor Assembly */}
            <div className="relative flex flex-col items-center justify-center py-2">
              {/* Top fork crown & arms */}
              <div
                className="w-48 h-4 rounded-t-xl border border-white/15 shadow-md"
                style={{
                  background: `linear-gradient(180deg, ${forkColor} 0%, #171c24 100%)`,
                }}
              />

              <div className="relative flex items-center justify-center w-64 h-44">
                {/* Left fork leg */}
                <div
                  className="absolute left-5 top-0 bottom-5 w-4 rounded-b-lg border border-white/15 shadow-lg"
                  style={{ backgroundColor: forkColor }}
                />
                {/* Right fork leg */}
                <div
                  className="absolute right-5 top-0 bottom-5 w-4 rounded-b-lg border border-white/15 shadow-lg"
                  style={{ backgroundColor: forkColor }}
                />

                {/* Axle Shaft */}
                <div className="absolute left-3 right-3 h-2.5 bg-gradient-to-b from-slate-300 via-slate-400 to-slate-600 rounded-full opacity-80" />

                {/* Hub Motor Slot */}
                {motorSeated ? (
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="w-36 h-36 rounded-full bg-[#1a222d]/90 border-2 border-emerald-400/55 shadow-[0_0_28px_rgba(16,185,129,0.22)] flex items-center justify-center p-2">
                      <img
                        src="/assets/parts/hub_motor.webp"
                        alt="Электромотор-колесо"
                        onError={(e) => {
                          if (!e.currentTarget.dataset.fb) {
                            e.currentTarget.dataset.fb = '1';
                            e.currentTarget.src = '/assets/parts/hub_motor.png';
                          }
                        }}
                        className="w-full h-full object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.85)]"
                      />
                    </div>
                    <span className="mt-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/45 text-emerald-200 text-[10px] font-extrabold uppercase tracking-wide">
                      BLDC 3000W установлен
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleMountMotor}
                    className={`relative z-10 w-36 h-36 rounded-full border-2 border-dashed flex flex-col items-center justify-center p-3 text-center transition ${
                      allUnscrewed && !phaseConnected
                        ? 'bg-[#ff6a1a]/15 hover:bg-[#ff6a1a]/25 border-[#ff8b4a] shadow-[0_0_24px_rgba(255,106,26,0.3)] cursor-pointer'
                        : 'bg-[#0b1017]/90 border-white/20 hover:border-white/35'
                    }`}
                  >
                    <img
                      src="/assets/parts/hub_motor.webp"
                      alt="Установить мотор"
                      onError={(e) => {
                        if (!e.currentTarget.dataset.fb) {
                          e.currentTarget.dataset.fb = '1';
                          e.currentTarget.src = '/assets/parts/hub_motor.png';
                        }
                      }}
                      className="w-16 h-16 object-contain opacity-65 mb-1"
                    />
                    <span className="text-[11px] font-extrabold text-white leading-tight">
                      Поставить 2-й электромотор
                    </span>
                    <span
                      className="text-[10px] font-mono-num font-bold mt-0.5"
                      style={{ color: accentColor }}
                    >
                      {effectiveMotorCost.toLocaleString('ru-RU')} 🪙
                    </span>
                  </button>
                )}

                {/* Left Axle Nut */}
                <button
                  type="button"
                  onClick={() => handleNutClick(0)}
                  title={axleNuts[0] ? 'Открутить левую гайку оси' : 'Затянуть левую гайку оси'}
                  className={`absolute left-1.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ${
                    axleNuts[0]
                      ? 'bg-[#2a3342] hover:bg-[#3a475c] border-2 border-slate-200 shadow-lg rotate-0'
                      : 'bg-[#090d14] hover:bg-[#17202e] border-2 border-dashed border-amber-400 -rotate-[360deg] scale-90'
                  }`}
                >
                  {axleNuts[0] ? (
                    <span className="w-4 h-4 rounded-full bg-gradient-to-b from-slate-100 to-slate-400 border border-slate-700 flex items-center justify-center">
                      <span className="w-2 h-2 rotate-45 bg-slate-600" />
                    </span>
                  ) : (
                    <span className="text-[8.5px] font-mono-num font-black text-amber-300">ОТКР</span>
                  )}
                </button>

                {/* Right Axle Nut */}
                <button
                  type="button"
                  onClick={() => handleNutClick(1)}
                  title={axleNuts[1] ? 'Открутить правую гайку оси' : 'Затянуть правую гайку оси'}
                  className={`absolute right-1.5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ${
                    axleNuts[1]
                      ? 'bg-[#2a3342] hover:bg-[#3a475c] border-2 border-slate-200 shadow-lg rotate-0'
                      : 'bg-[#090d14] hover:bg-[#17202e] border-2 border-dashed border-amber-400 -rotate-[360deg] scale-90'
                  }`}
                >
                  {axleNuts[1] ? (
                    <span className="w-4 h-4 rounded-full bg-gradient-to-b from-slate-100 to-slate-400 border border-slate-700 flex items-center justify-center">
                      <span className="w-2 h-2 rotate-45 bg-slate-600" />
                    </span>
                  ) : (
                    <span className="text-[8.5px] font-mono-num font-black text-amber-300">ОТКР</span>
                  )}
                </button>
              </div>
            </div>

            {/* Right: 3-Phase + Hall Sensor Connector & Motor Info */}
            <div className="flex flex-col gap-2.5 sm:w-52">
              <div className="rounded-xl bg-[#18202c] border border-white/10 p-3 space-y-2">
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-white/55">
                  Силовой жгут мотора
                </div>
                <button
                  type="button"
                  onClick={handleTogglePhasePlug}
                  className={`w-full py-2.5 px-3 rounded-xl border-2 font-mono-num text-center transition flex items-center justify-center gap-2 ${
                    phaseConnected
                      ? 'bg-amber-400/95 hover:bg-amber-300 border-amber-200 text-slate-950 shadow-[0_0_16px_rgba(251,191,36,0.35)]'
                      : 'bg-[#1a222f] hover:bg-[#243042] border-emerald-400/60 text-emerald-200'
                  }`}
                >
                  <Zap
                    className={`w-4 h-4 shrink-0 ${
                      phaseConnected ? 'text-slate-950 fill-slate-950' : 'text-emerald-300'
                    }`}
                  />
                  <div className="text-left leading-tight">
                    <div className="text-[11px] font-black">3-Phase + Hall</div>
                    <div className="text-[9px] font-extrabold uppercase">
                      {phaseConnected ? 'Отключить разъём' : 'Подключить обратно'}
                    </div>
                  </div>
                </button>
              </div>

              <div className="rounded-xl bg-[#18202c] border border-white/10 p-3 text-xs space-y-1">
                <div className="flex justify-between text-white/60">
                  <span>Тяга:</span>
                  <span className="font-mono-num font-extrabold text-[#ffd34d]">
                    ×{scooter.power} → ×{upgradedStats.power}
                  </span>
                </div>
                <div className="flex justify-between text-white/60">
                  <span>Макс. скорость:</span>
                  <span className="font-mono-num font-extrabold text-emerald-300">
                    до {upgradedStats.maxKmh} км/ч
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Actions: Master Install + Done */}
        <div className="flex flex-col sm:flex-row gap-2">
          {!(installedNow && axleNuts[0] && axleNuts[1] && phaseConnected) && (
            <button
              type="button"
              disabled={coins < masterTotalCost}
              onClick={handleMasterInstall}
              className="flex-1 h-11 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition px-3"
            >
              <Wrench className="w-4 h-4 shrink-0" />
              Отдать мастеру ({masterTotalCost.toLocaleString('ru-RU')} 🪙)
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] border border-white/12 text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 transition"
          >
            <Check className="w-4 h-4 text-emerald-300" />
            Готово
          </button>
        </div>
      </div>
    </div>
  );
}
