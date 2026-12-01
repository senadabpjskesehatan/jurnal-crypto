import React, { useState } from 'react';
import { Trade, CapitalSettings, JournalMetrics } from '../types';
import {
  buildEquityCurve,
  groupTradesByPeriod,
  EquityPoint,
} from '../utils/analytics';
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  DollarSign,
  PieChart,
  BarChart3,
  Award,
  AlertOctagon,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
} from 'lucide-react';

interface DashboardTabProps {
  trades: Trade[];
  capitalSettings: CapitalSettings;
  metrics: JournalMetrics;
}

export const DashboardTab: React.FC<DashboardTabProps> = ({
  trades,
  capitalSettings,
  metrics,
}) => {
  const [period, setPeriod] = useState<'DAILY' | 'WEEKLY' | 'MONTHLY'>('DAILY');
  const [hoveredPoint, setHoveredPoint] = useState<EquityPoint | null>(null);

  const equityPoints = buildEquityCurve(trades, capitalSettings.initialCapital);
  const periodData = groupTradesByPeriod(trades, period);

  // Group by Coin (BTC vs SOL)
  const coinStats = trades
    .filter((t) => t.status !== 'OPEN')
    .reduce(
      (acc, t) => {
        const c = t.coin === 'BTC' ? 'BTC' : t.coin === 'SOL' ? 'SOL' : 'LAIN';
        if (!acc[c]) acc[c] = { pnl: 0, count: 0, wins: 0, marginTotal: 0 };
        acc[c].pnl += t.pnl;
        acc[c].count += 1;
        acc[c].marginTotal += t.margin;
        if (t.pnl > 0) acc[c].wins += 1;
        return acc;
      },
      {} as Record<string, { pnl: number; count: number; wins: number; marginTotal: number }>
    );

  // Group by Strategy / Reason
  const strategyStats = trades
    .filter((t) => t.status !== 'OPEN')
    .reduce(
      (acc, t) => {
        const r = t.reason || 'Lainnya';
        if (!acc[r]) acc[r] = { pnl: 0, count: 0, wins: 0 };
        acc[r].pnl += t.pnl;
        acc[r].count += 1;
        if (t.pnl > 0) acc[r].wins += 1;
        return acc;
      },
      {} as Record<string, { pnl: number; count: number; wins: number }>
    );

  const sortedStrategies = Object.entries(strategyStats).sort(
    (a, b) => b[1].pnl - a[1].pnl
  );

  // Generate SVG Equity Curve points
  const minEquity = Math.min(
    capitalSettings.initialCapital * 0.95,
    ...equityPoints.map((p) => p.balance)
  );
  const maxEquity = Math.max(
    capitalSettings.initialCapital * 1.05,
    ...equityPoints.map((p) => p.balance)
  );
  const equityRange = maxEquity - minEquity || 1;

  const svgWidth = 800;
  const svgHeight = 220;
  const paddingX = 40;
  const paddingY = 30;

  const pointsString = equityPoints
    .map((pt, idx) => {
      const x =
        paddingX +
        (idx / Math.max(1, equityPoints.length - 1)) * (svgWidth - paddingX * 2);
      const y =
        svgHeight -
        paddingY -
        ((pt.balance - minEquity) / equityRange) * (svgHeight - paddingY * 2);
      return `${x},${y}`;
    })
    .join(' ');

  // Gradient area points
  const firstPointX = paddingX;
  const lastPointX =
    paddingX + (svgWidth - paddingX * 2);
  const baselineY = svgHeight - paddingY;
  const areaString = `${firstPointX},${baselineY} ${pointsString} ${lastPointX},${baselineY}`;

  return (
    <div className="space-y-6">
      {/* Top Controls: Period Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
        <div>
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-400" />
            Dashboard Performa Portofolio & Pertumbuhan Modal
          </h2>
          <p className="text-xs text-slate-400">
            Analisis agregat perkembangan ekuitas dari waktu ke waktu (Harian, Mingguan, Bulanan)
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
          <button
            onClick={() => setPeriod('DAILY')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              period === 'DAILY'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Harian
          </button>
          <button
            onClick={() => setPeriod('WEEKLY')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              period === 'WEEKLY'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Mingguan
          </button>
          <button
            onClick={() => setPeriod('MONTHLY')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
              period === 'MONTHLY'
                ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Bulanan
          </button>
        </div>
      </div>

      {/* Empty State Banner if no trades */}
      {trades.length === 0 && (
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 text-center space-y-1">
          <p className="text-xs font-semibold text-slate-200">
            📊 Data Jurnal Belum Terisi
          </p>
          <p className="text-[11px] text-slate-400">
            Saldo saat ini mencerminkan modal awal Anda (${capitalSettings.initialCapital.toLocaleString()}). Grafik dan metrik harian/mingguan/bulanan akan terisi otomatis setelah Anda mencatat transaksi di menu Jurnal.
          </p>
        </div>
      )}

      {/* Equity Curve Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-800 gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-400">Grafik Pertumbuhan Ekuitas (Equity Curve)</span>
              <span className="text-[10px] bg-slate-800 text-slate-300 px-2 py-0.5 rounded-full font-mono">
                Modal Awal: ${capitalSettings.initialCapital.toLocaleString()}
              </span>
            </div>
            <div className="text-2xl font-black font-mono-numbers text-white mt-1">
              ${metrics.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
              <span
                className={`ml-2 text-sm font-bold ${
                  metrics.capitalGrowthPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                ({metrics.capitalGrowthPercent >= 0 ? '+' : ''}
                {metrics.capitalGrowthPercent.toFixed(2)}%)
              </span>
            </div>
          </div>

          {hoveredPoint && (
            <div className="bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl text-xs font-mono-numbers">
              <span className="text-slate-400 mr-2">{hoveredPoint.displayDate}:</span>
              <span className="font-bold text-white">${hoveredPoint.balance.toLocaleString()}</span>
              {hoveredPoint.pnl !== 0 && (
                <span
                  className={`ml-2 font-bold ${
                    hoveredPoint.pnl > 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  ({hoveredPoint.pnl > 0 ? '+' : ''}${hoveredPoint.pnl})
                </span>
              )}
            </div>
          )}
        </div>

        {/* Responsive SVG Chart */}
        <div className="relative w-full h-[220px] bg-slate-950/70 rounded-xl border border-slate-800/80 p-2 overflow-hidden">
          {/* Horizontal Grid lines */}
          <div className="absolute inset-x-8 top-1/4 border-b border-slate-800/40" />
          <div className="absolute inset-x-8 top-2/4 border-b border-slate-800/40" />
          <div className="absolute inset-x-8 top-3/4 border-b border-slate-800/40" />

          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            className="w-full h-full overflow-visible"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id="equityGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.3" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* Gradient Fill under curve */}
            <polygon points={areaString} fill="url(#equityGrad)" />

            {/* Line */}
            <polyline
              fill="none"
              stroke="#10b981"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={pointsString}
            />

            {/* Points */}
            {equityPoints.map((pt, idx) => {
              const x =
                paddingX +
                (idx / Math.max(1, equityPoints.length - 1)) *
                  (svgWidth - paddingX * 2);
              const y =
                svgHeight -
                paddingY -
                ((pt.balance - minEquity) / equityRange) *
                  (svgHeight - paddingY * 2);

              return (
                <circle
                  key={pt.id}
                  cx={x}
                  cy={y}
                  r={hoveredPoint?.id === pt.id ? 5 : 3.5}
                  className="cursor-pointer transition-all fill-slate-950 stroke-emerald-400 stroke-2 hover:fill-emerald-400"
                  onMouseEnter={() => setHoveredPoint(pt)}
                  onMouseLeave={() => setHoveredPoint(null)}
                />
              );
            })}
          </svg>
        </div>
      </div>

      {/* Period Grouping Breakdown & Calendar Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Period Performance List */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-emerald-400" />
              Rincian Performa {period === 'DAILY' ? 'Harian' : period === 'WEEKLY' ? 'Mingguan' : 'Bulanan'}
            </h3>
            <span className="text-xs text-slate-400">
              Total {periodData.length} Periode Aktif
            </span>
          </div>

          <div className="space-y-3">
            {periodData.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Belum ada transaksi tertutup untuk periode ini.
              </p>
            ) : (
              periodData.map((item) => {
                const isProfitable = item.pnl >= 0;
                return (
                  <div
                    key={item.periodKey}
                    className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800/80 hover:border-slate-700 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-200">
                          {item.label}
                        </span>
                        <span className="text-[10px] text-slate-400 bg-slate-900 px-2 py-0.5 rounded border border-slate-800">
                          {item.tradesCount} Trade ({item.wins}W - {item.losses}L)
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <span>
                          Win Rate:{' '}
                          <strong className="text-slate-200 font-mono-numbers">
                            {item.winRate}%
                          </strong>
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      {/* Visual bar */}
                      <div className="hidden md:block w-32 bg-slate-900 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            isProfitable ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                          style={{
                            width: `${Math.min(100, Math.max(15, Math.abs(item.pnl) / 10))}%`,
                          }}
                        />
                      </div>

                      <div className="text-right">
                        <div
                          className={`text-sm font-extrabold font-mono-numbers flex items-center justify-end ${
                            isProfitable ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isProfitable ? (
                            <ArrowUpRight className="w-4 h-4 mr-0.5" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4 mr-0.5" />
                          )}
                          {isProfitable ? '+' : ''}${item.pnl.toFixed(2)}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Col: Coin & Strategy Insights */}
        <div className="space-y-6">
          {/* Asset Breakdown (BTC vs SOL) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
              <PieChart className="w-4 h-4 text-cyan-400" />
              Performa per Koin (BTC vs SOL)
            </h3>

            <div className="space-y-3">
              {['BTC', 'SOL'].map((coinKey) => {
                const data = coinStats[coinKey] || { pnl: 0, count: 0, wins: 0, marginTotal: 0 };
                const wr = data.count > 0 ? (data.wins / data.count) * 100 : 0;
                return (
                  <div
                    key={coinKey}
                    className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                            coinKey === 'BTC'
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-gradient-to-tr from-cyan-400 to-purple-500 text-slate-950'
                          }`}
                        >
                          {coinKey === 'BTC' ? '₿' : '◎'}
                        </span>
                        <span className="text-xs font-bold text-slate-200">
                          {coinKey === 'BTC' ? 'Bitcoin (BTC)' : 'Solana (SOL)'}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold font-mono-numbers ${
                          data.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {data.pnl >= 0 ? '+' : ''}${data.pnl.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>{data.count} Transaksi</span>
                      <span>Win Rate: <strong className="text-slate-200 font-mono-numbers">{wr.toFixed(0)}%</strong></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Strategy Breakdown */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-4">
            <h3 className="text-sm font-bold text-white flex items-center gap-2 pb-2 border-b border-slate-800">
              <Award className="w-4 h-4 text-amber-400" />
              Efektivitas Alasan / Setup Trading
            </h3>

            <div className="space-y-2 text-xs">
              {sortedStrategies.slice(0, 5).map(([stratName, stat]) => {
                const wr = stat.count > 0 ? (stat.wins / stat.count) * 100 : 0;
                return (
                  <div
                    key={stratName}
                    className="p-2.5 rounded-lg bg-slate-950/60 border border-slate-800/80 flex items-center justify-between"
                  >
                    <div className="truncate max-w-[170px]">
                      <p className="font-semibold text-slate-200 truncate">{stratName}</p>
                      <p className="text-[10px] text-slate-500">{stat.count} trade • WR {wr.toFixed(0)}%</p>
                    </div>
                    <span
                      className={`font-bold font-mono-numbers ${
                        stat.pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {stat.pnl >= 0 ? '+' : ''}${stat.pnl.toFixed(1)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
