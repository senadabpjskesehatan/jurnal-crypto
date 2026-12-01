import React, { useState, useEffect } from 'react';
import { TradingViewChart } from './TradingViewChart';
import { TradingViewTechnicalGauge } from './TradingViewTechnicalGauge';
import { MarketTicker } from '../types';
import {
  TrendingUp,
  TrendingDown,
  Activity,
  Layers,
  Zap,
  ShieldAlert,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Clock,
  Sparkles,
  Sliders,
  X,
  RotateCcw,
  Monitor,
  Columns,
  Check,
  RefreshCw,
} from 'lucide-react';

interface TechnicalAnalysisTabProps {
  marketData: MarketTicker[];
  isLoadingMarket?: boolean;
  isWsLive?: boolean;
  onRefreshMarketData?: () => void;
  onOpenTradeModalForCoin: (coin: 'BTC' | 'SOL', currentPrice: number) => void;
  chartHeight: number;
  onChartHeightChange: (newHeight: number) => void;
  isFullWidth: boolean;
  onFullWidthChange: (val: boolean) => void;
}

const HEIGHT_PRESETS = [
  { label: 'Kompak', value: 460, desc: 'Layar laptop kecil' },
  { label: 'Standar', value: 600, desc: 'Proporsi seimbang' },
  { label: 'Luas', value: 720, desc: 'Analisa multi-indikator' },
  { label: 'Bioskop', value: 880, desc: 'Trading desk maksimal' },
];

