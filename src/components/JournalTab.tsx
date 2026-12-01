import React, { useState } from 'react';
import { Trade, CapitalSettings, JournalMetrics } from '../types';
import {
  Plus,
  Search,
  Filter,
  Download,
  Upload,
  RefreshCcw,
  Edit2,
  Trash2,
  CheckCircle,
  TrendingUp,
  TrendingDown,
  Clock,
  ArrowUpDown,
  DollarSign,
  Layers,
  Settings,
  Settings2,
  Check,
  BookOpen,
  FolderOpen,
  Sparkles,
  AlertTriangle,
  X,
} from 'lucide-react';

interface JournalTabProps {
  trades: Trade[];
  capitalSettings: CapitalSettings;
  metrics: JournalMetrics;
  onOpenTradeModal: () => void;
  onEditTrade: (trade: Trade) => void;
  onDeleteTrade: (id: string) => void;
  onUpdateCapital: (newCapital: number) => void;
  onResetSampleData: () => void;
  onClearAllTrades: () => void;
  onImportData: (importedTrades: Trade[], initialCapital?: number) => void;
  isSettingsOpen?: boolean;
  onOpenSettings?: () => void;
  onCloseSettings?: () => void;
}

export const JournalTab: React.FC<JournalTabProps> = ({
  trades,
  capitalSettings,
  metrics,
  onOpenTradeModal,
  onEditTrade,
  onDeleteTrade,
  onUpdateCapital,
  onResetSampleData,
  onClearAllTrades,
  onImportData,
  isSettingsOpen,
  onOpenSettings,
  onCloseSettings,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCoin, setFilterCoin] = useState<string>('ALL');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [isEditingCapital, setIsEditingCapital] = useState(false);
  const [tempCapital, setTempCapital] = useState(capitalSettings.initialCapital);

  // Journal Settings Modal state (fallback local state if not controlled)
  const [internalSettingsOpen, setInternalSettingsOpen] = useState(false);
  const showSettings = isSettingsOpen !== undefined ? isSettingsOpen : internalSettingsOpen;
  const openSettingsModal = () => {
    setSettingsCapitalInput(capitalSettings.initialCapital.toString());
    setConfirmResetHistory(false);
    setSettingsNotice(null);
    if (onOpenSettings) onOpenSettings();
    else setInternalSettingsOpen(true);
  };
  const closeSettingsModal = () => {
    setConfirmResetHistory(false);
    setSettingsNotice(null);
    if (onCloseSettings) onCloseSettings();
    else setInternalSettingsOpen(false);
  };

  const [settingsCapitalInput, setSettingsCapitalInput] = useState(
    capitalSettings.initialCapital.toString()
  );
  const [confirmResetHistory, setConfirmResetHistory] = useState(false);
  const [settingsNotice, setSettingsNotice] = useState<{
    type: 'success' | 'danger';
    message: string;
  } | null>(null);

  // Quick close modal state for open trades
  const [closingTrade, setClosingTrade] = useState<Trade | null>(null);
  const [closeExitPrice, setCloseExitPrice] = useState<number>(0);

  // Filtered trades
  const filteredTrades = trades.filter((t) => {
    if (filterCoin !== 'ALL' && t.coin !== filterCoin) return false;
    if (filterStatus !== 'ALL' && t.status !== filterStatus) return false;
    if (filterType !== 'ALL' && t.type !== filterType) return false;
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchReason = t.reason?.toLowerCase().includes(q);
      const matchFeedback = t.feedback?.toLowerCase().includes(q);
      const matchCoin = t.coin?.toLowerCase().includes(q);
      if (!matchReason && !matchFeedback && !matchCoin) return false;
    }
    return true;
  });

  const handleSaveCapital = () => {
    if (tempCapital > 0) {
      onUpdateCapital(tempCapital);
      setIsEditingCapital(false);
    }
  };

  const handleSaveSettingsCapital = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(settingsCapitalInput);
    if (!isNaN(parsed) && parsed >= 0) {
      onUpdateCapital(parsed);
      setTempCapital(parsed);
      setSettingsNotice({
        type: 'success',
        message: `Saldo modal berhasil diatur menjadi $${parsed.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
      });
    }
  };

  const handleConfirmResetHistory = () => {
    onClearAllTrades();
    setConfirmResetHistory(false);
    setSettingsNotice({
      type: 'danger',
      message: 'Seluruh history transaksi jurnal berhasil dihapus.',
    });
  };

  const handleExportJSON = () => {
    const data = {
      capitalSettings,
      trades,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `crypto-journal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.trades && Array.isArray(parsed.trades)) {
          onImportData(parsed.trades, parsed.capitalSettings?.initialCapital);
        } else if (Array.isArray(parsed)) {
          onImportData(parsed);
        }
      } catch (err) {
        alert('Format file JSON tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleQuickCloseConfirm = () => {
    if (!closingTrade || !closeExitPrice) return;
    const positionSize = closingTrade.margin * closingTrade.leverage;
    let diff = 0;
    if (closingTrade.type === 'LONG') {
      diff = (closeExitPrice - closingTrade.entryPrice) / closingTrade.entryPrice;
    } else {
      diff = (closingTrade.entryPrice - closeExitPrice) / closingTrade.entryPrice;
    }
    const netPnL = positionSize * diff - closingTrade.fee;
    const pnlPercent = (netPnL / closingTrade.margin) * 100;
    const newStatus = netPnL > 0 ? 'WIN' : netPnL < 0 ? 'LOSS' : 'BEP';

    const updated: Trade = {
      ...closingTrade,
      exitPrice: closeExitPrice,
      closeDate: new Date().toISOString(),
      status: newStatus,
      pnl: parseFloat(netPnL.toFixed(2)),
      pnlPercent: parseFloat(pnlPercent.toFixed(2)),
    };

    onEditTrade(updated);
    setClosingTrade(null);
  };

  return (
    <div className="space-y-6">
      {/* Portfolio Capital & Growth Banner */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Modal Awal & Saldo Sekarang */}
        <div className="md:col-span-2 bg-gradient-to-r from-slate-900 to-slate-950 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
            <div>
              <span className="text-xs font-semibold text-slate-400">Status Portofolio Modal</span>
              <div className="flex items-baseline gap-3 mt-1">
                <span className="text-3xl font-extrabold font-mono-numbers text-white">
                  ${metrics.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-0.5 ${
                    metrics.capitalGrowthPercent >= 0
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                      : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                  }`}
                >
                  {metrics.capitalGrowthPercent >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {metrics.capitalGrowthPercent >= 0 ? '+' : ''}
                  {metrics.capitalGrowthPercent.toFixed(2)}%
                </span>
              </div>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-400">Modal Awal:</span>
              {isEditingCapital ? (
                <div className="flex items-center gap-1 mt-1">
                  <input
                    type="number"
                    value={tempCapital}
                    onChange={(e) => setTempCapital(parseFloat(e.target.value) || 0)}
                    className="w-24 bg-slate-950 border border-emerald-500 rounded px-2 py-1 text-xs font-mono-numbers text-white"
                  />
                  <button
                    onClick={handleSaveCapital}
                    className="p-1 bg-emerald-500 text-slate-950 rounded hover:bg-emerald-400 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-1 mt-1">
                  <span className="text-xs font-bold font-mono-numbers text-slate-300">
                    ${capitalSettings.initialCapital.toLocaleString()}
                  </span>
                  <button
                    onClick={() => {
                      setTempCapital(capitalSettings.initialCapital);
                      setIsEditingCapital(true);
                    }}
                    className="text-slate-500 hover:text-slate-300 p-0.5 cursor-pointer"
                    title="Ubah modal awal"
                  >
                    <Settings2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 text-xs">
            <div>
              <span className="text-slate-400 text-[11px]">Net PnL Tercatat:</span>
              <p
                className={`font-bold font-mono-numbers mt-0.5 ${
                  metrics.totalNetPnL >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {metrics.totalNetPnL >= 0 ? '+' : ''}${metrics.totalNetPnL.toLocaleString()}
              </p>
            </div>
            <div>
              <span className="text-slate-400 text-[11px]">Profit Factor:</span>
              <p className="font-bold font-mono-numbers text-cyan-400 mt-0.5">
                {metrics.profitFactor.toFixed(2)}
              </p>
            </div>
            <div>
              <span className="text-slate-400 text-[11px]">Max Drawdown:</span>
              <p className="font-bold font-mono-numbers text-rose-400 mt-0.5">
                -{metrics.maxDrawdownPercent.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>

        {/* Win Rate & Trades Count */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Rasio Kemenangan (Win Rate)</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold font-mono-numbers text-emerald-400">
                {metrics.winRate.toFixed(1)}%
              </span>
              <span className="text-xs text-slate-400">
                ({metrics.winCount}W / {metrics.lossCount}L)
              </span>
            </div>
          </div>

          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden flex mt-3 border border-slate-800">
            <div
              className="bg-emerald-500 h-full transition-all"
              style={{ width: `${metrics.winRate}%` }}
            />
            <div
              className="bg-rose-500 h-full transition-all"
              style={{ width: `${100 - metrics.winRate}%` }}
            />
          </div>

          <div className="flex justify-between text-[11px] text-slate-400 mt-3 pt-2 border-t border-slate-800/80">
            <span>Rata-rata Menang: <strong className="text-emerald-400 font-mono-numbers">+${metrics.avgWin.toFixed(0)}</strong></span>
            <span>Rata-rata Kalah: <strong className="text-rose-400 font-mono-numbers">-${metrics.avgLoss.toFixed(0)}</strong></span>
          </div>
        </div>

        {/* Posisi & Quick Action */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl flex flex-col justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400">Total Transaksi Jurnal</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold font-mono-numbers text-white">
                {metrics.totalTrades}
              </span>
              <span className="text-xs text-cyan-400 font-medium">
                ({metrics.openTrades} Posisi Open)
              </span>
            </div>
          </div>

          <button
            onClick={onOpenTradeModal}
            className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold text-xs py-3 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer mt-3"
          >
            <Plus className="w-4 h-4 stroke-[3]" />
            Catat Transaksi Manual
          </button>
        </div>
      </div>

      {/* Filter and Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-slate-900/80 border border-slate-800 p-4 rounded-2xl">
        {/* Search */}
        <div className="flex items-center gap-2 flex-1 max-w-md">
          <div className="relative w-full">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              placeholder="Cari alasan, strategi, koin, atau feedback..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
          </div>
        </div>

        {/* Filter Dropdowns & Utilities */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Coin */}
          <select
            value={filterCoin}
            onChange={(e) => setFilterCoin(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs font-semibold rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Semua Koin</option>
            <option value="BTC">Bitcoin (BTC)</option>
            <option value="SOL">Solana (SOL)</option>
          </select>

          {/* Status */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs font-semibold rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Semua Status</option>
            <option value="OPEN">🔵 Open</option>
            <option value="WIN">🟢 Win</option>
            <option value="LOSS">🔴 Loss</option>
            <option value="BEP">⚪ BEP</option>
          </select>

          {/* Type */}
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-xs font-semibold rounded-xl px-3 py-2 text-slate-300 focus:outline-none focus:border-emerald-500"
          >
            <option value="ALL">Semua Posisi</option>
            <option value="LONG">Long</option>
            <option value="SHORT">Short</option>
          </select>

          {/* Backup / Export / Import / Sample / Clear */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800">
            {trades.length === 0 ? (
              <button
                onClick={onResetSampleData}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition-all cursor-pointer"
                title="Muat contoh data simulasi"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Muat Contoh Data</span>
              </button>
            ) : (
              <button
                onClick={() => {
                  if (confirm('Kosongkan semua catatan jurnal trading?')) {
                    onClearAllTrades();
                  }
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-950 hover:bg-rose-500/10 text-slate-400 hover:text-rose-400 border border-slate-800 text-xs transition-colors cursor-pointer"
                title="Kosongkan seluruh data jurnal"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Kosongkan</span>
              </button>
            )}

            <button
              onClick={handleExportJSON}
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors cursor-pointer"
              title="Ekspor Jurnal ke JSON"
            >
              <Download className="w-3.5 h-3.5" />
            </button>

            <label
              className="p-2 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-slate-200 border border-slate-800 transition-colors cursor-pointer"
              title="Impor Backup JSON"
            >
              <Upload className="w-3.5 h-3.5" />
              <input type="file" accept=".json" onChange={handleFileInput} className="hidden" />
            </label>

            <button
              onClick={openSettingsModal}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 hover:bg-slate-800 text-slate-200 hover:text-emerald-400 border border-slate-700 hover:border-emerald-500/40 text-xs font-semibold transition-all cursor-pointer ml-1"
              title="Pengaturan Saldo & Reset History Jurnal"
            >
              <Settings className="w-3.5 h-3.5 text-emerald-400" />
              <span>Setting</span>
            </button>
          </div>
        </div>
      </div>

      {/* Trades Table & Empty State */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        {trades.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-center text-slate-400">
              <BookOpen className="w-7 h-7" />
            </div>
            <div className="max-w-md mx-auto space-y-1">
              <h3 className="text-base font-bold text-white">
                Data Jurnal Belum Terisi (Kosong)
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Anda belum mencatat transaksi trading apa pun. Mulai catat transaksi pertama Anda secara manual melalui form, atau muat data contoh simulasi jika ingin melihat preview analisa.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                onClick={onOpenTradeModal}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                Catat Transaksi Pertama
              </button>
              <button
                onClick={onResetSampleData}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs border border-slate-700 transition-all cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Muat Contoh Data Simulasi
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-4">Koin & Tipe</th>
                  <th className="py-3 px-4">Tanggal Buka</th>
                  <th className="py-3 px-4">Harga Entry / Exit</th>
                  <th className="py-3 px-4">SL / TP (R:R)</th>
                  <th className="py-3 px-4">Margin & Lev</th>
                  <th className="py-3 px-4">Hasil PnL</th>
                  <th className="py-3 px-4">Alasan & Setup</th>
                  <th className="py-3 px-4">Feedback / Psikologi</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 font-medium">
                {filteredTrades.length === 0 ? (
                  <tr>
                    <td colSpan={10} className="py-12 text-center text-slate-500">
                      Tidak ada transaksi yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredTrades.map((trade) => {
                    const dateStr = new Date(trade.openDate).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                    });
                    const timeStr = new Date(trade.openDate).toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <tr
                        key={trade.id}
                        className="hover:bg-slate-800/40 transition-colors group"
                      >
                        {/* Coin & Type */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs ${
                                trade.coin === 'BTC'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-gradient-to-tr from-cyan-400 to-purple-500 text-slate-950'
                              }`}
                            >
                              {trade.coin === 'BTC' ? '₿' : '◎'}
                            </span>
                            <div>
                              <span className="font-bold text-slate-100">{trade.coin}</span>
                              <span
                                className={`ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                  trade.type === 'LONG'
                                    ? 'bg-emerald-500/20 text-emerald-400'
                                    : 'bg-rose-500/20 text-rose-400'
                                }`}
                              >
                                {trade.type}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Date */}
                        <td className="py-3 px-4 whitespace-nowrap text-slate-400 text-[11px]">
                          <div>{dateStr}</div>
                          <div className="text-[10px] text-slate-500">{timeStr}</div>
                        </td>

                        {/* Entry & Exit */}
                        <td className="py-3 px-4 whitespace-nowrap font-mono-numbers">
                          <div className="text-slate-100 font-bold">
                            ${trade.entryPrice.toLocaleString()}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {trade.exitPrice ? `$${trade.exitPrice.toLocaleString()}` : <span className="text-slate-500">-</span>}
                          </div>
                        </td>

                        {/* SL / TP (R:R) */}
                        <td className="py-3 px-4 whitespace-nowrap font-mono-numbers">
                          {trade.stopLoss > 0 || trade.takeProfit > 0 ? (
                            <>
                              <div className="flex items-center gap-1.5 text-[11px]">
                                <span className="text-rose-400">${trade.stopLoss.toLocaleString()}</span>
                                <span className="text-slate-600">/</span>
                                <span className="text-emerald-400">${trade.takeProfit.toLocaleString()}</span>
                              </div>
                              {trade.riskReward > 0 && (
                                <div className="text-[10px] text-cyan-400 font-bold mt-0.5">
                                  1:{trade.riskReward}
                                </div>
                              )}
                            </>
                          ) : (
                            <span className="text-slate-600">-</span>
                          )}
                        </td>

                        {/* Margin & Leverage */}
                        <td className="py-3 px-4 whitespace-nowrap font-mono-numbers text-slate-300">
                          <div>${trade.margin.toLocaleString()}</div>
                          <div className="text-[10px] text-slate-500">
                            {trade.coinAmount ? `${trade.coinAmount} ${trade.coin} • ` : ''}
                            {trade.leverage}x
                          </div>
                        </td>

                        {/* PnL */}
                        <td className="py-3 px-4 whitespace-nowrap font-mono-numbers font-bold">
                          {trade.status === 'OPEN' ? (
                            <span className="text-cyan-400 text-[11px] bg-cyan-500/10 px-2 py-0.5 rounded border border-cyan-500/20">
                              Berjalan
                            </span>
                          ) : (
                            <div
                              className={
                                trade.pnl > 0
                                  ? 'text-emerald-400'
                                  : trade.pnl < 0
                                  ? 'text-rose-400'
                                  : 'text-slate-400'
                              }
                            >
                              <div>
                                {trade.pnl > 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                              </div>
                              <div className="text-[10px]">
                                {trade.pnlPercent > 0 ? '+' : ''}
                                {trade.pnlPercent.toFixed(1)}%
                              </div>
                            </div>
                          )}
                        </td>

                        {/* Alasan & Setup */}
                        <td className="py-3 px-4 max-w-xs">
                          <span className="inline-block bg-slate-950 px-2 py-1 rounded text-slate-200 border border-slate-800 text-[11px] truncate max-w-[200px]" title={trade.reason}>
                            {trade.reason}
                          </span>
                        </td>

                        {/* Feedback / Psikologi */}
                        <td className="py-3 px-4 max-w-xs">
                          <p className="text-[11px] text-slate-400 truncate max-w-[190px]" title={trade.feedback}>
                            {trade.feedback || <span className="text-slate-600 italic">Tidak ada catatan</span>}
                          </p>
                        </td>

                        {/* Status */}
                        <td className="py-3 px-4 whitespace-nowrap text-center">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                              trade.status === 'WIN'
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : trade.status === 'LOSS'
                                ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                                : trade.status === 'BEP'
                                ? 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                                : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse'
                            }`}
                          >
                            {trade.status}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 whitespace-nowrap text-right">
                          <div className="flex items-center justify-end gap-1">
                            {trade.status === 'OPEN' && (
                              <button
                                onClick={() => {
                                  setClosingTrade(trade);
                                  setCloseExitPrice(trade.entryPrice);
                                }}
                                className="px-2 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 text-[10px] font-bold border border-cyan-500/30 transition-colors mr-1 cursor-pointer"
                                title="Tutup posisi sekarang"
                              >
                                Tutup Posisi
                              </button>
                            )}
                            <button
                              onClick={() => onEditTrade(trade)}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Edit transaksi"
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => {
                                if (confirm('Yakin ingin menghapus catatan trade ini?')) {
                                  onDeleteTrade(trade.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                              title="Hapus transaksi"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Close Modal */}
      {closingTrade && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-2xl space-y-4">
            <h4 className="text-sm font-bold text-white">
              Tutup Posisi {closingTrade.coin} ({closingTrade.type})
            </h4>
            <p className="text-xs text-slate-400">
              Entry: ${closingTrade.entryPrice} • Margin: ${closingTrade.margin} ({closingTrade.leverage}x)
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Harga Exit Aktual ($)
              </label>
              <input
                type="number"
                step="any"
                value={closeExitPrice}
                onChange={(e) => setCloseExitPrice(parseFloat(e.target.value) || 0)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm font-mono-numbers text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setClosingTrade(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-400 hover:bg-slate-800 cursor-pointer"
              >
                Batal
              </button>
              <button
                onClick={handleQuickCloseConfirm}
                className="px-4 py-1.5 rounded-lg text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
              >
                Konfirmasi Tutup Posisi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Journal Settings Modal: 1. Setting Saldo & 2. Reset History Jurnal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Setting Jurnal Trading</h3>
                  <p className="text-[11px] text-slate-400">
                    Kelola saldo portofolio dan reset history jurnal
                  </p>
                </div>
              </div>
              <button
                onClick={closeSettingsModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {settingsNotice && (
                <div
                  className={`p-3 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                    settingsNotice.type === 'success'
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                  }`}
                >
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{settingsNotice.message}</span>
                </div>
              )}

              {/* 1. Setting Saldo */}
              <form onSubmit={handleSaveSettingsCapital} className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <DollarSign className="w-4 h-4 text-emerald-400" />
                    1. Setting Saldo Modal (USD)
                  </label>
                  <span className="text-[11px] text-slate-400 font-mono-numbers">
                    Saldo Saat Ini:{' '}
                    <strong className="text-emerald-400">
                      ${metrics.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </strong>
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-bold">
                      $
                    </span>
                    <input
                      type="number"
                      step="any"
                      min="0"
                      required
                      value={settingsCapitalInput}
                      onChange={(e) => setSettingsCapitalInput(e.target.value)}
                      placeholder="Masukkan jumlah saldo awal..."
                      className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl pl-7 pr-3 py-2.5 text-sm font-mono-numbers font-bold text-white focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer shrink-0"
                  >
                    Simpan Saldo
                  </button>
                </div>

                {/* Preset Saldo */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {[500, 1000, 5000, 10000, 25000].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setSettingsCapitalInput(preset.toString())}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono-numbers font-semibold border transition-all cursor-pointer ${
                        parseFloat(settingsCapitalInput) === preset
                          ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ${preset.toLocaleString()}
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Saldo portofolio dihitung otomatis dari Saldo Modal ditambah akumulasi Net PnL transaksi ({metrics.totalNetPnL >= 0 ? '+' : ''}${metrics.totalNetPnL.toFixed(2)}).
                </p>
              </form>

              <div className="border-t border-slate-800" />

              {/* 2. Reset History Jurnal */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                    <RefreshCcw className="w-4 h-4 text-rose-400" />
                    2. Reset History Jurnal
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono-numbers">
                    {trades.length} transaksi tercatat
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Menghapus seluruh catatan transaksi trading, statistik kemenangan, dan riwayat PnL secara permanen. Saldo modal Anda tetap tersimpan.
                </p>

                {!confirmResetHistory ? (
                  <button
                    type="button"
                    disabled={trades.length === 0}
                    onClick={() => setConfirmResetHistory(true)}
                    className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <Trash2 className="w-4 h-4" />
                    {trades.length === 0
                      ? 'History Jurnal Sudah Kosong'
                      : 'Reset & Hapus Semua History Jurnal'}
                  </button>
                ) : (
                  <div className="p-3.5 rounded-xl bg-rose-950/30 border border-rose-500/40 space-y-3">
                    <div className="flex items-start gap-2 text-xs text-rose-200">
                      <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>
                        Yakin ingin menghapus <strong>{trades.length} history transaksi</strong>? Tindakan ini tidak dapat dibatalkan.
                      </span>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmResetHistory(false)}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmResetHistory}
                        className="px-4 py-1.5 rounded-lg text-xs font-bold bg-rose-500 hover:bg-rose-400 text-white shadow-lg shadow-rose-500/20 transition-all cursor-pointer"
                      >
                        Ya, Hapus Semua
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-3 bg-slate-950/60 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={closeSettingsModal}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
