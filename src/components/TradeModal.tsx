import React, { useState, useEffect } from 'react';
import { Trade, CoinSymbol, PositionType, TradeStatus, MarketTicker } from '../types';
import { calculateTradePnL } from '../utils/analytics';
import {
  X,
  TrendingUp,
  TrendingDown,
  Calculator,
  Calendar,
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

  const getDefaultCoinAmount = (target: CoinSymbol) => (target === 'BTC' ? 0.01 : 5);

  const [coin, setCoin] = useState<CoinSymbol>(defaultCoin);
  const [type, setType] = useState<PositionType>('LONG');
  const [status, setStatus] = useState<TradeStatus>('OPEN');
  const [entryPrice, setEntryPrice] = useState<number>(defaultPrice || getLivePriceForCoin(defaultCoin));
  const [exitPrice, setExitPrice] = useState<number | undefined>(undefined);
  const [marginMode, setMarginMode] = useState<'COIN' | 'USD'>('USD');
  const [marginInput, setMarginInput] = useState<number>(100);
  const [leverage, setLeverage] = useState<number>(20);
  const [openDate, setOpenDate] = useState<string>(new Date().toISOString().slice(0, 16));
  const [reason, setReason] = useState<string>(defaultReason || PRESET_REASONS[0]);
  const [customReason, setCustomReason] = useState<string>('');
  const [feedback, setFeedback] = useState<string>('');
  const [pnlManual, setPnlManual] = useState<number | null>(null);

  // Initialize form when editing or modal opens
  useEffect(() => {
    if (editingTrade) {
      setCoin(editingTrade.coin);
      setType(editingTrade.type);
      setStatus(editingTrade.status);
      setEntryPrice(editingTrade.entryPrice);
      setExitPrice(editingTrade.exitPrice);
      setMarginMode('USD');
      setMarginInput(editingTrade.margin);
      setLeverage(editingTrade.leverage);
      setOpenDate(new Date(editingTrade.openDate).toISOString().slice(0, 16));
      setReason(editingTrade.reason);
      setCustomReason(editingTrade.customReason || '');
      setFeedback(editingTrade.feedback || '');
      setPnlManual(editingTrade.pnl);
    } else {
      const initPrice = defaultPrice && defaultPrice > 0 ? defaultPrice : getLivePriceForCoin(defaultCoin);
      setCoin(defaultCoin);
      setEntryPrice(initPrice);
      setExitPrice(undefined);
      setStatus('OPEN');
      setMarginMode('USD');
      setMarginInput(100);
      setLeverage(20);
      setOpenDate(new Date().toISOString().slice(0, 16));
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
      }
    }
  }, [marketData, isOpen, editingTrade, coin, entryPrice]);

  if (!isOpen) return null;

  // Hitung Modal USD berdasarkan pilihan unit (COIN atau USD)
  const effectiveMarginUSD =
    marginMode === 'USD'
      ? marginInput
      : entryPrice > 0
      ? marginInput * entryPrice
      : 0;

  const leveragedPositionUSD = effectiveMarginUSD * leverage;
  const leveragedCoinQty =
    marginMode === 'COIN'
      ? marginInput * leverage
      : entryPrice > 0
      ? leveragedPositionUSD / entryPrice
      : 0;

  const handleMarginModeSwitch = (targetMode: 'COIN' | 'USD') => {
    if (targetMode === marginMode) return;
    if (targetMode === 'COIN') {
      const converted =
        entryPrice > 0 && marginInput > 0
          ? parseFloat((marginInput / entryPrice).toFixed(4))
          : getDefaultCoinAmount(coin);
      setMarginInput(converted);
    } else {
      const converted =
        entryPrice > 0 && marginInput > 0
          ? parseFloat((marginInput * entryPrice).toFixed(2))
          : 100;
      setMarginInput(converted);
    }
    setMarginMode(targetMode);
  };

  let calculatedPnl = 0;
  let calculatedPnlPercent = 0;

  if (exitPrice && exitPrice > 0 && entryPrice > 0 && effectiveMarginUSD > 0) {
    const calc = calculateTradePnL(type, entryPrice, exitPrice, effectiveMarginUSD, leverage, 0);
    calculatedPnl = calc.pnl;
    calculatedPnlPercent = calc.pnlPercent;
  } else if (pnlManual !== null && status !== 'OPEN') {
    calculatedPnl = pnlManual;
    calculatedPnlPercent = effectiveMarginUSD > 0 ? (pnlManual / effectiveMarginUSD) * 100 : 0;
  }

  const handleStatusChange = (newStatus: TradeStatus) => {
    setStatus(newStatus);
    if (newStatus === 'BEP') {
      if (!exitPrice && entryPrice > 0) {
        setExitPrice(entryPrice);
      }
    } else if (newStatus === 'OPEN') {
      setExitPrice(undefined);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    let finalStatus = status;
    const finalExitPrice = exitPrice;
    const finalPnL = calculatedPnl;
    const finalPnLPercent = calculatedPnlPercent;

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
      stopLoss: 0,
      takeProfit: 0,
      coinAmount: marginMode === 'COIN' ? parseFloat(marginInput.toFixed(6)) : undefined,
      margin: parseFloat(effectiveMarginUSD.toFixed(2)),
      leverage: Number(leverage),
      fee: 0,
      openDate: new Date(openDate).toISOString(),
      closeDate: undefined,
      status: finalStatus,
      reason: customReason.trim() ? customReason : reason,
      customReason: customReason.trim() ? customReason : undefined,
      pnl: parseFloat(finalPnL.toFixed(2)),
      pnlPercent: parseFloat(finalPnLPercent.toFixed(2)),
      riskReward: 0,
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
                Pencatatan manual posisi, modal koin, konversi leverage USD & feedback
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
                <option value="WIN">🟢 WIN (Profit)</option>
                <option value="LOSS">🔴 LOSS (Loss)</option>
                <option value="BEP">⚪ BEP (Break Even)</option>
              </select>
            </div>
          </div>

          {/* Row 2: Hanya Entry Price dan Exit Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                placeholder={status === 'OPEN' ? 'Opsional jika masih open' : 'Masukkan harga keluar'}
                value={exitPrice ?? ''}
                onChange={(e) =>
                  setExitPrice(e.target.value ? parseFloat(e.target.value) : undefined)
                }
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {/* Row 3: Pilihan Modal Margin (SOL/BTC atau USD), Leverage & Informasi Konversi */}
          <div className="bg-slate-950/60 p-3.5 rounded-xl border border-slate-800/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-semibold text-slate-400">
                    Modal Margin ({marginMode === 'USD' ? 'USD' : coin})
                  </label>
                  <div className="inline-flex p-0.5 rounded-lg bg-slate-900 border border-slate-800">
                    <button
                      type="button"
                      onClick={() => handleMarginModeSwitch('COIN')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                        marginMode === 'COIN'
                          ? 'bg-amber-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {coin}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMarginModeSwitch('USD')}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-bold transition-all cursor-pointer ${
                        marginMode === 'USD'
                          ? 'bg-cyan-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      USD
                    </button>
                  </div>
                </div>
                <div className="relative">
                  {marginMode === 'USD' && (
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-cyan-400">
                      $
                    </span>
                  )}
                  <input
                    type="number"
                    step="any"
                    min="0.000001"
                    required
                    value={marginInput || ''}
                    onChange={(e) => setMarginInput(parseFloat(e.target.value) || 0)}
                    placeholder={
                      marginMode === 'USD'
                        ? 'Contoh: 100'
                        : coin === 'BTC'
                        ? 'Contoh: 0.01'
                        : 'Contoh: 5'
                    }
                    className={`w-full bg-slate-900 border border-slate-800 rounded-lg py-2 text-xs font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500 ${
                      marginMode === 'USD' ? 'pl-7 pr-12' : 'pl-3 pr-14'
                    }`}
                  />
                  <span
                    className={`absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-bold ${
                      marginMode === 'USD' ? 'text-cyan-400' : 'text-amber-400'
                    }`}
                  >
                    {marginMode === 'USD' ? 'USD' : coin}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1.5">
                  Leverage (x)
                </label>
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="relative flex-1 min-w-[68px]">
                    <input
                      type="number"
                      min="1"
                      max="500"
                      required
                      value={leverage}
                      onChange={(e) =>
                        setLeverage(Math.min(500, Math.max(1, parseInt(e.target.value, 10) || 1)))
                      }
                      className="w-full bg-slate-900 border border-slate-800 rounded-lg pl-2.5 pr-6 py-2 text-xs font-mono-numbers font-bold text-white focus:outline-none focus:border-emerald-500"
                    />
                    <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-bold">
                      x
                    </span>
                  </div>
                  {[20, 50, 100, 300, 500].map((lev) => (
                    <button
                      key={lev}
                      type="button"
                      onClick={() => setLeverage(lev)}
                      className={`px-2 py-2 rounded-lg text-[11px] font-bold font-mono-numbers border transition-colors cursor-pointer ${
                        leverage === lev
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                          : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {lev}x
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Informasi Konversi USD & Leverage */}
            <div className="pt-2 border-t border-slate-800/80">
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-emerald-500/5 border border-emerald-500/20">
                <div className="text-[11px] text-slate-300 font-medium">
                  Konversi USD ({leverage}x Leverage)
                </div>
                <div className="text-right font-mono-numbers">
                  <div className="text-xs font-extrabold text-emerald-400">
                    ${leveragedPositionUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    Setara {leveragedCoinQty.toLocaleString(undefined, { maximumFractionDigits: 4 })} {coin}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Waktu Buka Posisi */}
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
              placeholder="Catat emosi saat trading, kepatuhan rencana trading, apakah terburu-buru, atau catatan evaluasi pasca trade..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-500"
            />
          </div>

          {/* Calculated Output Banner */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-400">
              Total Posisi ({leverage}x):{' '}
              <span className="font-bold font-mono-numbers text-white">
                ${leveragedPositionUSD.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
              {(status !== 'OPEN' || (exitPrice && exitPrice > 0)) && (
                <span className="ml-3">
                  Est. Profit/Loss:{' '}
                  <span
                    className={`font-bold font-mono-numbers ${
                      calculatedPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {calculatedPnl >= 0 ? '+' : ''}${calculatedPnl.toFixed(2)} ({calculatedPnlPercent >= 0 ? '+' : ''}
                    {calculatedPnlPercent.toFixed(1)}%)
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2 ml-auto">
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
