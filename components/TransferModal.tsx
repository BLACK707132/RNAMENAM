import { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Send,
  Download,
  History,
  Copy,
  Check,
  Share2,
  Wallet,
  Link2,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  ArrowDownLeft,
  Pencil,
  MessageSquare,
} from 'lucide-react';
import {
  appendTransferHistory,
  buildReceiveLink,
  buildReceiveShortCode,
  checkTransferStatusOnline,
  createOfflineTransferCheck,
  formatWalletId,
  loadTransferHistory,
  loadWalletProfile,
  parseRecipientInput,
  redeemTransferCheckOnline,
  saveWalletProfile,
  validateIncomingCheck,
  type TransferRecord,
  type WalletProfile,
} from '../utils/transfers';
import { sound } from '../utils/sound';

export type TransferTab = 'send' | 'receive' | 'history';

interface TransferModalProps {
  coins: number;
  initialTab?: TransferTab;
  initialPrefill?: string;
  receiveOnly?: boolean;
  onDeductCoins: (amount: number) => boolean;
  onCreditCoins: (amount: number) => void;
  onClose: () => void;
}

const QUICK_SEND_AMOUNTS = [1000, 5000, 10000, 25000];

export function TransferModal({
  coins,
  initialTab = 'receive',
  initialPrefill = '',
  receiveOnly = false,
  onDeductCoins,
  onCreditCoins,
  onClose,
}: TransferModalProps) {
  const [wallet, setWallet] = useState<WalletProfile>(() => loadWalletProfile());
  const [editingNick, setEditingNick] = useState(false);
  const [nickDraft, setNickDraft] = useState(wallet.nickname);

  const [tab, setTab] = useState<TransferTab>(
    receiveOnly && initialTab === 'send' ? 'receive' : initialTab
  );

  // Send tab state
  const [recipientInput, setRecipientInput] = useState(
    initialTab === 'send' ? initialPrefill : ''
  );
  const [amountInput, setAmountInput] = useState('');
  const [commentInput, setCommentInput] = useState('');
  const [sendError, setSendError] = useState('');
  const [createdTransfer, setCreatedTransfer] = useState<{
    code: string;
    link: string;
    amount: number;
    recipientLabel: string;
    targetWallet: string;
    comment?: string;
  } | null>(null);

  // Receive tab state
  const [claimInput, setClaimInput] = useState(
    initialTab === 'receive' ? initialPrefill : ''
  );
  const [claimSuccess, setClaimSuccess] = useState<{
    amount: number;
    fromName?: string;
    comment?: string;
  } | null>(null);
  const [claimError, setClaimError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [serverClaimedStatus, setServerClaimedStatus] = useState<'idle' | 'checking' | 'redeemed'>('idle');
  const [requestAmountInput, setRequestAmountInput] = useState('');

  // History state
  const [history, setHistory] = useState<TransferRecord[]>(() => loadTransferHistory());

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const lastPrefilledAmtInputRef = useRef<string>('');

  const parsedRecipient = useMemo(
    () => parseRecipientInput(recipientInput),
    [recipientInput]
  );

  useEffect(() => {
    if (
      parsedRecipient.requestedAmount &&
      recipientInput !== lastPrefilledAmtInputRef.current
    ) {
      lastPrefilledAmtInputRef.current = recipientInput;
      setAmountInput(String(parsedRecipient.requestedAmount));
      setSendError('');
    }
  }, [parsedRecipient.requestedAmount, recipientInput]);

  const liveClaimCheck = useMemo(() => {
    if (!claimInput.trim()) return null;
    return validateIncomingCheck(claimInput, wallet.walletId);
  }, [claimInput, wallet.walletId]);

  const liveCheckCode = liveClaimCheck?.ok ? liveClaimCheck.check.code : '';

  useEffect(() => {
    if (!liveCheckCode) {
      setServerClaimedStatus('idle');
      return;
    }
    let active = true;
    setServerClaimedStatus('checking');
    checkTransferStatusOnline(liveCheckCode).then((res) => {
      if (!active) return;
      if (res.checked && res.redeemed) {
        setServerClaimedStatus('redeemed');
        setClaimError('Этот перевод уже забрали! Одна ссылка работает только 1 раз.');
      } else {
        setServerClaimedStatus('idle');
      }
    });
    return () => {
      active = false;
    };
  }, [liveCheckCode]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, [onClose]);

  const flashCopied = (key: string) => {
    setCopiedKey(key);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedKey(null);
      copyTimerRef.current = null;
    }, 1800);
  };

  const copyText = async (text: string, key: string) => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        flashCopied(key);
        return;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      flashCopied(key);
    } catch {
      // Ignore copy failure
    }
  };

  const shareText = async (title: string, text: string, url: string, fallbackKey: string) => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch {
        // User cancelled or share failed — fall through to copy
      }
    }
    await copyText(`${text}\n${url}`, fallbackKey);
  };

  const handleSaveNickname = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = nickDraft.trim().slice(0, 16) || 'Райдер';
    const next: WalletProfile = { ...wallet, nickname: cleaned };
    setWallet(next);
    setNickDraft(cleaned);
    saveWalletProfile(next);
    setEditingNick(false);
  };

  const parsedSendAmount = Math.floor(Number(amountInput.replace(/\s+/g, '')) || 0);
  const availableCoins = Math.floor(coins);

  const handleCreateTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setSendError('');

    if (parsedRecipient.kind === 'claim_code' && parsedRecipient.claimCode) {
      setClaimInput(parsedRecipient.claimCode);
      setTab('receive');
      return;
    }

    if (parsedRecipient.kind !== 'wallet' || !parsedRecipient.walletId) {
      setSendError('Сначала вставь ссылку на получение (?pay=BS-...) или ID BS-XXXXXX того, кто её кинул!');
      return;
    }

    if (!Number.isFinite(parsedSendAmount) || parsedSendAmount < 1) {
      setSendError('Введи сумму перевода (минимум 1 блекс).');
      return;
    }

    if (parsedSendAmount > availableCoins) {
      setSendError(
        `Недостаточно блексов! У тебя ${availableCoins.toLocaleString('ru-RU')} 🪙.`
      );
      return;
    }

    const deducted = onDeductCoins(parsedSendAmount);
    if (!deducted) {
      setSendError('Недостаточно блексов на балансе.');
      return;
    }

    const created = createOfflineTransferCheck({
      amount: parsedSendAmount,
      targetWalletId: parsedRecipient.walletId,
      senderName: wallet.nickname,
      comment: commentInput,
    });

    sound.playBuy();

    const record: TransferRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'sent',
      amount: created.amount,
      counterparty: parsedRecipient.label,
      targetWallet: created.targetWallet,
      code: created.code,
      link: created.link,
      comment: created.comment,
      createdAt: Date.now(),
    };
    setHistory(appendTransferHistory(record));
    setCreatedTransfer({
      code: created.code,
      link: created.link,
      amount: created.amount,
      recipientLabel: parsedRecipient.label,
      targetWallet: created.targetWallet,
      comment: created.comment,
    });
    setAmountInput('');
    setCommentInput('');
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claiming) return;
    setClaimError('');
    setClaimSuccess(null);
    setClaiming(true);

    const res = await redeemTransferCheckOnline(claimInput, wallet.walletId);
    setClaiming(false);

    if (!res.ok) {
      if (res.reason === 'already_redeemed') {
        setServerClaimedStatus('redeemed');
      }
      setClaimError(res.message);
      return;
    }

    onCreditCoins(res.check.amount);
    sound.playBuy();

    const record: TransferRecord = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: 'received',
      amount: res.check.amount,
      counterparty: res.check.fromName || 'Перевод блексов',
      targetWallet: res.check.targetWallet,
      code: res.check.code,
      link: '',
      comment: res.check.comment,
      createdAt: Date.now(),
    };
    setHistory(appendTransferHistory(record));
    setClaimSuccess({
      amount: res.check.amount,
      fromName: res.check.fromName,
      comment: res.check.comment,
    });
    setClaimInput('');
    setServerClaimedStatus('idle');
  };

  const reqAmtNum = Math.floor(Number(requestAmountInput.replace(/\s+/g, '')) || 0);
  const myReceiveLink = buildReceiveLink(wallet, reqAmtNum > 0 ? reqAmtNum : undefined);
  const myReceiveCode = buildReceiveShortCode(wallet, reqAmtNum > 0 ? reqAmtNum : undefined);

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center p-3 sm:p-5 bg-[#090c11]/85 backdrop-blur-sm overflow-y-auto mobile-scroll"
      style={{
        paddingTop: 'max(14px, env(safe-area-inset-top, 14px))',
        paddingBottom: 'max(14px, env(safe-area-inset-bottom, 14px))',
      }}
    >
      <div className="w-full max-w-md md:max-w-3xl rounded-3xl bg-[#12171f] border border-white/[0.08] p-4 sm:p-6 shadow-2xl my-auto text-left">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-white/[0.07]">
          <div className="min-w-0">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight">
              Переводы блексов
            </h2>
            <p className="text-xs text-white/55 mt-1">
              Персональный перевод по ссылке или коду · 1 активация
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть переводы"
            className="min-h-[44px] min-w-[44px] rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] active:scale-[0.98] flex items-center justify-center text-white/80 transition shrink-0 focus-visible:outline-2 focus-visible:outline-[#ff6a1a]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Main responsive grid: Left Wallet + Tabs on Desktop, Stacked on Mobile */}
        <div className="mt-4 grid grid-cols-1 md:grid-cols-[260px_1fr] gap-5 items-start">
          {/* Left Column: Wallet Pass & Navigation */}
          <div className="space-y-4">
            {/* Digital Wallet Card */}
            <div className="rounded-2xl bg-[#19202b] border border-white/[0.08] p-4 space-y-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-white/50">Доступный баланс</div>
                  <div className="font-mono-num text-2xl font-extrabold text-white tracking-tight mt-0.5">
                    {availableCoins.toLocaleString('ru-RU')} <span className="text-base">🪙</span>
                  </div>
                </div>
                <div className="w-10 h-10 rounded-xl bg-[#ff6a1a]/15 text-[#ff8b4a] flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5" />
                </div>
              </div>

              <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] text-white/50 flex items-center gap-1.5">
                    <span>Кошелёк</span>
                    <span aria-hidden="true">·</span>
                    {!editingNick ? (
                      <button
                        type="button"
                        onClick={() => {
                          setNickDraft(wallet.nickname);
                          setEditingNick(true);
                        }}
                        className="inline-flex items-center gap-1 text-white/80 hover:text-white transition truncate max-w-[110px]"
                        title="Изменить имя"
                      >
                        <span className="truncate">{wallet.nickname}</span>
                        <Pencil className="w-3 h-3 opacity-65 shrink-0" />
                      </button>
                    ) : (
                      <span>{wallet.nickname}</span>
                    )}
                  </div>
                  <div className="font-mono-num text-sm font-bold text-white/95 tracking-wider mt-0.5">
                    {formatWalletId(wallet.walletId)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(formatWalletId(wallet.walletId), 'wallet_id')}
                  className="min-h-[40px] px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-white/90 text-xs font-semibold flex items-center gap-1.5 transition shrink-0 whitespace-nowrap"
                >
                  {copiedKey === 'wallet_id' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-300">Скоп.</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>ID</span>
                    </>
                  )}
                </button>
              </div>

              {editingNick && (
                <form onSubmit={handleSaveNickname} className="pt-2 border-t border-white/[0.07] flex gap-2">
                  <input
                    type="text"
                    maxLength={16}
                    value={nickDraft}
                    onChange={(e) => setNickDraft(e.target.value)}
                    placeholder="Твоё имя"
                    autoFocus
                    className="flex-1 min-w-0 h-10 px-3 rounded-xl bg-[#11161d] border border-white/15 focus:border-[#ff6a1a] outline-none text-xs text-white"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] text-white text-xs font-bold transition shrink-0"
                  >
                    Ок
                  </button>
                </form>
              )}
            </div>

            {/* Navigation Switcher: Horizontal segmented tabs on mobile, vertical menu on desktop */}
            <div
              className={`grid ${receiveOnly ? 'grid-cols-2' : 'grid-cols-3'} md:grid-cols-1 gap-1.5 p-1.5 rounded-2xl bg-[#181f29] border border-white/[0.07]`}
            >
              {!receiveOnly && (
                <button
                  type="button"
                  onClick={() => {
                    setTab('send');
                    setSendError('');
                  }}
                  className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 transition whitespace-nowrap ${
                    tab === 'send'
                      ? 'bg-[#ff6a1a] text-white shadow-sm'
                      : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>Отправить</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setTab('receive');
                  setClaimError('');
                }}
                className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-start gap-2 transition whitespace-nowrap ${
                  tab === 'receive'
                    ? 'bg-[#ff6a1a] text-white shadow-sm'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>Получить</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('history')}
                className={`min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold flex items-center justify-center md:justify-between gap-2 transition whitespace-nowrap ${
                  tab === 'history'
                    ? 'bg-[#ff6a1a] text-white shadow-sm'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2">
                  <History className="w-4 h-4 shrink-0" />
                  <span>История</span>
                </span>
                {history.length > 0 && (
                  <span
                    className={`hidden md:inline font-mono-num text-xs ${
                      tab === 'history' ? 'text-white/85' : 'text-white/45'
                    }`}
                  >
                    {history.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Active Tab Content */}
          <div className="min-w-0">
            {/* TAB 1: SEND */}
            {tab === 'send' && (
              <div>
                {createdTransfer ? (
                  <div className="rounded-2xl bg-[#16211c] border border-emerald-400/25 p-5 space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center shrink-0">
                          <CheckCircle2 className="w-6 h-6" />
                        </div>
                        <div>
                          <div className="font-display font-bold text-lg text-white leading-tight">
                            Перевод создан
                          </div>
                          <div className="text-xs text-emerald-200/80 mt-0.5">
                            Для: {createdTransfer.recipientLabel}
                          </div>
                        </div>
                      </div>
                      <div className="font-mono-num text-lg font-extrabold text-emerald-300 shrink-0">
                        {createdTransfer.amount.toLocaleString('ru-RU')} 🪙
                      </div>
                    </div>

                    {createdTransfer.comment && (
                      <div className="flex items-start gap-2 text-xs text-white/85 py-2.5 border-y border-white/[0.07]">
                        <MessageSquare className="w-4 h-4 text-[#ffd34d] shrink-0 mt-0.5" />
                        <span className="break-words">«{createdTransfer.comment}»</span>
                      </div>
                    )}

                    <p className="text-xs text-white/70 leading-relaxed">
                      Отправь эту ссылку или короткий код получателю. Перевод строго привязан к{' '}
                      <span className="font-mono-num font-bold text-white">
                        {formatWalletId(createdTransfer.targetWallet)}
                      </span>{' '}
                      и сработает ровно 1 раз.
                    </p>

                    <div className="rounded-xl bg-[#0e1418] border border-white/[0.08] p-3.5 text-center">
                      <div className="text-[11px] text-white/45 mb-1">
                        Короткий код без интернета
                      </div>
                      <div className="font-mono-num text-sm sm:text-base font-extrabold text-[#ffd34d] tracking-wider break-all select-all">
                        {createdTransfer.code}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => copyText(createdTransfer.link, 'tx_link')}
                        className="min-h-[44px] px-4 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
                      >
                        {copiedKey === 'tx_link' ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Скопировано</span>
                          </>
                        ) : (
                          <>
                            <Link2 className="w-4 h-4" />
                            <span>Ссылка</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          copyText(
                            createdTransfer.comment
                              ? `${createdTransfer.code} | ${createdTransfer.comment}`
                              : createdTransfer.code,
                            'tx_code'
                          )
                        }
                        className="min-h-[44px] px-4 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm flex items-center justify-center gap-2 border border-white/[0.08] transition"
                      >
                        {copiedKey === 'tx_code' ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-400" />
                            <span>Скопировано</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" />
                            <span>Код</span>
                          </>
                        )}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          shareText(
                            'Перевод в BLACK STANT',
                            `Лови ${createdTransfer.amount.toLocaleString('ru-RU')} 🪙 в BLACK STANT!${
                              createdTransfer.comment ? ` Комментарий: «${createdTransfer.comment}».` : ''
                            } Код без интернета: ${createdTransfer.code}`,
                            createdTransfer.link,
                            'tx_share'
                          )
                        }
                        className="min-h-[44px] px-4 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white font-semibold text-xs flex items-center justify-center gap-2 transition"
                      >
                        {copiedKey === 'tx_share' ? (
                          <>
                            <Check className="w-4 h-4 text-emerald-400" />
                            <span>Скопировано</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="w-4 h-4" />
                            <span>Поделиться</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCreatedTransfer(null);
                          setRecipientInput('');
                          setAmountInput('');
                          setCommentInput('');
                        }}
                        className="min-h-[44px] px-4 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-white/80 font-semibold text-xs transition"
                      >
                        Новый перевод
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={handleCreateTransfer}
                    className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 sm:p-5 space-y-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold text-white/80 mb-2">
                        Получатель (ссылка или ID кошелька)
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          value={recipientInput}
                          onChange={(e) => {
                            setRecipientInput(e.target.value);
                            setSendError('');
                          }}
                          placeholder="Вставь ссылку ?pay=BS-... или ID BS-XXXXXX"
                          className="w-full h-12 pl-3.5 pr-11 rounded-xl bg-[#11161d] border border-white/[0.1] focus:border-[#ff6a1a] outline-none text-sm text-white placeholder:text-white/35 transition"
                        />
                        {recipientInput && (
                          <button
                            type="button"
                            onClick={() => setRecipientInput('')}
                            aria-label="Очистить"
                            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] flex items-center justify-center text-white/70"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="mt-2">
                        {parsedRecipient.kind === 'claim_code' && (
                          <button
                            type="button"
                            onClick={() => {
                              setClaimInput(parsedRecipient.claimCode || recipientInput);
                              setRecipientInput('');
                              setTab('receive');
                            }}
                            className="w-full min-h-[44px] text-left px-3 py-2.5 rounded-xl bg-[#ff6a1a]/15 border border-[#ff6a1a]/35 text-xs font-semibold text-[#ffb178] hover:bg-[#ff6a1a]/25 transition"
                          >
                            Это чек на получение ({parsedRecipient.label}). Нажми, чтобы забрать →
                          </button>
                        )}

                        {parsedRecipient.kind === 'wallet' && (
                          <div className="flex items-start gap-2 text-xs text-emerald-300">
                            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                            <div>
                              <span className="font-semibold">Получатель: {parsedRecipient.label}</span>
                              <span className="text-white/50"> · защита по ID {formatWalletId(parsedRecipient.walletId || '')}</span>
                            </div>
                          </div>
                        )}

                        {parsedRecipient.kind === 'bot_link' && (
                          <div className="flex items-center gap-2 text-xs text-[#ff938b]">
                            <AlertCircle className="w-4 h-4 shrink-0" />
                            <span>Нужна ссылка ?pay=BS-... или ID кошелька BS-XXXXXX</span>
                          </div>
                        )}

                        {parsedRecipient.kind === 'universal' && (
                          <p className="text-xs text-white/45">
                            Забрать перевод сможет только владелец указанного кошелька.
                          </p>
                        )}

                        {parsedRecipient.kind === 'invalid' && (
                          <p className="text-xs text-[#ff7b72] font-medium">
                            {parsedRecipient.label}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-white/[0.06]">
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-semibold text-white/80">
                          Сумма перевода
                        </label>
                        <button
                          type="button"
                          disabled={availableCoins <= 0}
                          onClick={() => {
                            setAmountInput(String(availableCoins));
                            setSendError('');
                          }}
                          className="text-xs font-semibold text-[#ff8b4a] hover:text-[#ffa570] disabled:opacity-40 transition py-1"
                        >
                          Весь баланс ({availableCoins.toLocaleString('ru-RU')})
                        </button>
                      </div>
                      <input
                        type="number"
                        inputMode="numeric"
                        min={1}
                        max={Math.max(1, availableCoins)}
                        value={amountInput}
                        onChange={(e) => {
                          setAmountInput(e.target.value);
                          setSendError('');
                        }}
                        placeholder="0"
                        className="w-full h-12 px-3.5 rounded-xl bg-[#11161d] border border-white/[0.1] focus:border-[#ff6a1a] outline-none text-lg font-bold text-white font-mono-num placeholder:text-white/25 transition"
                      />

                      <div className="grid grid-cols-4 gap-2 mt-2.5">
                        {QUICK_SEND_AMOUNTS.map((amt) => (
                          <button
                            key={amt}
                            type="button"
                            disabled={availableCoins < amt}
                            onClick={() => {
                              setAmountInput(String(amt));
                              setSendError('');
                            }}
                            className="min-h-[40px] rounded-xl bg-[#11161d] hover:bg-white/[0.08] disabled:opacity-35 text-white/90 font-mono-num font-semibold text-xs border border-white/[0.08] transition"
                          >
                            {amt.toLocaleString('ru-RU')}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-white/80 mb-2">
                        Комментарий
                      </label>
                      <input
                        type="text"
                        maxLength={80}
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        placeholder="Необязательно, например: на новый самокат"
                        className="w-full h-11 px-3.5 rounded-xl bg-[#11161d] border border-white/[0.1] focus:border-[#ff6a1a] outline-none text-sm text-white placeholder:text-white/35 transition"
                      />
                    </div>

                    {sendError && (
                      <div className="flex items-start gap-2 text-xs font-medium text-[#ff7b72]">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{sendError}</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={
                        parsedRecipient.kind !== 'wallet' ||
                        parsedSendAmount < 1 ||
                        parsedSendAmount > availableCoins
                      }
                      className="w-full min-h-[48px] px-5 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] active:scale-[0.98] disabled:opacity-40 disabled:hover:bg-[#ff6a1a] text-white font-display font-bold text-sm sm:text-base flex items-center justify-center gap-2 transition"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {parsedSendAmount > 0
                          ? `Перевести ${parsedSendAmount.toLocaleString('ru-RU')} 🪙`
                          : 'Создать перевод'}
                      </span>
                    </button>
                  </form>
                )}
              </div>
            )}

            {/* TAB 2: RECEIVE */}
            {tab === 'receive' && (
              <div className="space-y-4">
                <form
                  onSubmit={handleClaimSubmit}
                  className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 sm:p-5 space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <Download className="w-4 h-4 text-emerald-400" />
                      <span>Забрать перевод</span>
                    </div>
                    <span className="text-[11px] text-white/45">Ссылка или код BS1-...</span>
                  </div>

                  <input
                    type="text"
                    value={claimInput}
                    onChange={(e) => {
                      setClaimInput(e.target.value);
                      setClaimError('');
                      setClaimSuccess(null);
                    }}
                    placeholder="Вставь ссылку или код BS1-..."
                    className="w-full h-12 px-3.5 rounded-xl bg-[#11161d] border border-white/[0.1] focus:border-emerald-400 outline-none text-sm text-white font-mono-num placeholder:font-sans placeholder:text-white/35 transition"
                  />

                  {liveClaimCheck && liveClaimCheck.ok && serverClaimedStatus !== 'redeemed' && (
                    <div className="rounded-xl bg-emerald-500/12 border border-emerald-400/30 px-3.5 py-3 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <div className="text-xs text-emerald-200 font-semibold">
                          {liveClaimCheck.check.fromName
                            ? `Перевод от ${liveClaimCheck.check.fromName}`
                            : 'Действительный чек · 1 активация'}
                        </div>
                        <div className="font-mono-num text-base font-extrabold text-emerald-300">
                          +{liveClaimCheck.check.amount.toLocaleString('ru-RU')} 🪙
                        </div>
                      </div>
                      {liveClaimCheck.check.comment && (
                        <div className="flex items-start gap-2 text-xs text-white/85 pt-1.5 border-t border-emerald-400/20">
                          <MessageSquare className="w-3.5 h-3.5 text-[#ffd34d] shrink-0 mt-0.5" />
                          <span className="break-words">«{liveClaimCheck.check.comment}»</span>
                        </div>
                      )}
                    </div>
                  )}

                  {liveClaimCheck && !liveClaimCheck.ok && claimInput.trim().length > 6 && (
                    <div className="flex items-start gap-2 text-xs text-[#ff7b72] font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{liveClaimCheck.message}</span>
                    </div>
                  )}

                  {claimError && (
                    <div className="flex items-start gap-2 text-xs text-[#ff7b72] font-medium">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{claimError}</span>
                    </div>
                  )}

                  {claimSuccess && (
                    <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/35 px-3.5 py-3 space-y-1 text-emerald-300 text-xs font-bold">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          +{claimSuccess.amount.toLocaleString('ru-RU')} 🪙 зачислено на баланс
                        </span>
                      </div>
                      {claimSuccess.comment && (
                        <div className="flex items-start gap-2 text-xs font-normal text-white/85 pl-6">
                          <span>«{claimSuccess.comment}»</span>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={
                      claiming ||
                      serverClaimedStatus === 'redeemed' ||
                      !liveClaimCheck ||
                      !liveClaimCheck.ok
                    }
                    className="w-full min-h-[46px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] disabled:opacity-40 disabled:hover:bg-emerald-500 text-[#07160f] font-display font-bold text-sm transition"
                  >
                    {claiming
                      ? 'Проверяем...'
                      : serverClaimedStatus === 'redeemed'
                        ? 'Уже забрали'
                        : serverClaimedStatus === 'checking'
                          ? 'Проверяем ссылку...'
                          : liveClaimCheck && liveClaimCheck.ok
                            ? `Забрать +${liveClaimCheck.check.amount.toLocaleString('ru-RU')} 🪙`
                            : 'Забрать блексы'}
                  </button>
                </form>

                {/* My Receive Link */}
                <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] p-4 sm:p-5 space-y-3">
                  <div>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                      <Link2 className="w-4 h-4 text-[#ff8b4a]" />
                      <span>Моя ссылка для получения</span>
                    </div>
                    <p className="text-xs text-white/55 mt-1 leading-relaxed">
                      Отправь другу — при переходе твой кошелёк подставится автоматически.
                    </p>
                  </div>

                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={50000000}
                    value={requestAmountInput}
                    onChange={(e) => setRequestAmountInput(e.target.value)}
                    placeholder="Запросить точную сумму (необязательно)"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#11161d] border border-white/[0.1] focus:border-[#ff6a1a] outline-none text-sm text-white font-mono-num placeholder:font-sans placeholder:text-white/35 transition"
                  />

                  <div className="rounded-xl bg-[#11161d] border border-white/[0.06] px-3 py-2.5 text-xs font-mono-num text-white/75 break-all select-all">
                    {myReceiveLink}
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => copyText(myReceiveLink, 'my_link')}
                      className="min-h-[44px] px-2 rounded-xl bg-[#ff6a1a] hover:bg-[#ff7b33] active:scale-[0.98] text-white font-semibold text-xs flex items-center justify-center gap-1.5 transition"
                    >
                      {copiedKey === 'my_link' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Скоп.</span>
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5" />
                          <span>Ссылка</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => copyText(myReceiveCode, 'my_code')}
                      className="min-h-[44px] px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-white font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/[0.08] transition"
                    >
                      {copiedKey === 'my_code' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Скоп.</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Код</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        shareText(
                          'Скинь блексы в BLACK STANT',
                          `Переведи мне блексы в BLACK STANT! Код кошелька: ${myReceiveCode}`,
                          myReceiveLink,
                          'my_share'
                        )
                      }
                      className="min-h-[44px] px-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] active:scale-[0.98] text-white font-semibold text-xs flex items-center justify-center gap-1.5 border border-white/[0.08] transition"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Кинуть</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: HISTORY */}
            {tab === 'history' && (
              <div className="rounded-2xl bg-[#181f29] border border-white/[0.07] max-h-[52dvh] overflow-y-auto mobile-scroll divide-y divide-white/[0.07]">
                {history.length === 0 ? (
                  <div className="p-8 text-center text-sm text-white/50">
                    Переводов пока нет. Отправь блексы другу или активируй полученный код.
                  </div>
                ) : (
                  history.map((item) => (
                    <div key={item.id} className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              item.type === 'sent'
                                ? 'bg-[#ff6a1a]/15 text-[#ff8b4a]'
                                : 'bg-emerald-500/15 text-emerald-300'
                            }`}
                          >
                            {item.type === 'sent' ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownLeft className="w-4 h-4" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-white truncate">
                              {item.type === 'sent'
                                ? `Кому: ${item.counterparty}`
                                : `От: ${item.counterparty}`}
                            </div>
                            <div className="text-xs text-white/45 font-mono-num">
                              {new Date(item.createdAt).toLocaleString('ru-RU', {
                                day: '2-digit',
                                month: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        </div>
                        <div
                          className={`font-mono-num text-sm sm:text-base font-extrabold shrink-0 ${
                            item.type === 'sent' ? 'text-[#ff8b4a]' : 'text-emerald-300'
                          }`}
                        >
                          {item.type === 'sent' ? '−' : '+'}
                          {item.amount.toLocaleString('ru-RU')} 🪙
                        </div>
                      </div>

                      {item.comment && (
                        <div className="text-xs text-white/75 pl-12 break-words">
                          «{item.comment}»
                        </div>
                      )}

                      {item.type === 'sent' && (
                        <div className="flex items-center gap-2 pl-12">
                          <button
                            type="button"
                            onClick={() => copyText(item.link, `h_link_${item.id}`)}
                            className="min-h-[38px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white/85 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            {copiedKey === `h_link_${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Link2 className="w-3.5 h-3.5" />
                            )}
                            <span>Ссылка</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              copyText(
                                item.comment ? `${item.code} | ${item.comment}` : item.code,
                                `h_code_${item.id}`
                              )
                            }
                            className="min-h-[38px] px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-white/85 text-xs font-semibold flex items-center gap-1.5 transition"
                          >
                            {copiedKey === `h_code_${item.id}` ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                            <span>Код</span>
                          </button>
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
