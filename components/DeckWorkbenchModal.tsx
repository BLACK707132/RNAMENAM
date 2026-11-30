import { useRef, useState } from 'react';
import {
  AlertTriangle,
  BatteryCharging,
  Check,
  Cpu,
  Lock,
  Play,
  ShieldAlert,
  Sparkles,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import {
  getEffectiveScooterStats,
  getScooterAkb,
  getScooterVesc,
  SCOOTER_AKBS,
  SCOOTER_VESCS,
  type AkbId,
  type ScooterId,
  type ScooterPaint,
  type ScooterSpec,
  type VescId,
} from '../data/scooters';
import { sound } from '../utils/sound';

export const MASTER_INSTALL_FEE = 1500;
export const MASTER_SHOCK_REPAIR_FEE = 2000;
export const SELF_SHOCK_REPLACE_FEE = 1000;

interface DeckWorkbenchModalProps {
  scooter: ScooterSpec;
  paint?: ScooterPaint;
  coins: number;
  ownedVescs: VescId[];
  equippedVesc: VescId;
  ownedAkbs: AkbId[];
  equippedAkb: AkbId;
  hasSecondMotor: boolean;
  initialFocus?: 'vesc' | 'akb';
  initialTargetVesc?: VescId;
  initialTargetAkb?: AkbId;
  onBuyVescToInventory: (scooterId: ScooterId, id: VescId) => boolean;
  onBuyAkbToInventory: (scooterId: ScooterId, id: AkbId) => boolean;
  onCompleteDeckInstall: (
    scooterId: ScooterId,
    vescId: VescId,
    akbId: AkbId,
    fee: number
  ) => boolean;
  onDeductCoins: (amount: number) => boolean;
  onClose: () => void;
}

const BOLT_POSITIONS = [
  { id: 0, label: 'Л-В', x: '30%', y: '17%' },
  { id: 1, label: 'Ц-В', x: '55%', y: '14%' },
  { id: 2, label: 'П-В', x: '80%', y: '17%' },
  { id: 3, label: 'Л-Н', x: '30%', y: '83%' },
  { id: 4, label: 'Ц-Н', x: '55%', y: '86%' },
  { id: 5, label: 'П-Н', x: '80%', y: '83%' },
];

const PITBIKE_BOLT_POSITIONS = [
  { id: 0, label: 'Л-В', x: '31%', y: '28%' },
  { id: 1, label: 'Ц-В', x: '51%', y: '25%' },
  { id: 2, label: 'П-В', x: '71%', y: '28%' },
  { id: 3, label: 'Л-Н', x: '33%', y: '78%' },
  { id: 4, label: 'Ц-Н', x: '51%', y: '81%' },
  { id: 5, label: 'П-Н', x: '69%', y: '78%' },
];

export function DeckWorkbenchModal({
  scooter,
  paint,
  coins,
  ownedVescs,
  equippedVesc,
  ownedAkbs,
  equippedAkb,
  hasSecondMotor,
  initialFocus = 'vesc',
  initialTargetVesc,
  initialTargetAkb,
  onBuyVescToInventory,
  onBuyAkbToInventory,
  onCompleteDeckInstall,
  onDeductCoins,
  onClose,
}: DeckWorkbenchModalProps) {
  // True = bolt tightened, False = bolt unscrewed
  const [bolts, setBolts] = useState<boolean[]>([true, true, true, true, true, true]);
  const [lidOpen, setLidOpen] = useState(false);
  const [lidPhase, setLidPhase] = useState<'to_open' | 'to_close'>('to_open');
  const [xt60Connected, setXt60Connected] = useState(true);
  const [bayVesc, setBayVesc] = useState<VescId | null>(equippedVesc);
  const [bayAkb, setBayAkb] = useState<AkbId | null>(equippedAkb);

  // Target parts user plans to put in (or ask Master to put in)
  const [wantedVesc, setWantedVesc] = useState<VescId>(initialTargetVesc ?? equippedVesc);
  const [wantedAkb, setWantedAkb] = useState<AkbId>(initialTargetAkb ?? equippedAkb);
  const [trayTab, setTrayTab] = useState<'vesc' | 'akb'>(initialFocus);

  const [shockedPart, setShockedPart] = useState<'vesc' | 'akb' | null>(null);
  const [shockFlash, setShockFlash] = useState(false);
  const [nudgeMsg, setNudgeMsg] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);

  const isPitbike = Boolean(scooter.seated);
  const coverWord = isPitbike ? 'крышку рамы' : 'крышку деки';
  const bayWord = isPitbike ? 'раме' : 'деке';
  const unscrewedCount = bolts.filter((b) => !b).length;
  const tightenedCount = bolts.filter(Boolean).length;
  const allUnscrewed = unscrewedCount === bolts.length;

  const hasChangesPending =
    (bayVesc !== null && bayVesc !== equippedVesc) ||
    (bayAkb !== null && bayAkb !== equippedAkb);

  const activeBayVescSpec = bayVesc ? getScooterVesc(bayVesc) : null;
  const activeBayAkbSpec = bayAkb ? getScooterAkb(bayAkb) : null;
  const previewStats = getEffectiveScooterStats(
    scooter,
    bayVesc ?? equippedVesc,
    hasSecondMotor,
    bayAkb ?? equippedAkb
  );

  const scrollToTop = () => {
    scrollWrapRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const flashNudge = (msg: string) => {
    setNudgeMsg(msg);
    scrollToTop();
  };

  const triggerShock = (part: 'vesc' | 'akb') => {
    sound.playElectricShock();
    setShockedPart(part);
    setShockFlash(true);
    setNudgeMsg(null);
    scrollToTop();
    window.setTimeout(() => setShockFlash(false), 620);
  };

  const handleBoltClick = (idx: number) => {
    if (shockedPart) return;
    if (lidOpen) {
      flashNudge(`Сначала закройте ${coverWord}, чтобы закрутить болты.`);
      return;
    }

    const next = [...bolts];
    if (lidPhase === 'to_open') {
      if (next[idx]) {
        next[idx] = false;
        sound.playBoltTurn();
        setBolts(next);
        setDoneMessage(null);
        setNudgeMsg(null);
      } else {
        flashNudge(
          allUnscrewed
            ? `Все болты выкручены — нажмите на ${coverWord}, чтобы снять!`
            : 'Этот болт уже откручен — открутите остальные.'
        );
      }
      return;
    }

    // lidPhase === 'to_close': tighten unscrewed bolts, or unscrew if user changes their mind
    if (!next[idx]) {
      next[idx] = true;
      sound.playBoltTurn();
      setBolts(next);
      setNudgeMsg(null);
      if (next.every(Boolean) && bayVesc && bayAkb && xt60Connected) {
        setLidPhase('to_open');
        const saved = onCompleteDeckInstall(scooter.id, bayVesc, bayAkb, 0);
        if (saved) {
          sound.playBuy();
          setDoneMessage(
            `${isPitbike ? 'Рама питбайка' : 'Дека'} собрана! Установлено: ${getScooterVesc(bayVesc).name} + ${getScooterAkb(bayAkb).name}.`
          );
        }
      }
    } else {
      next[idx] = false;
      sound.playBoltTurn();
      setBolts(next);
      setDoneMessage(null);
      setNudgeMsg(null);
    }
  };

  const handleToggleLid = () => {
    if (shockedPart) return;
    if (!lidOpen) {
      if (!allUnscrewed) {
        flashNudge(`Открутите все болты перед снятием крышки (${unscrewedCount}/6).`);
        return;
      }
      sound.playPlugSnap();
      setLidOpen(true);
      setDoneMessage(null);
      setNudgeMsg(null);
    } else {
      if (!bayVesc || !bayAkb) {
        flashNudge(`Вставьте контроллер и АКБ в ${isPitbike ? 'отсек рамы' : 'деку'} перед закрытием!`);
        return;
      }
      if (!xt60Connected) {
        flashNudge(`Подключите жёлтый разъём XT60 перед закрытием ${isPitbike ? 'рамы' : 'деки'}!`);
        return;
      }
      sound.playPlugSnap();
      setLidOpen(false);
      setLidPhase('to_close');
      setNudgeMsg(null);
    }
  };

  const handleToggleXt60 = () => {
    if (!lidOpen || shockedPart) return;
    sound.playPlugSnap();
    setXt60Connected((prev) => !prev);
    setNudgeMsg(null);
  };

  const handlePullOutPart = (part: 'vesc' | 'akb') => {
    if (!lidOpen || shockedPart) return;
    if (part === 'vesc' && !bayVesc) return;
    if (part === 'akb' && !bayAkb) return;

    if (xt60Connected) {
      // CRITICAL MECHANIC: Pulling a component without unplugging XT60 shocks the player & fries the bay!
      triggerShock(part);
      return;
    }

    sound.playTick();
    if (part === 'vesc') {
      setBayVesc(null);
      setTrayTab('vesc');
    } else {
      setBayAkb(null);
      setTrayTab('akb');
    }
    setNudgeMsg(null);
  };

  const handlePlaceVescIntoBay = (id: VescId) => {
    setWantedVesc(id);
    if (shockedPart) {
      flashNudge('Сначала устраните короткое замыкание!');
      return;
    }
    if (!lidOpen) {
      flashNudge('Открутите 6 болтов и откройте деку (или нажмите «Отдать мастеру»).');
      return;
    }
    if (xt60Connected) {
      flashNudge('Сначала снимите разъём XT60, чтобы не ударило током!');
      return;
    }
    if (bayVesc !== null && bayVesc !== id) {
      flashNudge('Нажмите «Достать» на текущем контроллере в деке.');
      return;
    }
    sound.playPlugSnap();
    setBayVesc(id);
    setNudgeMsg(null);
    scrollToTop();
  };

  const handlePlaceAkbIntoBay = (id: AkbId) => {
    setWantedAkb(id);
    if (shockedPart) {
      flashNudge('Сначала устраните короткое замыкание!');
      return;
    }
    if (!lidOpen) {
      flashNudge('Открутите 6 болтов и откройте деку (или нажмите «Отдать мастеру»).');
      return;
    }
    if (xt60Connected) {
      flashNudge('Сначала снимите разъём XT60, чтобы не ударило током!');
      return;
    }
    if (bayAkb !== null && bayAkb !== id) {
      flashNudge('Нажмите «Достать» на текущей АКБ в деке.');
      return;
    }
    sound.playPlugSnap();
    setBayAkb(id);
    setNudgeMsg(null);
    scrollToTop();
  };

  const handleSelfReplaceShocked = () => {
    if (!shockedPart) return;
    const fee = coins >= SELF_SHOCK_REPLACE_FEE ? SELF_SHOCK_REPLACE_FEE : 0;
    if (fee > 0 && !onDeductCoins(fee)) return;
    sound.playPlugSnap();
    setXt60Connected(false);
    if (shockedPart === 'vesc') {
      setBayVesc(null);
      setTrayTab('vesc');
    } else {
      setBayAkb(null);
      setTrayTab('akb');
    }
    setShockedPart(null);
    setNudgeMsg('XT60 снят и узел заменён — теперь вставьте рабочую деталь из лотка ниже.');
  };

  const handleMasterInstall = () => {
    const targetVesc = ownedVescs.includes(wantedVesc)
      ? wantedVesc
      : bayVesc ?? equippedVesc;
    const targetAkb = ownedAkbs.includes(wantedAkb)
      ? wantedAkb
      : bayAkb ?? equippedAkb;
    const fee = shockedPart ? MASTER_SHOCK_REPAIR_FEE : MASTER_INSTALL_FEE;
    if (coins < fee) {
      flashNudge(`Недостаточно монет для мастера (нужно ${fee.toLocaleString('ru-RU')} 🪙).`);
      return;
    }
    const ok = onCompleteDeckInstall(scooter.id, targetVesc, targetAkb, fee);
    if (!ok) return;
    sound.playBuy();
    setShockedPart(null);
    setBayVesc(targetVesc);
    setBayAkb(targetAkb);
    setXt60Connected(true);
    setLidOpen(false);
    setLidPhase('to_open');
    setBolts([true, true, true, true, true, true]);
    setNudgeMsg(null);
    setDoneMessage(
      `Мастер всё сделал! В деке: ${getScooterVesc(targetVesc).name} + ${getScooterAkb(targetAkb).name}.`
    );
    scrollToTop();
  };

  // Dynamic guided step hint ("Подсказка")
  let stepTitle = '';
  let stepSub = '';
  let stepTone: 'info' | 'warn' | 'danger' | 'success' = 'info';

  if (shockedPart) {
    stepTone = 'danger';
    stepTitle = '⚡ ТОКОМ УДАРИЛО! Разъём XT60 не был снят!';
    stepSub =
      'Вы потянули узел под напряжением — сгорел силовой разъём. Замените узел или отдайте самокат мастеру.';
  } else if (doneMessage) {
    stepTone = 'success';
    stepTitle = doneMessage;
    stepSub = `Новая максималка ${scooter.name}: до ${previewStats.maxKmh} км/ч · Газ ×${previewStats.power}`;
  } else if (!lidOpen && lidPhase === 'to_close') {
    stepTone = 'info';
    stepTitle = `Подсказка: Закрутите все 6 болтов (${tightenedCount}/6), чтобы закрепить ${coverWord}`;
    stepSub = `Нажмите на каждый открученный болт по краям (или нажмите на ${coverWord}, чтобы снять снова).`;
  } else if (!lidOpen && !allUnscrewed) {
    stepTone = 'info';
    stepTitle =
      unscrewedCount === 0
        ? `Подсказка: Нажмите на каждый болт (0/6), чтобы снять ${coverWord}`
        : `Подсказка: Открутите оставшиеся болты (${unscrewedCount}/6)`;
    stepSub = `Открутите 6 болтов ${isPitbike ? 'боковой защиты отсека' : 'по периметру деки'} или отдайте работу мастеру.`;
  } else if (!lidOpen && allUnscrewed) {
    stepTone = 'warn';
    stepTitle = `Подсказка: Нажмите на ${coverWord}, чтобы снять её!`;
    stepSub = `Все 6 болтов выкручены — ${coverWord} готова к снятию.`;
  } else if (lidOpen && xt60Connected && (!bayVesc || !bayAkb || hasChangesPending)) {
    stepTone = 'info';
    stepTitle = `Подсказка: Нажмите «Поставить ${coverWord} обратно»`;
    stepSub = 'XT60 подключён, детали на месте — закройте отсек и затяните 6 болтов.';
  } else if (lidOpen && xt60Connected) {
    stepTone = 'warn';
    stepTitle = 'Подсказка: Сначала снимите жёлтый разъём XT60!';
    stepSub =
      'Если достать контроллер или АКБ без отключения XT60 — ударит током и придётся менять узел.';
  } else if (lidOpen && !xt60Connected && (!bayVesc || !bayAkb)) {
    stepTone = 'info';
    stepTitle = !bayVesc
      ? 'Подсказка: Выберите новый контроллер Веск из лотка ниже'
      : 'Подсказка: Выберите новую батарею АКБ из лотка ниже';
    stepSub = 'После установки обоих узлов подключите XT60 обратно.';
  } else if (lidOpen && !xt60Connected) {
    stepTone = 'info';
    stepTitle = 'Подсказка: Достаньте контроллер или АКБ — либо подключите XT60 обратно';
    stepSub = `Нажмите «Достать» внутри отсека в ${bayWord}, чтобы поменять деталь, или верните питание XT60.`;
  }

  const bannerClasses =
    stepTone === 'danger'
      ? 'bg-rose-500/20 border-rose-400/60 text-rose-100'
      : stepTone === 'warn'
        ? 'bg-amber-500/16 border-amber-400/50 text-amber-100'
        : stepTone === 'success'
          ? 'bg-emerald-500/18 border-emerald-400/50 text-emerald-100'
          : 'bg-sky-500/15 border-sky-400/40 text-sky-100';

  const masterTargetVesc = ownedVescs.includes(wantedVesc) ? wantedVesc : equippedVesc;
  const masterTargetAkb = ownedAkbs.includes(wantedAkb) ? wantedAkb : equippedAkb;
  const currentMasterFee = shockedPart ? MASTER_SHOCK_REPAIR_FEE : MASTER_INSTALL_FEE;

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
              <Wrench className="w-5 h-5 text-[#ff8b4a] shrink-0" />
              <span className="truncate">
                {isPitbike ? 'Мастерская рамы питбайка' : 'Мастерская деки'} · {scooter.name}
              </span>
            </h3>
            <p className="text-xs text-white/65 font-mono-num mt-0.5">
              Баланс: 🪙 {Math.floor(coins).toLocaleString('ru-RU')} · Болты: {unscrewedCount}/6 откручено · XT60:{' '}
              <span className={xt60Connected ? 'text-amber-300 font-bold' : 'text-emerald-300 font-bold'}>
                {xt60Connected ? 'ПОДКЛЮЧЁН' : 'СНЯТ'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-9 w-9 rounded-xl bg-white/8 hover:bg-white/15 border border-white/12 text-white flex items-center justify-center shrink-0 transition"
            aria-label="Закрыть мастерскую"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Dynamic Step Hint Banner ("Подсказка") */}
        <div className={`rounded-xl border px-3.5 py-2.5 mb-3.5 transition-colors ${bannerClasses}`}>
          <div className="text-xs sm:text-sm font-extrabold leading-snug">{stepTitle}</div>
          <div className="text-[11px] opacity-85 mt-0.5 leading-snug">{stepSub}</div>
          {nudgeMsg && !shockedPart && (
            <div className="mt-1.5 text-[11px] font-bold text-amber-200 flex items-center gap-1">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span>{nudgeMsg}</span>
            </div>
          )}
        </div>

        {/* Shock Recovery Panel if player forgot XT60 */}
        {shockedPart && (
          <div className="rounded-xl bg-rose-950/70 border border-rose-400/55 p-3.5 mb-3.5 space-y-2.5">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-5 h-5 text-rose-300 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-extrabold text-white">
                  Короткое замыкание на {shockedPart === 'vesc' ? 'контроллере VESC' : 'батарее АКБ'}!
                </div>
                <div className="text-[11px] text-rose-100/80 mt-0.5">
                  Нельзя доставать силовые узлы с подключённым XT60. Замените сгоревший узел сами (со снятием XT60) или отдайте мастеру.
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleSelfReplaceShocked}
                className="h-11 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs px-3 flex items-center justify-center gap-1.5 transition"
              >
                <Zap className="w-4 h-4 shrink-0" />
                <span>
                  Снять XT60 и заменить (
                  {coins >= SELF_SHOCK_REPLACE_FEE
                    ? `${SELF_SHOCK_REPLACE_FEE.toLocaleString('ru-RU')} 🪙`
                    : 'Бесплатно'}
                  )
                </span>
              </button>
              <button
                type="button"
                disabled={coins < MASTER_SHOCK_REPAIR_FEE}
                onClick={handleMasterInstall}
                className="h-11 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white font-extrabold text-xs px-3 flex items-center justify-center gap-1.5 transition"
              >
                <Wrench className="w-4 h-4 shrink-0" />
                <span>
                  Отдать мастеру ({MASTER_SHOCK_REPAIR_FEE.toLocaleString('ru-RU')} 🪙)
                </span>
              </button>
            </div>
          </div>
        )}

        {/* Interactive Top-Down Scooter Deck Hardware View */}
        <div
          className={`relative rounded-2xl border p-3 sm:p-4 mb-3.5 overflow-hidden select-none transition ${
            shockFlash
              ? 'bg-[#121a28] border-cyan-300'
              : 'bg-[#151a22] border-white/12'
          }`}
          style={{
            backgroundImage:
              'linear-gradient(125deg, rgba(255,255,255,0.03) 0%, rgba(0,0,0,0.22) 100%), repeating-linear-gradient(148deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 36px)',
          }}
        >
          {/* Shock electric arc visual overlay */}
          {shockFlash && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 bg-cyan-300/25 flex items-center justify-center"
            >
              <Zap className="w-16 h-16 text-amber-300 drop-shadow-[0_0_24px_#38bdf8] animate-ping" />
            </div>
          )}

          {/* Top-down scooter chassis colors matching rider's selected & painted scooter */}
          {(() => {
            const stemColor = paint?.stem ?? paint?.primary ?? '#262c36';
            const deckShellColor = paint?.deck ?? paint?.primary ?? '#2c323d';
            const accentColor = paint?.secondary ?? scooter.accent ?? '#ff6a1a';
            const swingarmColor = paint?.swingarm ?? paint?.primary ?? '#242a34';

            return lidOpen ? (
              /* OPEN DECK/FRAME BAY VIEW — АКБ + XT60 + VESC */
              <div className="relative z-10 flex flex-col gap-3">
                <div className="relative flex items-center gap-0">
                  {isPitbike ? (
                    /* Left: Pitbike rear frame triangle + shock linkage */
                    <div className="hidden sm:flex flex-col items-end justify-center shrink-0 -mr-2 z-10 pointer-events-none gap-2">
                      <div
                        className="w-12 h-5 rounded-l-full border-y border-l border-white/15 -rotate-12 shadow-md"
                        style={{ backgroundColor: swingarmColor }}
                      />
                      <div className="w-10 h-3 rounded-l-md bg-[#11151d] border border-white/10" />
                    </div>
                  ) : (
                    /* Left: Top-down Steering Head Tube + Gooseneck */
                    <div className="hidden sm:flex items-center shrink-0 -mr-3 z-10 pointer-events-none">
                      <div
                        className="w-11 h-11 rounded-full border-[5px] border-[#11151c] shadow-[inset_0_3px_8px_rgba(0,0,0,0.9),0_4px_10px_rgba(0,0,0,0.65)] flex items-center justify-center"
                        style={{ backgroundColor: '#0b0e13' }}
                      >
                        <span className="w-5 h-5 rounded-full border border-slate-500/45 bg-[#06080c]" />
                      </div>
                      <div
                        className="w-10 h-6 -ml-2 rounded-r-lg border-y border-white/15 shadow-md"
                        style={{
                          background: `linear-gradient(180deg, rgba(255,255,255,0.14) 0%, ${stemColor} 45%, #11151d 100%)`,
                        }}
                      />
                    </div>
                  )}

                  {/* Hollowed Battery & Controller Bay (Moto Frame Cradle vs Scooter Deck Tub) */}
                  <div
                    className={`flex-1 border-[3px] p-3 sm:p-3.5 shadow-[inset_0_4px_18px_rgba(0,0,0,0.85),0_10px_25px_rgba(0,0,0,0.55)] ${
                      isPitbike ? 'rounded-2xl' : 'rounded-[28px]'
                    }`}
                    style={{
                      borderColor: isPitbike ? accentColor : deckShellColor,
                      background: isPitbike
                        ? 'linear-gradient(180deg, #1b222e 0%, #0d121a 55%, #141a24 100%)'
                        : 'linear-gradient(180deg, #161d28 0%, #0d121a 52%, #131923 100%)',
                    }}
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                      {/* Left Bay: АКБ (Battery Pack) */}
                      <div
                        className={`rounded-2xl border-2 p-2.5 transition relative ${
                          shockedPart === 'akb'
                            ? 'bg-rose-950/60 border-rose-400 animate-pulse'
                            : bayAkb
                              ? 'bg-[#172130] border-sky-400/50'
                              : 'bg-[#0b1018] border-dashed border-sky-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300 flex items-center gap-1">
                            <BatteryCharging className="w-3.5 h-3.5" />
                            АКБ
                          </span>
                          {bayAkb && (
                            <span className="text-[10px] font-mono-num font-bold text-white/60">
                              {activeBayAkbSpec && activeBayAkbSpec.bonusKmh > 0
                                ? `+${activeBayAkbSpec.bonusKmh} км/ч`
                                : 'Сток'}
                            </span>
                          )}
                        </div>
                        {bayAkb && activeBayAkbSpec ? (
                          <div className="space-y-2">
                            <div className="rounded-lg bg-[#0d1420] border border-white/10 px-2.5 py-2 flex items-center gap-2">
                              <div className="w-7 h-9 rounded-md bg-sky-500/20 border border-sky-400/50 flex items-center justify-center shrink-0">
                                <BatteryCharging className="w-4 h-4 text-sky-300" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-white truncate">
                                  {activeBayAkbSpec.name}
                                </div>
                                <div className="text-[10px] text-white/55 truncate">
                                  {xt60Connected ? 'Под напряжением' : 'Обесточена'}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handlePullOutPart('akb')}
                              className={`w-full h-8 rounded-lg text-xs font-extrabold border transition ${
                                xt60Connected
                                  ? 'bg-rose-500/18 hover:bg-rose-500/30 border-rose-400/45 text-rose-200'
                                  : 'bg-sky-500/20 hover:bg-sky-500/30 border-sky-400/50 text-sky-100'
                              }`}
                            >
                              Достать АКБ
                            </button>
                          </div>
                        ) : (
                          <div className="h-[72px] flex flex-col items-center justify-center text-center text-sky-200/75 text-[11px] font-semibold px-2">
                            <span>Пустой отсек АКБ</span>
                            <span className="text-[10px] text-white/45 mt-0.5">
                              Выберите батарею ниже
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Center: Yellow XT60 Power Connector */}
                      <div className="flex sm:flex-col items-center justify-center gap-1.5 py-1">
                        <div
                          className={`hidden sm:block w-7 h-1.5 rounded-full ${
                            xt60Connected ? 'bg-rose-500' : 'bg-white/15'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={handleToggleXt60}
                          className={`px-3 py-2 sm:py-2.5 rounded-xl border-2 font-mono-num text-center transition flex flex-row sm:flex-col items-center gap-1.5 min-w-[84px] ${
                            xt60Connected
                              ? 'bg-amber-400/95 hover:bg-amber-300 border-amber-200 text-slate-950 shadow-[0_0_18px_rgba(251,191,36,0.45)]'
                              : 'bg-[#1a222f] hover:bg-[#243042] border-emerald-400/60 text-emerald-200'
                          }`}
                        >
                          <Zap
                            className={`w-4 h-4 shrink-0 ${
                              xt60Connected ? 'text-slate-950 fill-slate-950' : 'text-emerald-300'
                            }`}
                          />
                          <div className="leading-tight">
                            <div className="text-[11px] font-black tracking-wide">XT60</div>
                            <div className="text-[9px] font-extrabold uppercase">
                              {xt60Connected ? 'Снять' : 'Подкл.'}
                            </div>
                          </div>
                        </button>
                        <div
                          className={`hidden sm:block w-7 h-1.5 rounded-full ${
                            xt60Connected ? 'bg-amber-400' : 'bg-white/15'
                          }`}
                        />
                      </div>

                      {/* Right Bay: Контроллер VESC */}
                      <div
                        className={`rounded-2xl border-2 p-2.5 transition relative ${
                          shockedPart === 'vesc'
                            ? 'bg-rose-950/60 border-rose-400 animate-pulse'
                            : bayVesc
                              ? 'bg-[#172130] border-emerald-400/50'
                              : 'bg-[#0b1018] border-dashed border-emerald-400/45'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                            <Cpu className="w-3.5 h-3.5" />
                            Контроллер
                          </span>
                          {bayVesc && activeBayVescSpec && (
                            <span className="text-[10px] font-mono-num font-bold text-white/60">
                              {activeBayVescSpec.speedBonusPct > 0
                                ? `+${activeBayVescSpec.speedBonusPct}%`
                                : 'Сток'}
                            </span>
                          )}
                        </div>
                        {bayVesc && activeBayVescSpec ? (
                          <div className="space-y-2">
                            <div className="rounded-lg bg-[#0d1420] border border-white/10 px-2.5 py-2 flex items-center gap-2">
                              <div
                                className="w-7 h-9 rounded-md border flex items-center justify-center shrink-0"
                                style={{
                                  backgroundColor: `${activeBayVescSpec.color}22`,
                                  borderColor: `${activeBayVescSpec.color}88`,
                                }}
                              >
                                <Cpu className="w-4 h-4" style={{ color: activeBayVescSpec.color }} />
                              </div>
                              <div className="min-w-0">
                                <div className="text-xs font-extrabold text-white truncate">
                                  {activeBayVescSpec.name}
                                </div>
                                <div className="text-[10px] text-white/55 truncate">
                                  {activeBayVescSpec.brandTag} · {xt60Connected ? 'Под током' : 'Отключён'}
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handlePullOutPart('vesc')}
                              className={`w-full h-8 rounded-lg text-xs font-extrabold border transition ${
                                xt60Connected
                                  ? 'bg-rose-500/18 hover:bg-rose-500/30 border-rose-400/45 text-rose-200'
                                  : 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-100'
                              }`}
                            >
                              Достать контроллер
                            </button>
                          </div>
                        ) : (
                          <div className="h-[72px] flex flex-col items-center justify-center text-center text-emerald-200/75 text-[11px] font-semibold px-2">
                            <span>Пустой слот VESC</span>
                            <span className="text-[10px] text-white/45 mt-0.5">
                              Выберите Веск ниже
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Top-down Rear Fork & Rear Wheel */}
                  <div className="hidden sm:flex items-center shrink-0 -ml-2 z-0 pointer-events-none">
                    <div
                      className="w-7 h-16 rounded-r-xl border-y-2 border-r-2 border-white/15 flex items-center justify-end pr-0.5"
                      style={{ backgroundColor: swingarmColor }}
                    >
                      <div className="w-3.5 h-11 rounded-r-full bg-[#0a0c10] border border-white/10" />
                    </div>
                  </div>
                </div>

                {/* Close Deck/Frame Lid Action */}
                <button
                  type="button"
                  disabled={!bayVesc || !bayAkb || !xt60Connected}
                  onClick={handleToggleLid}
                  className="w-full h-10 rounded-xl bg-[#273446] hover:bg-[#324258] disabled:opacity-35 border border-white/15 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
                >
                  <Check className="w-4 h-4 text-emerald-300" />
                  Поставить {coverWord} обратно
                </button>
              </div>
            ) : isPitbike ? (
              /* CLOSED SIDE-PROFILE ELECTRIC PITBIKE CHASSIS WITH REMOVABLE SIDE SHROUD */
              <div className="relative mx-auto max-w-[600px] py-2">
                <div className="relative h-[196px] sm:h-[214px] flex items-center justify-center">
                  {/* Top Moto Saddle + Subframe */}
                  <div className="pointer-events-none absolute top-3 left-[18%] right-[36%] h-7 rounded-t-2xl rounded-b-md bg-gradient-to-b from-[#2b303a] to-[#12161d] border border-white/15 shadow-md flex items-center px-3">
                    <span className="text-[9px] font-black tracking-widest uppercase text-white/35">
                      MOTO SEAT · {scooter.name}
                    </span>
                  </div>

                  {/* Left: Rear Swingarm & Suspension Shock */}
                  <div className="pointer-events-none absolute left-[4%] sm:left-[6%] top-[44%] w-[21%] h-14 flex flex-col justify-between">
                    <div
                      className="w-10 h-3 rounded-full -rotate-[32deg] border border-white/20 ml-4"
                      style={{ backgroundColor: accentColor }}
                    />
                    <div
                      className="w-full h-5 rounded-l-full border-y-2 border-l-2 border-white/15 shadow"
                      style={{ backgroundColor: swingarmColor }}
                    />
                  </div>

                  {/* Right: Front Moto Fork & Headtube */}
                  <div className="pointer-events-none absolute right-[5%] sm:right-[7%] top-[20%] bottom-[16%] w-[16%] flex items-center justify-start">
                    <div
                      className="w-5 h-full rounded-full rotate-[20deg] border border-white/20 shadow-lg"
                      style={{
                        background: `linear-gradient(90deg, ${stemColor} 0%, #94a3b8 55%, ${stemColor} 100%)`,
                      }}
                    />
                  </div>

                  {/* Center: Forged Pitbike Frame Cradle + Removable Side Battery Shroud Cover */}
                  <button
                    type="button"
                    onClick={handleToggleLid}
                    className={`relative z-10 w-[56%] sm:w-[54%] h-[126px] sm:h-[138px] mt-5 rounded-2xl border-[3px] p-1.5 transition-all text-left shadow-[0_14px_30px_rgba(0,0,0,0.8)] ${
                      lidPhase === 'to_open' && allUnscrewed
                        ? 'ring-3 ring-[#ff7b33] shadow-[0_0_26px_rgba(255,106,26,0.45)] cursor-pointer hover:scale-[1.01]'
                        : lidPhase === 'to_close'
                          ? 'ring-2 ring-emerald-400/55 cursor-pointer'
                          : 'cursor-default'
                    }`}
                    style={{
                      borderColor: accentColor,
                      background: `linear-gradient(155deg, ${deckShellColor} 0%, #1d2430 58%, #0f141c 100%)`,
                    }}
                  >
                    <div className="relative w-full h-full rounded-xl border border-white/12 bg-[#161c26] overflow-hidden flex flex-col items-center justify-between py-2.5 px-3 shadow-[inset_0_2px_12px_rgba(0,0,0,0.85)]">
                      {/* Cooling louvers + frame rail stripe */}
                      <div className="w-full flex items-center justify-between gap-2 px-1">
                        <span
                          className="text-[9px] font-black uppercase tracking-wider"
                          style={{ color: accentColor }}
                        >
                          {scooter.name}
                        </span>
                        <div className="flex gap-1">
                          {[0, 1, 2, 3].map((v) => (
                            <span
                              key={v}
                              className="w-2.5 h-1 rounded-full bg-white/15"
                            />
                          ))}
                        </div>
                      </div>

                      <div className="relative z-10 flex flex-col items-center justify-center text-center">
                        {lidPhase === 'to_open' && allUnscrewed ? (
                          <span className="px-3 py-1.5 rounded-full bg-[#ff6a1a] text-white font-display font-extrabold text-[11px] sm:text-xs shadow-lg animate-pulse">
                            СНЯТЬ КРЫШКУ РАМЫ
                          </span>
                        ) : lidPhase === 'to_close' ? (
                          <span className="px-3 py-1 rounded-full bg-[#0f1723]/85 border border-emerald-400/50 text-emerald-200 font-mono-num font-bold text-[10.5px] sm:text-xs">
                            Закрутите болты ({tightenedCount}/6)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-black/45 border border-white/10 text-white/65 font-mono-num font-semibold text-[10px] sm:text-[11px]">
                            ОТСЕК АКБ · {unscrewedCount}/6 болтов
                          </span>
                        )}
                      </div>

                      <div className="w-full flex items-center justify-between text-[8.5px] font-mono-num font-bold text-white/40 px-1">
                        <span>MOTO FRAME</span>
                        <span>60V-96V BAY</span>
                      </div>
                    </div>
                  </button>

                  {/* Bottom Skid Plate / Footpeg Rail */}
                  <div className="pointer-events-none absolute bottom-1.5 left-[28%] right-[28%] h-3 rounded-b-lg bg-[#0d1118] border border-white/12 flex items-center justify-center">
                    <span className="w-10 h-1 rounded-full bg-slate-500/50" />
                  </div>

                  {/* 6 Interactive Hex Bolts along the Pitbike Side Shroud */}
                  {PITBIKE_BOLT_POSITIONS.map((b, idx) => {
                    const isTight = bolts[idx];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleBoltClick(idx)}
                        style={{ left: b.x, top: b.y }}
                        title={
                          isTight
                            ? 'Нажмите, чтобы открутить болт'
                            : 'Нажмите, чтобы закрутить болт'
                        }
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all duration-300 z-30 ${
                          isTight
                            ? 'bg-[#2a3342]/95 hover:bg-[#3a475c] border-2 border-slate-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.8)] rotate-0 scale-100'
                            : 'bg-[#090d14]/90 hover:bg-[#17202e] border-2 border-dashed border-amber-400/85 -rotate-[360deg] scale-90'
                        }`}
                      >
                        {isTight ? (
                          <span className="w-3.5 h-3.5 rounded-full bg-gradient-to-b from-slate-100 to-slate-400 border border-slate-700 flex items-center justify-center shadow-inner">
                            <span className="w-1.5 h-1.5 rotate-45 border border-slate-800 bg-slate-500" />
                          </span>
                        ) : (
                          <span className="text-[8px] font-mono-num font-black text-amber-300">
                            ОТКР
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* CLOSED TOP-DOWN ELECTRIC SCOOTER DECK (matching reference top-down perspective) */
              <div className="relative mx-auto max-w-[600px] py-2">
                <div className="relative h-[176px] sm:h-[198px] flex items-center">
                  {/* Left: Top-Down Head Tube Ring + Gooseneck Stem */}
                  <div className="relative z-20 flex items-center shrink-0 w-[18%] sm:w-[19%] pointer-events-none">
                    {/* Steering head tube ring */}
                    <div
                      className="w-11 h-11 sm:w-14 sm:h-14 rounded-full border-[5px] sm:border-[6px] border-[#13171f] shadow-[inset_0_4px_10px_rgba(0,0,0,0.95),0_6px_14px_rgba(0,0,0,0.75)] flex items-center justify-center shrink-0"
                      style={{
                        background:
                          'radial-gradient(circle, #06080c 42%, #1d232e 70%, #3a4252 100%)',
                      }}
                    >
                      <span className="w-4 h-4 sm:w-5.5 sm:h-5.5 rounded-full border border-slate-400/35 bg-[#05070a]" />
                    </div>
                    {/* Angled gooseneck bar leading onto the scooter deck */}
                    <div
                      className="h-6 sm:h-7 flex-1 -ml-3 -mr-7 rounded-r-full border-y border-white/15 shadow-[0_6px_12px_rgba(0,0,0,0.65)]"
                      style={{
                        background: `linear-gradient(180deg, rgba(255,255,255,0.16) 0%, ${stemColor} 42%, #10141c 100%)`,
                      }}
                    />
                  </div>

                  {/* Center: Realistic Top-Down Rounded Scooter Deck Lid */}
                  <button
                    type="button"
                    onClick={handleToggleLid}
                    className={`relative z-10 flex-1 h-[138px] sm:h-[156px] rounded-[72px] p-[5px] sm:p-[6px] transition-all text-left shadow-[0_14px_30px_rgba(0,0,0,0.75)] ${
                      lidPhase === 'to_open' && allUnscrewed
                        ? 'ring-3 ring-[#ff7b33] shadow-[0_0_26px_rgba(255,106,26,0.45)] cursor-pointer hover:scale-[1.01]'
                        : lidPhase === 'to_close'
                          ? 'ring-2 ring-emerald-400/55 cursor-pointer'
                          : 'cursor-default'
                    }`}
                    style={{
                      background: `linear-gradient(180deg, rgba(255,255,255,0.14) 0%, ${deckShellColor} 24%, #181c23 78%, #0f1218 100%)`,
                    }}
                  >
                    {/* Silicone / Grip-Tape Deck Surface (dot-matrix texture like real scooter deck) */}
                    <div
                      className="relative w-full h-full rounded-[66px] border border-black/70 overflow-hidden flex items-center justify-between px-4 sm:px-6 shadow-[inset_0_2px_10px_rgba(0,0,0,0.85)]"
                      style={{
                        backgroundColor: '#252930',
                        backgroundImage:
                          'radial-gradient(rgba(255,255,255,0.13) 1.25px, transparent 1.25px), radial-gradient(rgba(0,0,0,0.45) 1.25px, transparent 1.25px)',
                        backgroundPosition: '0 0, 4px 4px',
                        backgroundSize: '8px 8px',
                      }}
                    >
                      {/* Subtle accent racing pinstripes along deck edges */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-10 top-2.5 h-[2px] rounded-full opacity-55"
                        style={{ backgroundColor: accentColor }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-10 bottom-2.5 h-[2px] rounded-full opacity-55"
                        style={{ backgroundColor: accentColor }}
                      />

                      {/* Front Neck Overlap Plate (where gooseneck mounts onto the deck, like Mi badge plate) */}
                      <div
                        className="relative z-10 w-16 sm:w-20 h-11 sm:h-12 -ml-3 rounded-r-full rounded-l-lg border border-white/12 flex items-center justify-end pr-2.5 shadow-md"
                        style={{
                          background: `linear-gradient(180deg, #323844 0%, ${stemColor} 55%, #191d24 100%)`,
                        }}
                      >
                        <div className="text-right leading-none">
                          <div
                            className="text-[9px] sm:text-[10px] font-black uppercase tracking-wider truncate max-w-[54px]"
                            style={{ color: accentColor }}
                          >
                            {scooter.name.split(' ')[0]}
                          </div>
                          <div className="text-[7px] font-mono-num font-bold text-white/45 mt-0.5">
                            DECK
                          </div>
                        </div>
                      </div>

                      {/* Center Status Badge (only clean subtle indicator when ready to open/close) */}
                      <div className="relative z-10 flex flex-col items-center justify-center text-center px-2">
                        {lidPhase === 'to_open' && allUnscrewed ? (
                          <span className="px-3 py-1.5 rounded-full bg-[#ff6a1a] text-white font-display font-extrabold text-[11px] sm:text-xs shadow-lg animate-pulse">
                            СНЯТЬ КРЫШКУ ДЕКИ
                          </span>
                        ) : lidPhase === 'to_close' ? (
                          <span className="px-3 py-1 rounded-full bg-[#0f1723]/85 border border-emerald-400/50 text-emerald-200 font-mono-num font-bold text-[10.5px] sm:text-xs">
                            Закрутите болты ({tightenedCount}/6)
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full bg-black/40 border border-white/10 text-white/55 font-mono-num font-semibold text-[10px] sm:text-[11px]">
                            {scooter.name} · {unscrewedCount}/6 болтов
                          </span>
                        )}
                      </div>

                      {/* Rear Tail Mount Plate (like rear fender bolt plate in photo) */}
                      <div className="relative z-10 w-7 sm:w-9 h-11 sm:h-13 -mr-3 rounded-l-full border-l border-y border-white/12 bg-[#1b1f27] flex flex-col items-center justify-center gap-2 shadow-inner">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70" />
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400/70" />
                      </div>
                    </div>
                  </button>

                  {/* Right: Top-down Rear Fork Dropouts + Rear Tire Edge */}
                  <div className="relative z-0 flex items-center shrink-0 w-[8%] sm:w-[9%] -ml-4 pointer-events-none">
                    <div
                      className="w-full h-[94px] sm:h-[108px] rounded-r-2xl border-y-[5px] border-r-0 flex items-center justify-end overflow-hidden"
                      style={{
                        borderColor: swingarmColor,
                        background: 'rgba(10, 13, 18, 0.9)',
                      }}
                    >
                      {/* Top-down glimpse of rear rubber tire */}
                      <div className="w-5 sm:w-6 h-[68px] sm:h-[78px] rounded-full bg-gradient-to-r from-[#1f242c] via-[#12151a] to-[#08090c] border border-white/10 translate-x-2" />
                    </div>
                  </div>

                  {/* 6 Interactive Hex Bolts along the real scooter deck perimeter */}
                  {BOLT_POSITIONS.map((b, idx) => {
                    const isTight = bolts[idx];
                    return (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => handleBoltClick(idx)}
                        style={{ left: b.x, top: b.y }}
                        title={
                          isTight
                            ? 'Нажмите, чтобы открутить болт'
                            : 'Нажмите, чтобы закрутить болт'
                        }
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center transition-all duration-300 z-30 ${
                          isTight
                            ? 'bg-[#2a3342]/95 hover:bg-[#3a475c] border-2 border-slate-200/80 shadow-[0_2px_8px_rgba(0,0,0,0.8)] rotate-0 scale-100'
                            : 'bg-[#090d14]/90 hover:bg-[#17202e] border-2 border-dashed border-amber-400/85 -rotate-[360deg] scale-90'
                        }`}
                      >
                        {isTight ? (
                          <span className="w-4 h-4 rounded-full bg-gradient-to-b from-slate-100 to-slate-400 border border-slate-700 flex items-center justify-center shadow-inner">
                            <span className="w-2 h-2 rotate-45 border border-slate-800 bg-slate-500" />
                          </span>
                        ) : (
                          <span className="text-[8.5px] font-mono-num font-black text-amber-300">
                            ОТКР
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()}
        </div>

        {/* Parts Tray: Choose or Buy VESC & AKB to place inside deck */}
        <div className="rounded-xl bg-[#1a222d] border border-white/10 p-3 mb-3.5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <div className="grid grid-cols-2 gap-1.5 flex-1">
              <button
                type="button"
                onClick={() => setTrayTab('vesc')}
                className={`h-9 rounded-lg text-xs font-extrabold border flex items-center justify-center gap-1.5 transition ${
                  trayTab === 'vesc'
                    ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                    : 'bg-[#121821] border-white/10 text-white/75 hover:text-white'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
                Контроллеры VESC
              </button>
              <button
                type="button"
                onClick={() => setTrayTab('akb')}
                className={`h-9 rounded-lg text-xs font-extrabold border flex items-center justify-center gap-1.5 transition ${
                  trayTab === 'akb'
                    ? 'bg-[#ff6a1a] border-[#ff8b4a] text-white'
                    : 'bg-[#121821] border-white/10 text-white/75 hover:text-white'
                }`}
              >
                <BatteryCharging className="w-3.5 h-3.5" />
                Батареи АКБ
              </button>
            </div>
          </div>

          {trayTab === 'vesc' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SCOOTER_VESCS.map((v) => {
                const owned = v.price === 0 || ownedVescs.includes(v.id);
                const inBay = bayVesc === v.id;
                const selectedForMaster = wantedVesc === v.id;
                const canAfford = coins >= v.price;
                return (
                  <div
                    key={v.id}
                    className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 transition ${
                      inBay
                        ? 'bg-emerald-500/15 border-emerald-400/60'
                        : selectedForMaster
                          ? 'bg-[#253140] border-[#ff6a1a]'
                          : 'bg-[#121821] border-white/8'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate flex items-center gap-1.5">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: v.color }}
                        />
                        <span className="truncate">{v.name}</span>
                      </div>
                      <div className="text-[10px] text-white/55 truncate mt-0.5">
                        {v.subtitle}
                      </div>
                    </div>
                    {inBay ? (
                      <span className="px-2 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10.5px] font-bold shrink-0">
                        В деке
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => handlePlaceVescIntoBay(v.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white text-[11px] font-bold shrink-0 transition"
                      >
                        Поставить
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (onBuyVescToInventory(scooter.id, v.id)) {
                            setWantedVesc(v.id);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white text-[11px] font-bold font-mono-num shrink-0 transition flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" />
                        {v.price.toLocaleString('ru-RU')} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SCOOTER_AKBS.map((akb) => {
                const owned = akb.price === 0 || ownedAkbs.includes(akb.id);
                const inBay = bayAkb === akb.id;
                const selectedForMaster = wantedAkb === akb.id;
                const canAfford = coins >= akb.price;
                return (
                  <div
                    key={akb.id}
                    className={`rounded-xl p-2.5 border flex items-center justify-between gap-2 transition ${
                      inBay
                        ? 'bg-sky-500/15 border-sky-400/60'
                        : selectedForMaster
                          ? 'bg-[#253140] border-[#ff6a1a]'
                          : 'bg-[#121821] border-white/8'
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
                        {akb.subtitle}
                      </div>
                    </div>
                    {inBay ? (
                      <span className="px-2 py-1 rounded-lg bg-sky-500/20 text-sky-300 text-[10.5px] font-bold shrink-0">
                        В деке
                      </span>
                    ) : owned ? (
                      <button
                        type="button"
                        onClick={() => handlePlaceAkbIntoBay(akb.id)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#2a3646] hover:bg-[#354458] text-white text-[11px] font-bold shrink-0 transition"
                      >
                        Поставить
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => {
                          if (onBuyAkbToInventory(scooter.id, akb.id)) {
                            setWantedAkb(akb.id);
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#ff6a1a] hover:bg-[#ff7b33] disabled:opacity-40 text-white text-[11px] font-bold font-mono-num shrink-0 transition flex items-center gap-1"
                      >
                        <Lock className="w-3 h-3" />
                        {akb.price.toLocaleString('ru-RU')} 🪙
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer: Master Service Option + Close */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <button
            type="button"
            disabled={coins < currentMasterFee}
            onClick={handleMasterInstall}
            className="h-11 px-4 rounded-xl bg-amber-500/18 hover:bg-amber-500/28 disabled:opacity-40 border border-amber-400/50 text-amber-200 font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
          >
            <Wrench className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="truncate">
              Отдать мастеру ({currentMasterFee.toLocaleString('ru-RU')} 🪙) ·{' '}
              {getScooterVesc(masterTargetVesc).brandTag} +{' '}
              {getScooterAkb(masterTargetAkb).bonusKmh > 0
                ? `+${getScooterAkb(masterTargetAkb).bonusKmh}`
                : 'Сток'}
            </span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="h-11 px-5 rounded-xl bg-[#242e3b] hover:bg-[#2d3948] text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 border border-white/10 transition shrink-0"
          >
            {doneMessage ? (
              <>
                <Play className="w-4 h-4 fill-current text-emerald-300" />
                Готово
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#ff8b4a]" />
                Закрыть
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
