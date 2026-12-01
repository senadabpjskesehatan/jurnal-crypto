import React, { useState, useEffect } from 'react';
import { Trade, CoinSymbol, PositionType, TradeStatus, MarketTicker } from '../types';
import { calculateTradePnL, calculateRiskReward } from '../utils/analytics';
import {
  X,
  TrendingUp,
  TrendingDown,
  Calculator,
  ShieldAlert,
  Target,
  Sparkles,
  DollarSign,
  Calendar,
  AlertCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface TradeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSaveTrade: (trade: Trade) => void;
  editingTrade?: Trade | null;
  defaultCoin?: 'BTC' | 'SOL';
  defaultPrice?: number;
  defaultReason?: string;
  marketData?: MarketTicker[];
}

const PRESET_REASONS = [
  'Breakout Resistance & Retest',
  'Pullback Support EMA 20/50',
  'Order Block / Demand Zone',
  'RSI Bullish/Bearish Divergence',
  'Ascending Triangle Continuation',
  'Liquidity Sweep & Reversal',
  'Katalis Berita & Fundamental Inflow',
  'Trend Following 4H Momentum',
];

const PRESET_FEEDBACKS = [
  'Disiplin Trading Plan',
  'Eksekusi Stop Loss Tepat Waktu',
  'FOMO Masuk di Pucuk / Terburu-buru',
  'Exit Terlalu Cepat (Kurang Sabar)',
  'Menggeser Stop Loss (Pelanggaran Rule)',
  'Overleverage / Margin Terlalu Besar',
  'Trailing Stop Berhasil Mengunci Profit',
  'Revenge Trading Setelah Loss',
];

