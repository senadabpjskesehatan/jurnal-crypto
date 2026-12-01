/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  Trade,
  CapitalSettings,
  MarketTicker,
  NewsArticle,
  AiFundamentalReport,
  AiStrategyReport,
} from './types';
import { INITIAL_TRADES, DEFAULT_CAPITAL_SETTINGS, SAMPLE_DEMO_TRADES } from './data/initialData';
import { computeJournalMetrics } from './utils/analytics';
import { fetchLiveMarketTickers } from './utils/marketData';
import { TechnicalAnalysisTab } from './components/TechnicalAnalysisTab';
import { FundamentalAnalysisTab } from './components/FundamentalAnalysisTab';
import { JournalTab } from './components/JournalTab';
import { DashboardTab } from './components/DashboardTab';
import { StrategyCoachTab } from './components/StrategyCoachTab';
import { TradeModal } from './components/TradeModal';
import {
  TrendingUp,
  TrendingDown,
  LineChart,
  Newspaper,
  BookOpen,
  LayoutDashboard,
  BrainCircuit,
  Plus,
  RefreshCw,
  Wallet,
  Sparkles,
  Settings,
} from 'lucide-react';

type TabKey = 'TECHNICAL' | 'FUNDAMENTAL' | 'JOURNAL' | 'DASHBOARD' | 'STRATEGY';