export const TechnicalAnalysisTab: React.FC<TechnicalAnalysisTabProps> = ({
  marketData,
  isLoadingMarket = false,
  isWsLive = false,
  onRefreshMarketData,
  onOpenTradeModalForCoin,
  chartHeight,
  onChartHeightChange,
  isFullWidth,
  onFullWidthChange,
}) => {
  const [activeCoin, setActiveCoin] = useState<'BTC' | 'SOL'>('BTC');
  const [chartInterval, setChartInterval] = useState<string>('60'); // 1h default
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);

  // Directly pass through height change to persistent store
  const handleHeightChange = (newHeight: number) => {
    onChartHeightChange(newHeight);
  };

  const handleFullWidthToggle = (val: boolean) => {
    onFullWidthChange(val);
  };

  const btcTicker = marketData.find((m) => m.coin === 'BTC');
  const solTicker = marketData.find((m) => m.coin === 'SOL');
  const currentTicker = marketData.find((m) => m.coin === activeCoin);

  const isPositive = (currentTicker?.priceChangePercent ?? 0) >= 0;
  const price = currentTicker?.lastPrice ?? 0;

  // Calculate dynamic Pivot, Support & Resistance levels for reference
  const high = currentTicker?.highPrice || price * 1.02;
  const low = currentTicker?.lowPrice || price * 0.98;
  const pivot = price > 0 ? (high + low + price) / 3 : 0;
  const r1 = price > 0 ? 2 * pivot - low : 0;
  const s1 = price > 0 ? 2 * pivot - high : 0;
  const r2 = price > 0 ? pivot + (high - low) : 0;
  const s2 = price > 0 ? pivot - (high - low) : 0;

  const formattedUpdatedTime = currentTicker?.updatedAt
    ? new Date(currentTicker.updatedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : null;

  return (
    <div className="space-y-6">
      {/* Top Asset Selector & Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl backdrop-blur-md">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex p-1 bg-slate-950 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveCoin('BTC')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold text-sm transition-all cursor-pointer ${
                activeCoin === 'BTC'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30 shadow-lg shadow-amber-500/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs shrink-0">
                ₿
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span>BTC/USDT Futures</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  MEXC
                </span>
              </span>
              {btcTicker && (
                <span className="font-mono-numbers text-xs font-bold text-slate-100 bg-slate-900/90 px-2 py-0.5 rounded-md border border-slate-800">
                  ${btcTicker.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveCoin('SOL')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg font-semibold text-sm transition-all cursor-pointer ${
                activeCoin === 'SOL'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30 shadow-lg shadow-purple-500/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-500 text-slate-950 font-bold flex items-center justify-center text-xs shrink-0">
                ◎
              </span>
              <span className="flex items-center gap-1.5 whitespace-nowrap">
                <span>SOL/USDT Futures</span>
                <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  MEXC
                </span>
              </span>
              {solTicker && (
                <span className="font-mono-numbers text-xs font-bold text-slate-100 bg-slate-900/90 px-2 py-0.5 rounded-md border border-slate-800">
                  ${solTicker.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              )}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2 pl-1">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <div className="flex flex-col">
              <span className="text-xs text-slate-300 font-medium leading-tight">
                {isWsLive ? 'Real-Time Stream' : 'Live Market Feed'}
              </span>
              {formattedUpdatedTime && (
                <span className="text-[10px] text-slate-500 font-mono-numbers leading-tight">
                  Update {formattedUpdatedTime}
                </span>
              )}
            </div>
            {onRefreshMarketData && (
              <button
                type="button"
                onClick={onRefreshMarketData}
                title="Segarkan harga real-time"
                className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingMarket ? 'animate-spin text-emerald-400' : ''}`} />
              </button>
            )}
          </div>
        </div>

        {/* Live Asset Stats & Fast Action */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="text-right min-w-[140px]">
            {currentTicker ? (
              <>
                <div className="text-2xl font-bold font-mono-numbers text-white tracking-tight">
                  ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div
                  className={`flex items-center justify-end text-xs font-semibold font-mono-numbers ${
                    isPositive ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {isPositive ? <TrendingUp className="w-3.5 h-3.5 mr-1" /> : <TrendingDown className="w-3.5 h-3.5 mr-1" />}
                  {isPositive ? '+' : ''}
                  {currentTicker.priceChangePercent.toFixed(2)}% (
                  {isPositive ? '+' : ''}
                  ${currentTicker.priceChange.toFixed(2)})
                </div>
              </>
            ) : (
              <div className="flex items-center justify-end gap-2 text-sm text-slate-400 py-1">
                <RefreshCw className="w-4 h-4 animate-spin text-emerald-400" />
                <span>Memuat harga...</span>
              </div>
            )}
          </div>

          <button
            onClick={() => onOpenTradeModalForCoin(activeCoin, price)}
            className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-sm px-4 py-2.5 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
          >
            <Zap className="w-4 h-4 fill-slate-950" />
            Catat Setup ke Jurnal
          </button>
        </div>
      </div>

      {/* Main Grid: Chart + Technical Gauge */}
      <div className={`grid gap-6 ${isFullWidth ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-3'}`}>
        {/* Left Column (or Full Width): Interactive TradingView Chart */}
        <div className={`${isFullWidth ? 'col-span-1' : 'lg:col-span-2'} space-y-4`}>
          {/* Chart Toolbar with Timeframe & SETTING UKURAN GRAFIK */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 px-4 py-2.5 rounded-xl">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <Activity className="w-4 h-4 text-emerald-400" />
              <span className="font-semibold">Grafik Interaktif TradingView</span>
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">MEXC Futures: {activeCoin}/USDT.P</span>
            </div>

            <div className="flex items-center gap-2">
              {/* Timeframe Selector */}
              <div className="flex items-center gap-1 bg-slate-950 p-0.5 rounded-lg border border-slate-800 text-xs">
                {[
                  { label: '15m', val: '15' },
                  { label: '1H', val: '60' },
                  { label: '4H', val: '240' },
                  { label: '1D', val: 'D' },
                ].map((tf) => (
                  <button
                    key={tf.val}
                    onClick={() => setChartInterval(tf.val)}
                    className={`px-2.5 py-1 rounded font-medium transition-all cursor-pointer ${
                      chartInterval === tf.val
                        ? 'bg-slate-800 text-emerald-400 shadow'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {tf.label}
                  </button>
                ))}
              </div>

              {/* SETTING UKURAN GRAFIK BUTTON */}
              <button
                onClick={() => setShowSettingsModal(true)}
                className="flex items-center gap-1.5 px-3 py-1 bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-emerald-400 rounded-lg border border-slate-800 hover:border-slate-700 text-xs font-semibold transition-all cursor-pointer"
                title="Atur tinggi dan besaran tampilan grafik"
              >
                <Sliders className="w-3.5 h-3.5 text-emerald-400" />
                <span>Ukuran Grafik ({chartHeight}px)</span>
              </button>

              {/* Full Width Layout Toggle Button */}
              <button
                onClick={() => handleFullWidthToggle(!isFullWidth)}
                className={`p-1.5 rounded-lg border text-xs transition-all cursor-pointer ${
                  isFullWidth
                    ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-slate-200'
                }`}
                title={isFullWidth ? 'Kembali ke Tata Letak Kolom' : 'Perluas Grafik 100% Layar'}
              >
                {isFullWidth ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Dynamic Height TradingView Chart with Drag Resizer Handle */}
          <TradingViewChart
            symbol={activeCoin === 'BTC' ? 'BTCUSDT.P' : 'SOLUSDT.P'}
            interval={chartInterval}
            height={chartHeight}
            onHeightChange={handleHeightChange}
          />

          {/* Quick Technical Summary Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 font-medium">24h Tertinggi</span>
              <p className="text-sm font-bold font-mono-numbers text-slate-100 mt-0.5">
                {currentTicker ? `$${currentTicker.highPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '--'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 font-medium">24h Terendah</span>
              <p className="text-sm font-bold font-mono-numbers text-slate-100 mt-0.5">
                {currentTicker ? `$${currentTicker.lowPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '--'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 font-medium">24h Volume ({activeCoin})</span>
              <p className="text-sm font-bold font-mono-numbers text-slate-100 mt-0.5">
                {currentTicker ? currentTicker.volume.toLocaleString(undefined, { maximumFractionDigits: 1 }) : '--'}
              </p>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/50 border border-slate-800/80">
              <span className="text-[11px] text-slate-400 font-medium">Pivot Point (PP)</span>
              <p className="text-sm font-bold font-mono-numbers text-amber-400 mt-0.5">
                {pivot > 0 ? `$${pivot.toFixed(2)}` : '--'}
              </p>
            </div>
          </div>
        </div>

        {/* Right Column (or Bottom in Full Width): TradingView Technical Analysis Gauge & Key Levels */}
        <div className={`space-y-6 ${isFullWidth ? 'grid grid-cols-1 md:grid-cols-2 gap-6 space-y-0 pt-2' : ''}`}>
          <TradingViewTechnicalGauge
            symbol={activeCoin === 'BTC' ? 'BTCUSDT.P' : 'SOLUSDT.P'}
          />

          {/* Key Support & Resistance Levels Card */}
          <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-400" />
                <span className="text-xs font-bold text-slate-200 tracking-wide uppercase">
                  Zona Support & Resistance Kunci
                </span>
              </div>
              <span className="text-[10px] text-slate-400 font-mono">Formula Klasik</span>
            </div>

            <div className="space-y-2 text-xs font-mono-numbers">
              <div className="flex items-center justify-between p-2 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-300">
                <span className="font-semibold text-rose-400">Resistance 2 (R2)</span>
                <span className="font-bold">{r2 > 0 ? `$${r2.toFixed(2)}` : '--'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-rose-500/5 border border-rose-500/10 text-rose-200">
                <span className="font-semibold text-rose-300">Resistance 1 (R1)</span>
                <span className="font-bold">{r1 > 0 ? `$${r1.toFixed(2)}` : '--'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300">
                <span className="font-semibold text-amber-400">Pivot Central (P)</span>
                <span className="font-bold">{pivot > 0 ? `$${pivot.toFixed(2)}` : '--'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-500/5 border border-emerald-500/10 text-emerald-200">
                <span className="font-semibold text-emerald-300">Support 1 (S1)</span>
                <span className="font-bold">{s1 > 0 ? `$${s1.toFixed(2)}` : '--'}</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-300">
                <span className="font-semibold text-emerald-400">Support 2 (S2)</span>
                <span className="font-bold">{s2 > 0 ? `$${s2.toFixed(2)}` : '--'}</span>
              </div>
            </div>

            <div className="pt-2">
              <div className="p-3 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-slate-400 space-y-1">
                <p className="flex items-center gap-1.5 font-semibold text-slate-300">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                  Tips Setup Teknikal:
                </p>
                <p>
                  Jika harga menembus R1 dengan volume tinggi, pantau peluang retest untuk posisi Long menuju R2. Jika ditolak di R1 dengan candlestick bearish, pertimbangkan pullback ke Pivot Central.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* POPUP MODAL: PENGATURAN UKURAN GRAFIK */}
      {showSettingsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl p-6 space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl">
                  <Sliders className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Pengaturan Ukuran Grafik TradingView
                  </h3>
                  <p className="text-xs text-slate-400">
                    Sesuaikan tinggi dan tata letak kanvas analisis teknikal
                  </p>
                </div>
              </div>
              <button
                onClick={() => setShowSettingsModal(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Current Dimension Indicator */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between">
              <span className="text-xs text-slate-400">Tinggi Grafik Saat Ini:</span>
              <span className="text-base font-extrabold font-mono-numbers text-emerald-400">
                {chartHeight} px
              </span>
            </div>

            {/* Height Presets Buttons */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                Pilihan Preset Cepat
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {HEIGHT_PRESETS.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    onClick={() => handleHeightChange(preset.value)}
                    className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      chartHeight === preset.value
                        ? 'bg-emerald-500/20 border-emerald-500 text-white shadow-md shadow-emerald-500/10'
                        : 'bg-slate-950/70 border-slate-800 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-100">{preset.label}</span>
                      {chartHeight === preset.value && (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      )}
                    </div>
                    <div className="text-[11px] font-mono-numbers text-emerald-400 font-semibold mt-0.5">
                      {preset.value}px
                    </div>
                    <div className="text-[10px] text-slate-500 mt-1 truncate">
                      {preset.desc}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Slider */}
            <div className="space-y-2 pt-1">
              <div className="flex justify-between items-center text-xs">
                <label className="font-semibold text-slate-300">
                  Slider Ukuran Kustom (400px - 1100px)
                </label>
                <span className="font-mono-numbers text-slate-400">{chartHeight} px</span>
              </div>
              <input
                type="range"
                min="400"
                max="1100"
                step="20"
                value={chartHeight}
                onChange={(e) => handleHeightChange(parseInt(e.target.value, 10))}
                className="w-full accent-emerald-500 h-2 bg-slate-950 rounded-lg cursor-pointer"
              />
              <div className="flex justify-between text-[10px] text-slate-500 font-mono-numbers">
                <span>400px (Kecil)</span>
                <span>750px</span>
                <span>1100px (Maksimal)</span>
              </div>
            </div>

            {/* Layout Mode */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              <label className="block text-xs font-semibold text-slate-300">
                Mode Tata Letak Layar
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleFullWidthToggle(false)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    !isFullWidth
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Columns className="w-4 h-4" />
                  <div className="text-left">
                    <div>Tata Letak Kolom</div>
                    <div className="text-[10px] font-normal text-slate-500">Grafik & Indikator berdampingan</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleFullWidthToggle(true)}
                  className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                    isFullWidth
                      ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Monitor className="w-4 h-4" />
                  <div className="text-left">
                    <div>Layar Lebar Penuh</div>
                    <div className="text-[10px] font-normal text-slate-500">Grafik 100% mendominasi layar</div>
                  </div>
                </button>
              </div>
            </div>

            {/* Footer Notice & Save Button */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800">
              <span className="text-[11px] text-slate-400">
                Ukuran terakhir (<strong className="text-emerald-400 font-mono-numbers">{chartHeight}px</strong>) akan selalu menjadi tampilan terakhir secara permanen.
              </span>

              <button
                type="button"
                onClick={() => setShowSettingsModal(false)}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer whitespace-nowrap"
              >
                Tutup & Terapkan ({chartHeight}px)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
