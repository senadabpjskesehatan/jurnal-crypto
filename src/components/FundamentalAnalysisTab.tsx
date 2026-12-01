import React, { useState } from 'react';
import { NewsArticle, AiFundamentalReport } from '../types';
import {
  Newspaper,
  TrendingUp,
  TrendingDown,
  Sparkles,
  ExternalLink,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  Globe,
  Zap,
  Filter,
  CheckCircle2,
} from 'lucide-react';

interface FundamentalAnalysisTabProps {
  news: NewsArticle[];
  fundamentalReport: AiFundamentalReport | null;
  isLoadingNews: boolean;
  isLoadingAi: boolean;
  onRefreshNews: () => void;
  onGenerateAiReport: () => void;
  onOpenTradeModalWithReason: (coin: 'BTC' | 'SOL', reason: string) => void;
}

export const FundamentalAnalysisTab: React.FC<FundamentalAnalysisTabProps> = ({
  news,
  fundamentalReport,
  isLoadingNews,
  isLoadingAi,
  onRefreshNews,
  onGenerateAiReport,
  onOpenTradeModalWithReason,
}) => {
  const [filterCoin, setFilterCoin] = useState<'ALL' | 'BTC' | 'SOL'>('ALL');

  const filteredNews =
    filterCoin === 'ALL'
      ? news
      : news.filter((n) => n.coin === filterCoin || n.coin === 'MARKET');

  const getSentimentBadge = (sentiment: string) => {
    switch (sentiment) {
      case 'BULLISH':
      case 'VERY_BULLISH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
            <TrendingUp className="w-3 h-3" /> Bullish
          </span>
        );
      case 'BEARISH':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-rose-500/15 text-rose-400 border border-rose-500/30">
            <TrendingDown className="w-3 h-3" /> Bearish
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-500/15 text-slate-300 border border-slate-500/30">
            Netral
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Banner & AI Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
              <Newspaper className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                Analisis Fundamental & Berita Terkini
                <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-500/30 uppercase tracking-wide">
                  AI Powered
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                Memantau katalis makro, arus modal ETF, dan sentimen on-chain untuk Bitcoin (BTC) & Solana (SOL).
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={onRefreshNews}
            disabled={isLoadingNews}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-xs font-semibold text-slate-200 border border-slate-700 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingNews ? 'animate-spin text-indigo-400' : ''}`} />
            Perbarui Berita
          </button>

          <button
            onClick={onGenerateAiReport}
            disabled={isLoadingAi}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-bold text-xs shadow-lg shadow-indigo-500/25 active:scale-95 transition-all cursor-pointer disabled:opacity-50"
          >
            <Sparkles className={`w-3.5 h-3.5 ${isLoadingAi ? 'animate-spin' : ''}`} />
            {isLoadingAi ? 'Menganalisis Berita...' : 'Analisis AI Sentimen'}
          </button>
        </div>
      </div>

      {/* AI Fundamental Report Card */}
      {fundamentalReport && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-800 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-lg">
                {fundamentalReport.score}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-slate-400">Skor Sentimen Pasar Total</span>
                  {getSentimentBadge(fundamentalReport.overallSentiment)}
                </div>
                <h3 className="text-base font-bold text-white mt-0.5">
                  Diagnosis Fundamental Pasar Crypto
                </h3>
              </div>
            </div>

            <div className="text-xs text-slate-400 bg-slate-950/80 px-3 py-1.5 rounded-lg border border-slate-800 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5 text-cyan-400" />
              <span>{fundamentalReport.macroView}</span>
            </div>
          </div>

          {/* Side by Side BTC & SOL Fundamental Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* BTC Card */}
            <div className="bg-slate-950/60 border border-amber-500/20 rounded-xl p-4 space-y-3 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-amber-500 text-slate-950 font-bold flex items-center justify-center text-xs">
                    ₿
                  </span>
                  <span className="font-bold text-sm text-slate-100">Bitcoin (BTC)</span>
                </div>
                {getSentimentBadge(fundamentalReport.btcAnalysis?.sentiment || 'BULLISH')}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {fundamentalReport.btcAnalysis?.headlineSummary}
              </p>

              <div className="space-y-2 pt-1">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Katalis Pendorong (Bullish):
                  </span>
                  <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 mt-1">
                    {fundamentalReport.btcAnalysis?.catalystsBullish?.map((cat, i) => (
                      <li key={i}>{cat}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Faktor Risiko (Bearish):
                  </span>
                  <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 mt-1">
                    {fundamentalReport.btcAnalysis?.risksBearish?.map((risk, i) => (
                      <li key={i}>{risk}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <p className="text-[11px] text-indigo-300 italic">
                  💡 {fundamentalReport.btcAnalysis?.actionableInsight}
                </p>
                <button
                  onClick={() =>
                    onOpenTradeModalWithReason(
                      'BTC',
                      `Fundamental Catalyst: ${fundamentalReport.btcAnalysis?.catalystsBullish?.[0] || 'ETF Inflows'}`
                    )
                  }
                  className="flex items-center gap-1 text-[11px] bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 px-2 py-1 rounded font-semibold transition-colors cursor-pointer shrink-0 ml-2"
                >
                  <Zap className="w-3 h-3" /> Buat Trade
                </button>
              </div>
            </div>

            {/* SOL Card */}
            <div className="bg-slate-950/60 border border-purple-500/20 rounded-xl p-4 space-y-3 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-24 h-24 bg-purple-500/5 rounded-full blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-gradient-to-tr from-cyan-400 to-purple-500 text-slate-950 font-bold flex items-center justify-center text-xs">
                    ◎
                  </span>
                  <span className="font-bold text-sm text-slate-100">Solana (SOL)</span>
                </div>
                {getSentimentBadge(fundamentalReport.solAnalysis?.sentiment || 'BULLISH')}
              </div>

              <p className="text-xs text-slate-300 leading-relaxed font-medium">
                {fundamentalReport.solAnalysis?.headlineSummary}
              </p>

              <div className="space-y-2 pt-1">
                <div>
                  <span className="text-[11px] font-semibold text-emerald-400 flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Katalis Pendorong (Bullish):
                  </span>
                  <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 mt-1">
                    {fundamentalReport.solAnalysis?.catalystsBullish?.map((cat, i) => (
                      <li key={i}>{cat}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <span className="text-[11px] font-semibold text-rose-400 flex items-center gap-1">
                    <AlertTriangle className="w-3 h-3" /> Faktor Risiko (Bearish):
                  </span>
                  <ul className="text-[11px] text-slate-400 list-disc list-inside space-y-0.5 mt-1">
                    {fundamentalReport.solAnalysis?.risksBearish?.map((risk, i) => (
                      <li key={i}>{risk}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between">
                <p className="text-[11px] text-purple-300 italic">
                  💡 {fundamentalReport.solAnalysis?.actionableInsight}
                </p>
                <button
                  onClick={() =>
                    onOpenTradeModalWithReason(
                      'SOL',
                      `Fundamental Catalyst: ${fundamentalReport.solAnalysis?.catalystsBullish?.[0] || 'DEX TVL Surge'}`
                    )
                  }
                  className="flex items-center gap-1 text-[11px] bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 px-2 py-1 rounded font-semibold transition-colors cursor-pointer shrink-0 ml-2"
                >
                  <Zap className="w-3 h-3" /> Buat Trade
                </button>
              </div>
            </div>
          </div>

          {/* Key Takeaways */}
          {fundamentalReport.keyTakeaways?.length > 0 && (
            <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mb-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Pedoman Pengambilan Keputusan Fundamental:
              </span>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                {fundamentalReport.keyTakeaways.map((point, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-xs text-slate-400">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{point}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* News Stream Section */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-slate-200">Arus Berita & Katalis Terkini</h3>
            <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full font-mono">
              {filteredNews.length} Berita
            </span>
          </div>

          {/* News Filter Tabs */}
          <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setFilterCoin('ALL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filterCoin === 'ALL'
                  ? 'bg-slate-800 text-white shadow'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Semua
            </button>
            <button
              onClick={() => setFilterCoin('BTC')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filterCoin === 'BTC'
                  ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Bitcoin
            </button>
            <button
              onClick={() => setFilterCoin('SOL')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                filterCoin === 'SOL'
                  ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Solana
            </button>
          </div>
        </div>

        {/* News Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredNews.map((article) => {
            const timeAgo = new Date(article.publishedOn).toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            });
            const dateStr = new Date(article.publishedOn).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
            });

            return (
              <div
                key={article.id}
                className="group flex flex-col justify-between bg-slate-900/60 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 shadow-lg hover:shadow-indigo-500/5 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          article.coin === 'BTC'
                            ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            : article.coin === 'SOL'
                            ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                            : 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                        }`}
                      >
                        {article.coin}
                      </span>
                      <span className="text-[11px] text-slate-400 font-medium">
                        {article.source}
                      </span>
                    </div>
                    {getSentimentBadge(article.sentiment)}
                  </div>

                  <h4 className="text-sm font-semibold text-slate-100 group-hover:text-indigo-300 transition-colors line-clamp-2">
                    {article.title}
                  </h4>

                  <p className="text-xs text-slate-400 line-clamp-3 leading-relaxed">
                    {article.body}
                  </p>
                </div>

                <div className="pt-4 mt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">
                    {dateStr} • {timeAgo}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() =>
                        onOpenTradeModalWithReason(
                          article.coin === 'SOL' ? 'SOL' : 'BTC',
                          `Katalis Berita: ${article.title.slice(0, 50)}...`
                        )
                      }
                      title="Gunakan berita ini sebagai alasan trade di Jurnal"
                      className="flex items-center gap-1 text-slate-400 hover:text-emerald-400 bg-slate-950 px-2 py-1 rounded border border-slate-800 hover:border-emerald-500/30 transition-colors cursor-pointer"
                    >
                      <Zap className="w-3 h-3 text-emerald-400" />
                      Jurnalkan
                    </button>

                    {article.url && (
                      <a
                        href={article.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-slate-400 hover:text-indigo-400 p-1 transition-colors"
                        title="Buka artikel asli"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