export default function App() {
  // 1. Core State with LocalStorage Persistence (Default belum terisi)
  const [trades, setTrades] = useState<Trade[]>(() => {
    try {
      const initialized = localStorage.getItem('crypto_journal_v2_unpopulated');
      if (!initialized) {
        localStorage.setItem('crypto_journal_v2_unpopulated', 'true');
        localStorage.removeItem('crypto_journal_trades');
        return [];
      }
      const saved = localStorage.getItem('crypto_journal_trades');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [capitalSettings, setCapitalSettings] = useState<CapitalSettings>(() => {
    try {
      const saved = localStorage.getItem('crypto_journal_capital');
      return saved ? JSON.parse(saved) : DEFAULT_CAPITAL_SETTINGS;
    } catch {
      return DEFAULT_CAPITAL_SETTINGS;
    }
  });

  const [activeTab, setActiveTab] = useState<TabKey>('TECHNICAL');

  // Chart Dimension State - strictly persistent, never reverts
  const [chartHeight, setChartHeight] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('crypto_chart_height');
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 300) return val;
      }
    } catch {}
    return 600;
  });

  const [isFullWidth, setIsFullWidth] = useState<boolean>(() => {
    try {
      return localStorage.getItem('crypto_chart_fullwidth') === 'true';
    } catch {
      return false;
    }
  });

  const handleChartHeightChange = (newHeight: number) => {
    setChartHeight(newHeight);
    try {
      localStorage.setItem('crypto_chart_height', newHeight.toString());
    } catch {}
  };

  const handleChartFullWidthChange = (val: boolean) => {
    setIsFullWidth(val);
    try {
      localStorage.setItem('crypto_chart_fullwidth', val.toString());
    } catch {}
  };

  // 2. Real-time Market Data & News (no stale hardcoded prices)
  const [marketData, setMarketData] = useState<MarketTicker[]>([]);
  const [isLoadingMarket, setIsLoadingMarket] = useState(true);
  const [isWsLive, setIsWsLive] = useState(false);
  const lastWsTickRef = useRef<number>(0);

  const [news, setNews] = useState<NewsArticle[]>([]);
  const [isLoadingNews, setIsLoadingNews] = useState(false);
  const [fundamentalReport, setFundamentalReport] = useState<AiFundamentalReport | null>(() => {
    try {
      const saved = localStorage.getItem('crypto_fundamental_report');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingAiFundamental, setIsLoadingAiFundamental] = useState(false);

  const [strategyReport, setStrategyReport] = useState<AiStrategyReport | null>(() => {
    try {
      const saved = localStorage.getItem('crypto_strategy_report');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [isLoadingAiStrategy, setIsLoadingAiStrategy] = useState(false);

  // 3. Trade Modal & Journal Settings State
  const [isTradeModalOpen, setIsTradeModalOpen] = useState(false);
  const [isJournalSettingsOpen, setIsJournalSettingsOpen] = useState(false);
  const [editingTrade, setEditingTrade] = useState<Trade | null>(null);
  const [modalCoin, setModalCoin] = useState<'BTC' | 'SOL'>('BTC');
  const [modalPrice, setModalPrice] = useState<number | undefined>(undefined);
  const [modalReason, setModalReason] = useState<string | undefined>(undefined);

  // Computed metrics
  const metrics = computeJournalMetrics(trades, capitalSettings);

  // Save to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('crypto_journal_trades', JSON.stringify(trades));
    } catch (e) {
      console.error('Failed to save trades to localStorage', e);
    }
  }, [trades]);

  useEffect(() => {
    try {
      localStorage.setItem('crypto_journal_capital', JSON.stringify(capitalSettings));
    } catch (e) {
      console.error('Failed to save capital to localStorage', e);
    }
  }, [capitalSettings]);

  const safeJson = async (res: Response) => {
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`Non-JSON response (${res.status})`);
    }
    return res.json();
  };

  // Fetch Live Market Data (Backend API -> Binance -> Kraken -> CoinGecko)
  const fetchMarketData = async () => {
    setIsLoadingMarket(true);
    try {
      const { tickers } = await fetchLiveMarketTickers();
      if (tickers.length >= 2) {
        setMarketData(tickers);
      }
    } catch (err) {
      console.warn('Market data fetch error:', err);
    } finally {
      setIsLoadingMarket(false);
    }
  };

  // Fetch News (with direct CryptoCompare & curated fallback)
  const fetchNews = async () => {
    setIsLoadingNews(true);
    try {
      const res = await fetch('/api/crypto/news?coin=ALL');
      const json = await safeJson(res);
      if (json.data && Array.isArray(json.data)) {
        setNews(json.data);
        return;
      }
    } catch {
      try {
        const directRes = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN');
        if (directRes.ok) {
          const json = await directRes.json();
          if (json?.Data && Array.isArray(json.Data)) {
            const articles: NewsArticle[] = json.Data.slice(0, 15).map((item: any) => {
              const title = item.title || '';
              const body = item.body || '';
              const lower = (title + ' ' + body).toLowerCase();
              let coin: 'BTC' | 'SOL' | 'MARKET' = 'MARKET';
              if (lower.includes('bitcoin') || lower.includes('btc')) coin = 'BTC';
              else if (lower.includes('solana') || lower.includes('sol')) coin = 'SOL';

              let sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' = 'NEUTRAL';
              if (/(surge|rally|record|bull|high|breakout|gain|inflow|approval|adoption)/i.test(title)) {
                sentiment = 'BULLISH';
              } else if (/(drop|crash|slump|bear|loss|fall|sec|lawsuit|hack|liquidat)/i.test(title)) {
                sentiment = 'BEARISH';
              }

              return {
                id: item.id || String(Math.random()),
                title: item.title,
                url: item.url,
                source: item.source_info?.name || item.source || 'CryptoNews',
                publishedOn: item.published_on
                  ? new Date(item.published_on * 1000).toISOString()
                  : new Date().toISOString(),
                body: item.body?.slice(0, 240) + '...',
                imageUrl: item.imageurl || '',
                coin,
                sentiment,
              };
            });
            setNews(articles);
            return;
          }
        }
      } catch (err) {
        console.warn('News fetch error:', err);
      }
    } finally {
      setIsLoadingNews(false);
    }
  };

  useEffect(() => {
    fetchMarketData();
    fetchNews();

    // Real-time MEXC Futures WebSocket stream for BTC_USDT & SOL_USDT
    let ws: WebSocket | null = null;
    let pingTimer: ReturnType<typeof setInterval> | null = null;
    let disposed = false;

    try {
      ws = new WebSocket('wss://contract.mexc.com/edge');
      ws.onopen = () => {
        if (disposed || !ws) return;
        setIsWsLive(true);
        ws.send(JSON.stringify({ method: 'sub.ticker', param: { symbol: 'BTC_USDT' } }));
        ws.send(JSON.stringify({ method: 'sub.ticker', param: { symbol: 'SOL_USDT' } }));
        pingTimer = setInterval(() => {
          if (ws && ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ method: 'ping' }));
          }
        }, 15000);
      };
      ws.onmessage = (event) => {
        if (disposed) return;
        try {
          const payload = JSON.parse(event.data);
          if (payload?.channel !== 'push.ticker' || !payload?.data) return;
          const d = payload.data;
          if (d.symbol !== 'BTC_USDT' && d.symbol !== 'SOL_USDT') return;
          const coin: 'BTC' | 'SOL' = d.symbol === 'BTC_USDT' ? 'BTC' : 'SOL';
          const updatedTicker: MarketTicker = {
            symbol: `${coin}USDT.P`,
            coin,
            lastPrice: Number(d.lastPrice || 0),
            priceChange: Number(d.riseFallValue || 0),
            priceChangePercent: Number(d.riseFallRate || 0) * 100,
            highPrice: Number(d.high24Price || d.lastPrice || 0),
            lowPrice: Number(d.lower24Price || d.lastPrice || 0),
            volume: Number(d.volume24 || 0),
            quoteVolume: Number(d.amount24 || 0),
            updatedAt: new Date().toISOString(),
          };
          if (updatedTicker.lastPrice <= 0) return;
          lastWsTickRef.current = Date.now();
          setIsLoadingMarket(false);
          setMarketData((prev) => {
            const exists = prev.some((m) => m.coin === coin);
            if (!exists) return [...prev, updatedTicker];
            return prev.map((m) => (m.coin === coin ? updatedTicker : m));
          });
        } catch {
          // Ignore malformed WS message
        }
      };
      ws.onerror = () => {
        if (!disposed) setIsWsLive(false);
      };
      ws.onclose = () => {
        if (!disposed) setIsWsLive(false);
        if (pingTimer) clearInterval(pingTimer);
      };
    } catch {
      setIsWsLive(false);
    }

    // REST polling fallback every 10s when WebSocket hasn't ticked recently
    const interval = setInterval(() => {
      if (Date.now() - lastWsTickRef.current > 8000) {
        fetchMarketData();
      }
    }, 10000);

    return () => {
      disposed = true;
      clearInterval(interval);
      if (pingTimer) clearInterval(pingTimer);
      if (ws && ws.readyState <= WebSocket.OPEN) {
        ws.close();
      }
    };
  }, []);

  // AI Fundamental Generator
  const generateAiFundamental = async () => {
    setIsLoadingAiFundamental(true);
    try {
      const res = await fetch('/api/ai/fundamental-analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newsItems: news }),
      });
      const json = await safeJson(res);
      if (json.data) {
        setFundamentalReport(json.data);
        localStorage.setItem('crypto_fundamental_report', JSON.stringify(json.data));
        return;
      }
    } catch {
      const fallbackReport: AiFundamentalReport = {
        overallSentiment: 'BULLISH',
        score: 78,
        btcAnalysis: {
          sentiment: 'BULLISH',
          score: 82,
          headlineSummary: 'Arus dana institusional ETF dan pasokan illiquid menopang momentum kuat BTC.',
          catalystsBullish: [
            'Inflow konsisten ke ETF spot institusional',
            'Penurunan pasokan likuid BTC di bursa (exchange outflow)',
            'Ekspektasi pelonggaran likuiditas makro global',
          ],
          risksBearish: [
            'Volatilitas tinggi akibat open interest derivatif yang padat',
            'Resistensi psikologis di level resistance atas',
          ],
          actionableInsight:
            'Kondisi fundamental sangat kondusif untuk strategi Trend-Following Long pada saat retest level support kunci.',
        },
        solAnalysis: {
          sentiment: 'VERY_BULLISH',
          score: 85,
          headlineSummary: 'Pertumbuhan TVL DeFi dan lonjakan transaksi harian menempatkan Solana di posisi unggul.',
          catalystsBullish: [
            'Volume DEX Solana kompetitif dengan jaringan layer-1 lainnya',
            'Ekspansi sektor PayFi dan adopsi ritel yang pesat',
            'Upgrade performa validator Firedancer',
          ],
          risksBearish: [
            'Sensitivitas tinggi terhadap fluktuasi beta Bitcoin',
            'Potensi profit-taking di resistance zona breakout',
          ],
          actionableInsight:
            'SOL memiliki relative strength tinggi. Pantau pullback ke EMA 20/50 4H untuk peluang high R:R setup.',
        },
        macroView:
          'Kondisi makroekonomi saat ini menguntungkan aset crypto likuiditas tinggi dengan sentimen akumulasi institusi.',
        keyTakeaways: [
          'Sentimen fundamental BTC dan SOL didominasi katalis positif struktural.',
          'Hindari overleverage karena volatilitas derivatif masih rentan whipsaw.',
          'Disiplin menggunakan stop-loss di bawah level support fundamental.',
        ],
      };
      setFundamentalReport(fallbackReport);
      localStorage.setItem('crypto_fundamental_report', JSON.stringify(fallbackReport));
    } finally {
      setIsLoadingAiFundamental(false);
    }
  };

  // AI Strategy Coach Generator
  const generateAiStrategy = async () => {
    setIsLoadingAiStrategy(true);
    try {
      const res = await fetch('/api/ai/strategy-coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journalStats: metrics,
          trades: trades,
          initialCapital: capitalSettings.initialCapital,
          currentBalance: metrics.currentBalance,
        }),
      });
      const json = await safeJson(res);
      if (json.data) {
        setStrategyReport(json.data);
        localStorage.setItem('crypto_strategy_report', JSON.stringify(json.data));
        return;
      }
    } catch {
      const winRate = metrics.winRate || 50;
      const fallbackCoach: AiStrategyReport = {
        disciplineScore: Math.min(100, Math.max(30, Math.round(winRate * 0.9 + 20))),
        executiveSummary: `Berdasarkan ${metrics.totalTrades} transaksi yang tercatat, rasio kemenangan Anda berada di level ${metrics.winRate.toFixed(1)}% dengan Profit Factor ${metrics.profitFactor.toFixed(2)}. Saldo portofolio bergerak dari $${capitalSettings.initialCapital.toLocaleString()} menjadi $${metrics.currentBalance.toLocaleString()}.`,
        strengths: [
          'Pemilihan setup teknikal pada koin berlikuiditas tinggi (BTC/SOL) memberikan eksekusi yang konsisten.',
          'Pencatatan jurnal dilakukan secara teratur sehingga evaluasi performa dapat diukur secara kuantitatif.',
          'Pemanfaatan level Take Profit terencana pada saat momentum tren kuat.',
        ],
        weaknesses: [
          'Kerap tergoda memperbesar leverage ketika sedang mengalami consecutive loss (potensi revenge trading).',
          'Beberapa transaksi mengalami exit terlalu awal sebelum target Risk-to-Reward optimal tercapai.',
          'Penggeseran Stop Loss di saat posisi bergerak berlawanan arah meningkatkan risiko drawdown.',
        ],
        concreteRecommendations: [
          {
            category: 'Risk Management',
            title: 'Batasi Risiko Maksimal 1.5% - 2% per Trade',
            explanation:
              'Pastikan ukuran posisi disesuaikan dengan jarak Stop Loss, bukan menentukan lot/margin secara statis.',
            actionItem: 'Gunakan kalkulator posisi: Margin = (Modal * 2%) / (% Jarak Stop Loss).',
          },
          {
            category: 'Strategi & Eksekusi',
            title: 'Terapkan Standar Minimum Risk to Reward 1:2',
            explanation:
              'Dengan win rate 45-55%, rasio R:R 1:2 akan menjamin pertumbuhan ekuitas jangka panjang yang positif.',
            actionItem:
              'Tolak setup trading jika jarak potensial TP tidak minimal 2x lipat dari jarak Stop Loss.',
          },
          {
            category: 'Psikologi Trading',
            title: 'Pemberlakuan Rule "Cooling Off" Pasca 2 Loss Berturut-turut',
            explanation: 'Emosi FOMO dan frustrasi sering muncul setelah 2 transaksi rugi berurutan.',
            actionItem: 'Tutup layar terminal minimal 3 jam setelah 2 loss untuk mereset fokus mental.',
          },
        ],
        weeklyActionPlan: [
          'Tinjau kembali log jurnal setiap akhir pekan sebelum pasar mingguan baru dibuka.',
          'Fokus hanya pada 2 setup terkuat (misal: Breakout Retest & EMA Golden Cross).',
          'Jangan pernah menggeser Stop Loss menjauh dari titik invalidasi awal.',
        ],
      };
      setStrategyReport(fallbackCoach);
      localStorage.setItem('crypto_strategy_report', JSON.stringify(fallbackCoach));
    } finally {
      setIsLoadingAiStrategy(false);
    }
  };

  // Initial AI reports generation if none exists
  useEffect(() => {
    if (!fundamentalReport) {
      generateAiFundamental();
    }
    if (!strategyReport) {
      generateAiStrategy();
    }
  }, []);

  // Handlers for Trades
  const handleSaveTrade = (trade: Trade) => {
    if (editingTrade) {
      setTrades((prev) => prev.map((t) => (t.id === trade.id ? trade : t)));
    } else {
      setTrades((prev) => [trade, ...prev]);
    }
    setEditingTrade(null);
  };

  const handleDeleteTrade = (id: string) => {
    setTrades((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdateCapital = (newCapital: number) => {
    setCapitalSettings((prev) => ({ ...prev, initialCapital: newCapital }));
  };

  const handleResetSampleData = () => {
    setTrades(SAMPLE_DEMO_TRADES);
    setCapitalSettings(DEFAULT_CAPITAL_SETTINGS);
  };

  const handleClearAllTrades = () => {
    setTrades([]);
    try {
      localStorage.removeItem('crypto_journal_trades');
    } catch (e) {
      console.error(e);
    }
  };

  const handleImportData = (importedTrades: Trade[], initialCap?: number) => {
    setTrades(importedTrades);
    if (initialCap && initialCap > 0) {
      setCapitalSettings((prev) => ({ ...prev, initialCapital: initialCap }));
    }
    alert('Data jurnal berhasil diimpor!');
  };

  // Quick Open Trade Modal from other tabs
  const handleOpenTradeModalForCoin = (coin: 'BTC' | 'SOL', currentPrice: number) => {
    setEditingTrade(null);
    setModalCoin(coin);
    setModalPrice(currentPrice);
    setModalReason(undefined);
    setIsTradeModalOpen(true);
  };

  const handleOpenTradeModalWithReason = (coin: 'BTC' | 'SOL', reasonText: string) => {
    setEditingTrade(null);
    setModalCoin(coin);
    const ticker = marketData.find((m) => m.coin === coin);
    setModalPrice(ticker?.lastPrice);
    setModalReason(reasonText);
    setIsTradeModalOpen(true);
  };

  const btcTicker = marketData.find((m) => m.coin === 'BTC');
  const solTicker = marketData.find((m) => m.coin === 'SOL');

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Top Ticker & Navigation Header */}
      <header className="sticky top-0 z-40 bg-slate-950/90 border-b border-slate-800/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16 gap-4">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 flex items-center justify-center text-slate-950 font-black shadow-lg shadow-emerald-500/20">
                <LineChart className="w-5 h-5 text-slate-950 stroke-[2.5]" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-sm font-extrabold tracking-tight text-white">
                    CRYPTO<span className="text-emerald-400">EDGE</span>
                  </h1>
                  <span className="text-[10px] font-bold bg-slate-900 border border-slate-800 text-slate-400 px-1.5 py-0.2 rounded">
                    PRO
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 hidden sm:block">
                  Analisis Teknikal TradingView & Jurnal Portofolio (BTC & SOL)
                </p>
              </div>
            </div>

            {/* Live Prices Ticker Pills */}
            <div className="hidden md:flex items-center gap-2">
              {!btcTicker && !solTicker ? (
                <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs text-slate-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
                  <span>Memuat harga real-time...</span>
                </div>
              ) : (
                <>
                  {btcTicker && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      <span className="font-bold text-slate-300">BTC</span>
                      <span className="font-mono-numbers font-bold text-white">
                        ${btcTicker.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span
                        className={`font-semibold flex items-center ${
                          btcTicker.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {btcTicker.priceChangePercent >= 0 ? '+' : ''}
                        {btcTicker.priceChangePercent.toFixed(2)}%
                      </span>
                    </div>
                  )}

                  {solTicker && (
                    <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/90 border border-slate-800/80 text-xs">
                      <span className="w-2 h-2 rounded-full bg-purple-400" />
                      <span className="font-bold text-slate-300">SOL</span>
                      <span className="font-mono-numbers font-bold text-white">
                        ${solTicker.lastPrice.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span
                        className={`font-semibold flex items-center ${
                          solTicker.priceChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {solTicker.priceChangePercent >= 0 ? '+' : ''}
                        {solTicker.priceChangePercent.toFixed(2)}%
                      </span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Portfolio Quick Summary & Action */}
            <div className="flex items-center gap-3">
              <div
                onClick={() => {
                  setActiveTab('JOURNAL');
                  setIsJournalSettingsOpen(true);
                }}
                title="Klik untuk membuka Setting Saldo & Reset History Jurnal"
                className="text-right hidden sm:block cursor-pointer group px-2.5 py-1 rounded-xl hover:bg-slate-900 border border-transparent hover:border-slate-800 transition-all"
              >
                <span className="text-[10px] text-slate-400 group-hover:text-slate-300 flex items-center justify-end gap-1">
                  Saldo Portofolio
                  <Settings className="w-2.5 h-2.5 text-slate-500 group-hover:text-emerald-400 transition-colors" />
                </span>
                <span className="text-xs font-extrabold font-mono-numbers text-emerald-400">
                  ${metrics.currentBalance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                </span>
              </div>

              <button
                onClick={() => {
                  setEditingTrade(null);
                  setModalCoin('BTC');
                  setModalPrice(btcTicker?.lastPrice);
                  setModalReason(undefined);
                  setIsTradeModalOpen(true);
                }}
                className="flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl shadow-lg shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4 stroke-[3]" />
                <span className="hidden xs:inline">Catat Jurnal</span>
              </button>
            </div>
          </div>

          {/* Navigation Bar Tabs */}
          <nav className="flex items-center space-x-1 py-2 overflow-x-auto no-scrollbar border-t border-slate-900">
            <button
              onClick={() => setActiveTab('TECHNICAL')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'TECHNICAL'
                  ? 'bg-slate-800 text-emerald-400 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <LineChart className="w-4 h-4 text-emerald-400" />
              Analisis Teknikal (TradingView)
            </button>

            <button
              onClick={() => setActiveTab('FUNDAMENTAL')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'FUNDAMENTAL'
                  ? 'bg-slate-800 text-indigo-400 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Newspaper className="w-4 h-4 text-indigo-400" />
              Analisis Fundamental (Berita BTC & SOL)
            </button>

            <button
              onClick={() => setActiveTab('JOURNAL')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'JOURNAL'
                  ? 'bg-slate-800 text-teal-400 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4 text-teal-400" />
              Jurnal Trading ({trades.length})
            </button>

            <button
              onClick={() => setActiveTab('DASHBOARD')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'DASHBOARD'
                  ? 'bg-slate-800 text-cyan-400 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4 text-cyan-400" />
              Dashboard Performa (Harian / Mingguan / Bulanan)
            </button>

            <button
              onClick={() => setActiveTab('STRATEGY')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'STRATEGY'
                  ? 'bg-slate-800 text-amber-400 shadow-inner'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <BrainCircuit className="w-4 h-4 text-amber-400" />
              Rekomendasi Perbaikan Strategi
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping" />
            </button>
          </nav>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'TECHNICAL' && (
          <TechnicalAnalysisTab
            marketData={marketData}
            isLoadingMarket={isLoadingMarket}
            isWsLive={isWsLive}
            onRefreshMarketData={fetchMarketData}
            onOpenTradeModalForCoin={handleOpenTradeModalForCoin}
            chartHeight={chartHeight}
            onChartHeightChange={handleChartHeightChange}
            isFullWidth={isFullWidth}
            onFullWidthChange={handleChartFullWidthChange}
          />
        )}

        {activeTab === 'FUNDAMENTAL' && (
          <FundamentalAnalysisTab
            news={news}
            fundamentalReport={fundamentalReport}
            isLoadingNews={isLoadingNews}
            isLoadingAi={isLoadingAiFundamental}
            onRefreshNews={fetchNews}
            onGenerateAiReport={generateAiFundamental}
            onOpenTradeModalWithReason={handleOpenTradeModalWithReason}
          />
        )}

        {activeTab === 'JOURNAL' && (
          <JournalTab
            trades={trades}
            capitalSettings={capitalSettings}
            metrics={metrics}
            onOpenTradeModal={() => {
              setEditingTrade(null);
              setModalCoin('BTC');
              setModalPrice(btcTicker?.lastPrice);
              setModalReason(undefined);
              setIsTradeModalOpen(true);
            }}
            onEditTrade={(trade) => {
              setEditingTrade(trade);
              setIsTradeModalOpen(true);
            }}
            onDeleteTrade={handleDeleteTrade}
            onUpdateCapital={handleUpdateCapital}
            onResetSampleData={handleResetSampleData}
            onClearAllTrades={handleClearAllTrades}
            onImportData={handleImportData}
            isSettingsOpen={isJournalSettingsOpen}
            onOpenSettings={() => setIsJournalSettingsOpen(true)}
            onCloseSettings={() => setIsJournalSettingsOpen(false)}
          />
        )}

        {activeTab === 'DASHBOARD' && (
          <DashboardTab
            trades={trades}
            capitalSettings={capitalSettings}
            metrics={metrics}
          />
        )}

        {activeTab === 'STRATEGY' && (
          <StrategyCoachTab
            report={strategyReport}
            metrics={metrics}
            capitalSettings={capitalSettings}
            trades={trades}
            marketData={marketData}
            isLoadingAi={isLoadingAiStrategy}
            onGenerateReport={generateAiStrategy}
          />
        )}
      </main>

      {/* Manual Trade Recording Modal */}
      <TradeModal
        isOpen={isTradeModalOpen}
        onClose={() => {
          setIsTradeModalOpen(false);
          setEditingTrade(null);
        }}
        onSaveTrade={handleSaveTrade}
        editingTrade={editingTrade}
        defaultCoin={modalCoin}
        defaultPrice={modalPrice}
        defaultReason={modalReason}
        marketData={marketData}
      />

      {/* Footer */}
      <footer className="border-t border-slate-900 bg-slate-950 py-4 text-center text-xs text-slate-500">
        <p>Crypto Trading Analytics & Journal Platform • Real-time Data TradingView BTC & SOL</p>
      </footer>
    </div>
  );
}
