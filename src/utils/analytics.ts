import { Trade, CapitalSettings, JournalMetrics } from '../types';

export function calculateTradePnL(
  type: 'LONG' | 'SHORT',
  entryPrice: number,
  exitPrice: number,
  margin: number,
  leverage: number,
  fee: number = 0
): { pnl: number; pnlPercent: number } {
  if (!entryPrice || !exitPrice || entryPrice <= 0 || exitPrice <= 0) {
    return { pnl: 0, pnlPercent: 0 };
  }

  const positionSize = margin * leverage;
  let priceDiffPercent = 0;

  if (type === 'LONG') {
    priceDiffPercent = (exitPrice - entryPrice) / entryPrice;
  } else {
    priceDiffPercent = (entryPrice - exitPrice) / entryPrice;
  }

  const grossPnL = positionSize * priceDiffPercent;
  const netPnL = grossPnL - fee;
  const pnlPercent = margin > 0 ? (netPnL / margin) * 100 : 0;

  return {
    pnl: parseFloat(netPnL.toFixed(2)),
    pnlPercent: parseFloat(pnlPercent.toFixed(2)),
  };
}

export function calculateRiskReward(
  type: 'LONG' | 'SHORT',
  entryPrice: number,
  stopLoss: number,
  takeProfit: number
): number {
  if (!entryPrice || !stopLoss || !takeProfit) return 0;
  let risk = 0;
  let reward = 0;

  if (type === 'LONG') {
    risk = entryPrice - stopLoss;
    reward = takeProfit - entryPrice;
  } else {
    risk = stopLoss - entryPrice;
    reward = entryPrice - takeProfit;
  }

  if (risk <= 0 || reward <= 0) return 0;
  return parseFloat((reward / risk).toFixed(2));
}

export function computeJournalMetrics(
  trades: Trade[],
  capitalSettings: CapitalSettings
): JournalMetrics {
  const closedTrades = trades.filter((t) => t.status !== 'OPEN');
  const openTrades = trades.filter((t) => t.status === 'OPEN');

  let winCount = 0;
  let lossCount = 0;
  let bepCount = 0;
  let totalGrossProfit = 0;
  let totalGrossLoss = 0;
  let totalNetPnL = 0;
  let totalRR = 0;
  let validRRCount = 0;
  let bestTradePnL = 0;
  let worstTradePnL = 0;

  closedTrades.forEach((t) => {
    totalNetPnL += t.pnl;

    if (t.pnl > bestTradePnL) bestTradePnL = t.pnl;
    if (t.pnl < worstTradePnL) worstTradePnL = t.pnl;

    if (t.status === 'WIN' || t.pnl > 0) {
      winCount++;
      totalGrossProfit += t.pnl;
    } else if (t.status === 'LOSS' || t.pnl < 0) {
      lossCount++;
      totalGrossLoss += Math.abs(t.pnl);
    } else {
      bepCount++;
    }

    if (t.riskReward && t.riskReward > 0) {
      totalRR += t.riskReward;
      validRRCount++;
    }
  });

  const winRate = closedTrades.length > 0 ? (winCount / closedTrades.length) * 100 : 0;
  const profitFactor =
    totalGrossLoss > 0
      ? totalGrossProfit / totalGrossLoss
      : totalGrossProfit > 0
      ? 99.99
      : 0;

  const avgWin = winCount > 0 ? totalGrossProfit / winCount : 0;
  const avgLoss = lossCount > 0 ? totalGrossLoss / lossCount : 0;
  const winLossRatio = avgLoss > 0 ? avgWin / avgLoss : avgWin > 0 ? 99.99 : 0;

  const initial = capitalSettings.initialCapital;
  const currentBalance = initial + totalNetPnL;
  const capitalGrowthPercent = initial > 0 ? (totalNetPnL / initial) * 100 : 0;

  // Calculate Max Drawdown from sorted closed trades
  const sortedTrades = [...closedTrades].sort(
    (a, b) => new Date(a.closeDate || a.openDate).getTime() - new Date(b.closeDate || b.openDate).getTime()
  );

  let runningEquity = initial;
  let peakEquity = initial;
  let maxDrawdownUSD = 0;

  sortedTrades.forEach((t) => {
    runningEquity += t.pnl;
    if (runningEquity > peakEquity) {
      peakEquity = runningEquity;
    }
    const dd = peakEquity - runningEquity;
    if (dd > maxDrawdownUSD) {
      maxDrawdownUSD = dd;
    }
  });

  const maxDrawdownPercent = peakEquity > 0 ? (maxDrawdownUSD / peakEquity) * 100 : 0;
  const averageRiskReward = validRRCount > 0 ? totalRR / validRRCount : 0;

  return {
    totalTrades: trades.length,
    openTrades: openTrades.length,
    closedTrades: closedTrades.length,
    winCount,
    lossCount,
    bepCount,
    winRate: parseFloat(winRate.toFixed(1)),
    totalNetPnL: parseFloat(totalNetPnL.toFixed(2)),
    totalGrossProfit: parseFloat(totalGrossProfit.toFixed(2)),
    totalGrossLoss: parseFloat(totalGrossLoss.toFixed(2)),
    profitFactor: parseFloat(profitFactor.toFixed(2)),
    avgWin: parseFloat(avgWin.toFixed(2)),
    avgLoss: parseFloat(avgLoss.toFixed(2)),
    winLossRatio: parseFloat(winLossRatio.toFixed(2)),
    currentBalance: parseFloat(currentBalance.toFixed(2)),
    capitalGrowthPercent: parseFloat(capitalGrowthPercent.toFixed(2)),
    maxDrawdownPercent: parseFloat(maxDrawdownPercent.toFixed(2)),
    bestTradePnL: parseFloat(bestTradePnL.toFixed(2)),
    worstTradePnL: parseFloat(worstTradePnL.toFixed(2)),
    averageRiskReward: parseFloat(averageRiskReward.toFixed(2)),
  };
}