export const TradeModal: React.FC<TradeModalProps> = ({
  isOpen,
  onClose,
  onSaveTrade,
  editingTrade,
  defaultCoin = 'BTC',
  defaultPrice,
  defaultReason = '',
  marketData = [],
}) => {
  const getLivePriceForCoin = (target: CoinSymbol) => {
    const found = marketData.find((m) => m.coin === target);
    return found ? parseFloat(found.lastPrice.toFixed(2)) : 0;
  };

  const [coin, setCoin] = useState<CoinSymbol>(defaultCoin);
  const [type, setType] = useState<PositionType>('LONG');
  const [status, setStatus] = useState<TradeStatus>('OPEN');
  const [entryPrice, setEntryPrice] = useState<number>(defaultPrice || getLivePriceForCoin(defaultCoin));
  const [exitPrice, setExitPrice] = useState<number | undefined>(undefined);
  const [stopLoss, setStopLoss] = useState<number>(0);
  const [takeProfit, setTakeProfit] = useState<number>(0);
  const [margin, setMargin] = useState<number>(300);
  const [leverage, setLeverage] = useState<number>(10);
  const [fee, setFee] = useState<number>(5.0);
  const [openDate, setOpenDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [closeDate, setCloseDate] = useState<string>('');
  const [reason, setReason] = useState<string>(defaultReason || PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [pnlManual, setPnlManual] = useState<number | null>(null);

  const applyDefaultSlTp = (priceVal: number, posType: PositionType) => {
    if (priceVal <= 0) {
      setStopLoss(0);
      setTakeProfit(0);
      return;
    }
    if (posType === 'LONG') {
      setStopLoss(parseFloat((priceVal * 0.985).toFixed(2)));
      setTakeProfit(parseFloat((priceVal * 1.03).toFixed(2)));
    } else {
      setStopLoss(parseFloat((priceVal * 1.015).toFixed(2)));
      setTakeProfit(parseFloat((priceVal * 0.97).toFixed(2)));
    }
  };

  // Initialize form when editing or modal opens
  useEffect(() => {
    if (editingTrade) {
      setCoin(editingTrade.coin);
      setType(editingTrade.type);
      setStatus(editingTrade.status);
      setEntryPrice(editingTrade.entryPrice);
      setExitPrice(editingTrade.exitPrice);
      setStopLoss(editingTrade.stopLoss);
      setTakeProfit(editingTrade.takeProfit);
      setMargin(editingTrade.margin);
      setLeverage(editingTrade.leverage);
      setFee(editingTrade.fee);
      setOpenDate(new Date(editingTrade.openDate).toISOString().slice(0, 16));
      setCloseDate(editingTrade.closeDate ? new Date(editingTrade.closeDate).toISOString().slice(0, 16) : '');
      setReason(editingTrade.reason);
      setCustomReason(editingTrade.customReason || '');
      setFeedback(editingTrade.feedback || '');
      setPnlManual(editingTrade.pnl);
    } else {
      const initPrice = defaultPrice && defaultPrice > 0 ? defaultPrice : getLivePriceForCoin(defaultCoin);
      setCoin(defaultCoin);
      setEntryPrice(initPrice);
      applyDefaultSlTp(initPrice, type);
      setExitPrice(undefined);
      setStatus('OPEN');
      setMargin(400);
      setLeverage(10);
      setFee(5);
      setOpenDate(new Date().toISOString().slice(0, 16));
      setCloseDate('');
      setReason(defaultReason || PRESET_REASONS[0]);
      setCustomReason('');
      setFeedback('');
      setPnlManual(null);
    }
  }, [editingTrade, isOpen, defaultCoin, defaultPrice, defaultReason]);

  // If modal opened before live prices arrived, fill once marketData loads
  useEffect(() => {
    if (isOpen && !editingTrade && entryPrice <= 0) {
      const live = getLivePriceForCoin(coin);
      if (live > 0) {
        setEntryPrice(live);
        applyDefaultSlTp(live, type);
      }
    }
  }, [marketData, isOpen, editingTrade, coin, entryPrice, type]);

  if (!isOpen) return null;

  // Realtime calculated values
  const riskReward = calculateRiskReward(type, entryPrice, stopLoss, takeProfit);

  let calculatedPnl = 0;
  let calculatedPnlPercent = 0;

  if (exitPrice && exitPrice > 0) {
    const calc = calculateTradePnL(type, entryPrice, exitPrice, margin, leverage, fee);
    calculatedPnl = calc.pnl;
    calculatedPnlPercent = calc.pnlPercent;
  } else if (pnlManual !== null && status !== 'OPEN') {
    calculatedPnl = pnlManual;
    calculatedPnlPercent = margin > 0 ? (pnlManual / margin) * 100 : 0;
  }

  const handleStatusChange = (newStatus: TradeStatus) => {
    setStatus(newStatus);
    if (newStatus === 'WIN') {
      // If win and exit price is empty, prefill with TP
      if (!exitPrice && takeProfit) {
        setExitPrice(takeProfit);
      }
      if (!closeDate) {
        setCloseDate(new Date().toISOString().slice(0, 16));
      }
    } else if (newStatus === 'LOSS') {
      // If loss and exit price empty, prefill with SL
      if (!exitPrice && stopLoss) {
        setExitPrice(stopLoss);
      }
      if (!closeDate) {
        setCloseDate(new Date().toISOString().slice(0, 16));
      }
    } else if (newStatus === 'BEP') {
      if (!exitPrice) {
        setExitPrice(entryPrice);
      }
      if (!closeDate) {
        setCloseDate(new Date().toISOString().slice(0, 16));
      }
    } else if (newStatus === 'OPEN') {
      setExitPrice(undefined);
      setCloseDate('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalStatus = status;
    let finalExitPrice = exitPrice;
    let finalPnL = calculatedPnl;
    let finalPnLPercent = calculatedPnlPercent;

    if (finalExitPrice && finalExitPrice > 0 && finalStatus === 'OPEN') {
      if (finalPnL > 0) finalStatus = 'WIN';
      else if (finalPnL < 0) finalStatus = 'LOSS';
      else finalStatus = 'BEP';
    }

    if (finalStatus === 'WIN') {
      try {
        confetti({
          particleCount: 40,
          spread: 60,
          origin: { y: 0.8 },
        });
      } catch {
        // Confetti fallback
      }
    }

    const tradeData: Trade = {
      id: editingTrade ? editingTrade.id : `tr-${Date.now()}`,
      coin,
      type,
      entryPrice: Number(entryPrice),
      exitPrice: finalExitPrice ? Number(finalExitPrice) : undefined,
      stopLoss: Number(stopLoss),
      takeProfit: Number(takeProfit),
      margin: Number(margin),
      leverage: Number(leverage),
      fee: Number(fee),
      openDate: new Date(openDate).toISOString(),
      closeDate: closeDate ? new Date(closeDate).toISOString() : undefined,
      status: finalStatus,
      reason: customReason.trim() ? customReason : reason,
      customReason: customReason.trim() ? customReason : undefined,
      pnl: parseFloat(finalPnL.toFixed(2)),
      pnlPercent: parseFloat(finalPnLPercent.toFixed(2)),
      riskReward,
      feedback,
    };

    onSaveTrade(tradeData);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/50">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
              <Calculator className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">
                {editingTrade ? 'Edit Jurnal Transaksi' : 'Catat Transaksi Baru ke Jurnal'}
              </h3>
              <p className="text-xs text-slate-400">
                Pencatatan manual posisi, alasan teknikal, manajemen risiko & feedback
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Row 1: Koin & Posisi & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {/* Coin selector */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Aset Koin
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCoin('BTC');
                    if (!editingTrade) {
                      const live = getLivePriceForCoin('BTC');
                      setEntryPrice(live);
                      applyDefaultSlTp(live, type);
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    coin === 'BTC'
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <span>₿</span> Bitcoin
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCoin('SOL');
                    if (!editingTrade) {
                      const live = getLivePriceForCoin('SOL');
                      setEntryPrice(live);
                      applyDefaultSlTp(live, type);
                    }
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-bold transition-all ${
                    coin === 'SOL'
                      ? 'bg-purple-500 text-white shadow-md shadow-purple-500/20'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <span>◎</span> Solana
                </button>
              </div>
            </div>

            {/* Position Type */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Tipe Posisi
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('LONG')}
                  className={`flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    type === 'LONG'
                      ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <TrendingUp className="w-3.5 h-3.5" /> LONG
                </button>
                <button
                  type="button"
                  onClick={() => setType('SHORT')}
                  className={`flex items-center justify-center gap-1 py-2 rounded-xl text-xs font-bold transition-all ${
                    type === 'SHORT'
                      ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                      : 'bg-slate-950 text-slate-300 border border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <TrendingDown className="w-3.5 h-3.5" /> SHORT
                </button>
              </div>
            </div>

            {/* Status */}
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                Status Trade
              </label>
              <select
                value={status}
                onChange={(e) => handleStatusChange(e.target.value as TradeStatus)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="OPEN">🔵 OPEN (Posisi Berjalan)</option>
                <option value="WIN">🟢 WIN (Profit Target)</option>
                <option value="LOSS">🔴 LOSS (Kena Stop Loss)</option>
                <option value="BEP">⚪ BEP (Break Even)</option>
              </select>
            </div>
          </div>

          {/* Row 2: Entry, Exit, Stop Loss, Take Profit */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Entry Price ($)
              </label>
              <input
                type="number"
                step="any"
                required
                value={entryPrice}
                onChange={(e) => setEntryPrice(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Exit Price ($)
              </label>
              <input
                type="number"
                step="any"
                placeholder={status === 'OPEN' ? 'Opsional jika open' : 'Harga keluar'}
                value={exitPrice ?? ''}
                onChange={(e) =>
                  setExitPrice(e.target.value ? parseFloat(e.target.value) : undefined)
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-rose-400 mb-1 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3" /> Stop Loss ($)
              </label>
              <input
                type="number"
                step="any"
                required
                value={stopLoss}
                onChange={(e) => setStopLoss(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-rose-500/40 rounded-xl px-3 py-2 text-sm font-mono-numbers font-bold text-rose-300 focus:outline-none focus:border-rose-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-emerald-400 mb-1 flex items-center gap-1">
                <Target className="w-3 h-3" /> Take Profit ($)
              </label>
              <input
                type="number"
                step="any"
                required
                value={takeProfit}
                onChange={(e) => setTakeProfit(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-emerald-500/40 rounded-xl px-3 py-2 text-sm font-mono-numbers font-bold text-emerald-300 focus:outline-none focus:border-emerald-400"
              />
            </div>
          </div>

          {/* Row 3: Margin, Leverage, Fee, R:R calculation */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Modal Margin ($)
              </label>
              <input
                type="number"
                step="any"
                min="1"
                required
                value={margin}
                onChange={(e) => setMargin(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Leverage (x)
              </label>
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min="1"
                  max="125"
                  required
                  value={leverage}
                  onChange={(e) => setLeverage(parseInt(e.target.value) || 1)}
                  className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
                />
                <span className="text-xs text-slate-400">x</span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Trading Fee ($)
              </label>
              <input
                type="number"
                step="any"
                value={fee}
                onChange={(e) => setFee(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">
                Risk-to-Reward (R:R)
              </label>
              <div className="px-2.5 py-1.5 bg-slate-900 rounded-lg border border-slate-800 text-xs font-bold font-mono-numbers text-cyan-400">
                {riskReward > 0 ? `1 : ${riskReward}` : '-'}
              </div>
            </div>
          </div>

          {/* Row 4: Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Waktu Buka Posisi
              </label>
              <input
                type="datetime-local"
                value={openDate}
                onChange={(e) => setOpenDate(e.target.value)}
                required
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1 flex items-center gap-1">
                <Calendar className="w-3 h-3" /> Waktu Tutup Posisi (Jika Close)
              </label>
              <input
                type="datetime-local"
                value={closeDate}
                onChange={(e) => setCloseDate(e.target.value)}
                disabled={status === 'OPEN'}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 disabled:opacity-40"
              />
            </div>
          </div>

          {/* Row 5: Alasan Masuk (Setup / Strategy) */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300">
              Alasan Masuk / Setup Analisis
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_REASONS.map((pReason) => (
                <button
                  key={pReason}
                  type="button"
                  onClick={() => {
                    setReason(pReason);
                    setCustomReason('');
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    reason === pReason && !customReason
                      ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {pReason}
                </button>
              ))}
            </div>
            <input
              type="text"
              placeholder="Atau tuliskan alasan/setup kustom Anda..."
              value={customReason}
              onChange={(e) => setCustomReason(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Row 6: Feedback & Evaluasi Psikologis */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-300 flex items-center justify-between">
              <span>Feedback & Catatan Evaluasi Psikologis</span>
              <span className="text-[10px] text-slate-400">Penting untuk Rekomendasi Strategi AI</span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_FEEDBACKS.map((pFeedback) => (
                <button
                  key={pFeedback}
                  type="button"
                  onClick={() => {
                    if (feedback.includes(pFeedback)) {
                      setFeedback(feedback.replace(pFeedback, '').trim());
                    } else {
                      setFeedback((prev) => (prev ? `${prev}. ${pFeedback}` : pFeedback));
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-all ${
                    feedback.includes(pFeedback)
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-slate-950 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {pFeedback}
                </button>
              ))}
            </div>
            <textarea
              rows={2}
              placeholder="Catat emosi saat trading, kepatuhan stop loss, apakah terburu-buru, atau catatan evaluasi pasca trade..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Calculated Output Banner */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Posisi Notional: <span className="font-bold text-white">${(margin * leverage).toLocaleString()}</span>
              {status !== 'OPEN' && (
                <span className="ml-3">
                  Est. PnL:{' '}
                  <span
                    className={`font-bold font-mono-numbers ${
                      calculatedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {calculatedPnl >= 0 ? '+' : ''}${calculatedPnl.toFixed(2)} ({calculatedPnlPercent.toFixed(1)}%)
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
              >
                {editingTrade ? 'Perbarui Jurnal' : 'Simpan ke Jurnal'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
