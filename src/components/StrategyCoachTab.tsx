import React, { useState, useEffect } from 'react';
import { Trade, CapitalSettings, JournalMetrics, AiStrategyReport, MarketTicker } from '../types';
import {
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  Lightbulb,
  CheckCircle2,
  TrendingUp,
  Brain,
  Calculator,
  Compass,
  ArrowRight,
  Flame,
  Award,
} from 'lucide-react';

interface StrategyCoachTabProps {
  report: AiStrategyReport | null;
  metrics: JournalMetrics;
  capitalSettings: CapitalSettings;
  trades: Trade[];
  marketData?: MarketTicker[];
  isLoadingAi: boolean;
  onGenerateReport: () => void;
}

export const StrategyCoachTab: React.FC<StrategyCoachTabProps> = ({
  report,
  metrics,
  capitalSettings,
  trades,
  marketData = [],
  isLoadingAi,
  onGenerateReport,
}) => {
  const btcLivePrice = marketData.find((m) => m.coin === 'BTC')?.lastPrice || 0;

  // Built-in Position Sizing Calculator state
  const [calcRiskPercent, setCalcRiskPercent] = useState<number>(2); // 2% risk
  const [calcEntryPrice, setCalcEntryPrice] = useState<number>(() =>
    btcLivePrice > 0 ? parseFloat(btcLivePrice.toFixed(2)) : 0
  );
  const [calcStopLoss, setCalcStopLoss] = useState<number>(() =>
    btcLivePrice > 0 ? parseFloat((btcLivePrice * 0.98).toFixed(2)) : 0
  );
  const [hasUserEditedCalc, setHasUserEditedCalc] = useState(false);

  useEffect(() => {
    if (!hasUserEditedCalc && btcLivePrice > 0 && calcEntryPrice === 0) {
      setCalcEntryPrice(parseFloat(btcLivePrice.toFixed(2)));
      setCalcStopLoss(parseFloat((btcLivePrice * 0.98).toFixed(2)));
    }
  }, [btcLivePrice, hasUserEditedCalc, calcEntryPrice]);

  // Position Sizing math
  const maxRiskAmountUSD = (capitalSettings.initialCapital + metrics.totalNetPnL) * (calcRiskPercent / 100);
  const slDistancePercent = calcEntryPrice > 0 ? Math.abs(calcEntryPrice - calcStopLoss) / calcEntryPrice : 0;
  const recommendedPositionSizeUSD = slDistancePercent > 0 ? maxRiskAmountUSD / slDistancePercent : 0;

  const score = report?.disciplineScore ?? 76;

  return (
    <div className="space-y-6">
      {/* Top Banner with AI Generator */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Rekomendasi Perbaikan Strategi & AI Trading Coach
                <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded-full border border-emerald-500/30 uppercase tracking-wide">
                  Quant Mentor
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Mendiagnosis kebiasaan trading, evaluasi psikologi, manajemen risiko, dan rencana aksi konkret.
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={onGenerateReport}
          disabled={isLoadingAi}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Sparkles className={`w-4 h-4 ${isLoadingAi ? 'animate-spin' : ''}`} />
          {isLoadingAi ? 'Menganalisis Jurnal...' : 'Generate Rekomendasi Terkini'}
        </button>
      </div>

      {trades.length === 0 && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <p className="text-xs font-semibold text-slate-200">
            💡 Jurnal Belum Memiliki Catatan Transaksi
          </p>
          <p className="text-[11px] text-slate-400">
            Rekomendasi taktis berbasis data dan diagnosis psikologi akan dihasilkan secara spesifik setelah Anda mencatat riwayat transaksi di menu Jurnal. Anda tetap dapat memanfaatkan Kalkulator Manajemen Risiko di bawah untuk merancang trading plan Anda.
          </p>
        </div>
      )}

      {/* Main Score & Executive Diagnosis */}
      {report && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
            <div className="flex items-center gap-4">
              <div className="relative flex items-center justify-center">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-slate-950 font-black text-2xl shadow-lg">
                  {score}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold text-slate-400">Skor Disiplin & Konsistensi</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {score >= 80 ? 'Tinggi (Solid)' : score >= 60 ? 'Menengah' : 'Perlu Disiplin'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Diagnosis Performa Portofolio Anda
                </h3>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400 bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800">
              <Compass className="w-4 h-4 text-emerald-400" />
              <span>
                Win Rate: <strong className="text-emerald-400 font-mono-numbers">{metrics.winRate}%</strong> • Profit Factor: <strong className="text-cyan-400 font-mono-numbers">{metrics.profitFactor}</strong>
              </span>
            </div>
          </div>

          {/* Executive Summary */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800/80">
            <p className="text-xs text-slate-300 leading-relaxed font-medium">
              {report.executiveSummary}
            </p>
          </div>

          {/* Strengths vs Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Strengths */}
            <div className="p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/20 space-y-2">
              <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Kekuatan Strategi (Pertahankan)
              </span>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {report.strengths.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Weaknesses */}
            <div className="p-4 rounded-xl bg-rose-500/5 border border-rose-500/20 space-y-2">
              <span className="text-xs font-bold text-rose-400 flex items-center gap-1.5 uppercase tracking-wider">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Titik Lemah & Kebocoran Modal (Benahi)
              </span>
              <ul className="space-y-1.5 text-xs text-slate-300">
                {report.weaknesses.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <Flame className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Concrete Strategic Recommendations Cards */}
          <div className="space-y-3">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <Lightbulb className="w-4 h-4 text-amber-400" />
              Rekomendasi Taktis yang Harus Dilakukan
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {report.concreteRecommendations.map((rec, i) => (
                <div
                  key={i}
                  className="bg-slate-950/70 border border-slate-800 hover:border-slate-700 rounded-xl p-4 flex flex-col justify-between space-y-3 transition-all"
                >
                  <div className="space-y-2">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {rec.category}
                    </span>
                    <h5 className="text-xs font-bold text-slate-100">
                      {rec.title}
                    </h5>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      {rec.explanation}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80">
                    <span className="text-[10px] font-semibold text-emerald-400 block mb-0.5">
                      Langkah Tindakan Nyata:
                    </span>
                    <p className="text-[11px] text-slate-200 font-medium">
                      {rec.actionItem}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Action Plan */}
          {report.weeklyActionPlan?.length > 0 && (
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
              <span className="text-xs font-bold text-white flex items-center gap-1.5 uppercase tracking-wider">
                <Award className="w-4 h-4 text-amber-400" />
                Action Plan 3 Langkah Fokus Minggu Ini:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {report.weeklyActionPlan.map((action, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-xs text-slate-300 flex items-start gap-2.5"
                  >
                    <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {i + 1}
                    </span>
                    <span>{action}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Built-in Position Sizing & Risk Management Calculator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-slate-800">
          <Calculator className="w-4 h-4 text-cyan-400" />
          <h3 className="text-sm font-bold text-white">
            Kalkulator Posisi & Manajemen Risiko Terpadu
          </h3>
          <span className="text-[10px] text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
            Hindari Overleverage
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Batas Risiko per Trade (%)
            </label>
            <div className="flex gap-1">
              {[1, 2, 3].map((pct) => (
                <button
                  key={pct}
                  onClick={() => setCalcRiskPercent(pct)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    calcRiskPercent === pct
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-950 text-slate-400 border border-slate-800'
                  }`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Rencana Entry ($)
            </label>
            <input
              type="number"
              step="any"
              value={calcEntryPrice}
              onChange={(e) => {
                setHasUserEditedCalc(true);
                setCalcEntryPrice(parseFloat(e.target.value) || 0);
              }}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers text-white"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-400 mb-1">
              Level Stop Loss ($)
            </label>
            <input
              type="number"
              step="any"
              value={calcStopLoss}
              onChange={(e) => {
                setHasUserEditedCalc(true);
                setCalcStopLoss(parseFloat(e.target.value) || 0);
              }}
              className="w-full bg-slate-950 border border-rose-500/30 rounded-lg px-2.5 py-1.5 text-xs font-mono-numbers text-rose-300"
            />
          </div>

          <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 text-xs space-y-1">
            <div className="text-[10px] text-slate-400">Maksimum Kerugian ($):</div>
            <div className="font-bold font-mono-numbers text-rose-400 text-sm">
              ${maxRiskAmountUSD.toFixed(1)} USD
            </div>
            <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80">
              Total Posisi Direkomendasikan: <strong className="text-white font-mono-numbers">${recommendedPositionSizeUSD.toFixed(0)}</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