export interface EquityPoint {
  id: string;
  date: string;
  displayDate: string;
  balance: number;
  pnl: number;
  coin?: string;
  type?: string;
}

export function buildEquityCurve(
  trades: Trade[],
  initialCapital: number
): EquityPoint[] {
  const closed = trades
    .filter((t) => t.status !== 'OPEN')
    .sort(
      (a, b) =>
        new Date(a.closeDate || a.openDate).getTime() -
        new Date(b.closeDate || b.openDate).getTime()
    );

  const points: EquityPoint[] = [
    {
      id: 'init',
      date: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
      displayDate: 'Start',
      balance: initialCapital,
      pnl: 0,
    },
  ];

  let current = initialCapital;
  closed.forEach((t) => {
    current += t.pnl;
    const d = new Date(t.closeDate || t.openDate);
    points.push({
      id: t.id,
      date: t.closeDate || t.openDate,
      displayDate: `${d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`,
      balance: parseFloat(current.toFixed(2)),
      pnl: t.pnl,
      coin: t.coin,
      type: t.type,
    });
  });

  return points;
}

export interface PeriodSummary {
  periodKey: string;
  label: string;
  pnl: number;
  tradesCount: number;
  wins: number;
  losses: number;
  winRate: number;
}

export function groupTradesByPeriod(
  trades: Trade[],
  period: 'DAILY' | 'WEEKLY' | 'MONTHLY'
): PeriodSummary[] {
  const closed = trades.filter((t) => t.status !== 'OPEN');
  const map = new Map<string, { label: string; pnl: number; count: number; wins: number; losses: number }>();

  closed.forEach((t) => {
    const d = new Date(t.closeDate || t.openDate);
    let key = '';
    let label = '';

    if (period === 'DAILY') {
      key = d.toISOString().split('T')[0];
      label = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
    } else if (period === 'WEEKLY') {
      // Find start of week (Monday)
      const day = d.getDay();
      const diff = d.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(d.setDate(diff));
      key = startOfWeek.toISOString().split('T')[0];
      label = `Minggu ${startOfWeek.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}`;
    } else {
      key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      label = d.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });
    }

    const existing = map.get(key) || { label, pnl: 0, count: 0, wins: 0, losses: 0 };
    existing.pnl += t.pnl;
    existing.count += 1;
    if (t.pnl > 0) existing.wins += 1;
    else if (t.pnl < 0) existing.losses += 1;
    map.set(key, existing);
  });

  const sortedKeys = Array.from(map.keys()).sort();
  return sortedKeys.map((key) => {
    const item = map.get(key)!;
    const winRate = item.count > 0 ? (item.wins / item.count) * 100 : 0;
    return {
      periodKey: key,
      label: item.label,
      pnl: parseFloat(item.pnl.toFixed(2)),
      tradesCount: item.count,
      wins: item.wins,
      losses: item.losses,
      winRate: parseFloat(winRate.toFixed(1)),
    };
  });
}
