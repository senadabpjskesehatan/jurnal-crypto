export type CoinSymbol = 'BTC' | 'SOL' | 'ETH' | string;
export type PositionType = 'LONG' | 'SHORT';
export type TradeStatus = 'OPEN' | 'WIN' | 'LOSS' | 'BEP';

export interface Trade {
  id: string;
  coin: CoinSymbol;
  type: PositionType;
  entryPrice: number;
  exitPrice?: number;
  stopLoss: number;
  takeProfit: number;
  coinAmount?: number; // jumlah aset koin yang dijadikan modal margin
  margin: number; // in USD (modal yang dipertaruhkan)
  leverage: number; // e.g., 5, 10, 20
  fee: number; // in USD
  openDate: string; // ISO string
  closeDate?: string; // ISO string
  status: TradeStatus;
  reason: string;
  customReason?: string;
  pnl: number; // Net USD profit/loss
  pnlPercent: number; // Net % profit/loss relative to margin
  riskReward: number; // R:R ratio
  feedback: string; // Evaluasi & catatan psikologis (FOMO, disiplin, dll)
  chartUrl?: string;
}

export interface CapitalSettings {
  initialCapital: number;
  currency: string;
}

export interface MarketTicker {
  symbol: string;
  coin: 'BTC' | 'SOL';
  lastPrice: number;
  priceChange: number;
  priceChangePercent: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  quoteVolume: number;
  updatedAt: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  url: string;
  source: string;
  publishedOn: string;
  body: string;
  imageUrl?: string;
  coin: 'BTC' | 'SOL' | 'MARKET';
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL';
}

export interface FundamentalCoinAnalysis {
  sentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'VERY_BULLISH';
  score: number;
  headlineSummary: string;
  catalystsBullish: string[];
  risksBearish: string[];
  actionableInsight: string;
}

export interface AiFundamentalReport {
  overallSentiment: 'BULLISH' | 'BEARISH' | 'NEUTRAL' | 'VERY_BULLISH';
  score: number;
  btcAnalysis: FundamentalCoinAnalysis;
  solAnalysis: FundamentalCoinAnalysis;
  macroView: string;
  keyTakeaways: string[];
}

export interface StrategyRecommendation {
  category: string;
  title: string;
  explanation: string;
  actionItem: string;
}

export interface AiStrategyReport {
  disciplineScore: number;
  executiveSummary: string;
  strengths: string[];
  weaknesses: string[];
  concreteRecommendations: StrategyRecommendation[];
  weeklyActionPlan: string[];
  generatedAt?: string;
}

export interface JournalMetrics {
  totalTrades: number;
  openTrades: number;
  closedTrades: number;
  winCount: number;
  lossCount: number;
  bepCount: number;
  winRate: number; // percentage (0-100)
  totalNetPnL: number; // USD
  totalGrossProfit: number;
  totalGrossLoss: number;
  profitFactor: number;
  avgWin: number;
  avgLoss: number;
  winLossRatio: number;
  currentBalance: number;
  capitalGrowthPercent: number;
  maxDrawdownPercent: number;
  bestTradePnL: number;
  worstTradePnL: number;
  averageRiskReward: number;
}
