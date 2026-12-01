import { MarketTicker } from '../types';

async function fetchJsonWithTimeout(url: string, ms = 4000) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), ms);
  try {
    const res = await fetch(url, { signal: controller.signal });
    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('application/json')) {
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timeout);
  }
}

export async function fetchLiveMarketTickers(): Promise<{
  tickers: MarketTicker[];
  source: string;
}> {
  // 1. Try backend proxy (/api/crypto/market-data - prioritizes MEXC Futures server-side)
  try {
    const json = await fetchJsonWithTimeout('/api/crypto/market-data', 4500);
    if (json?.success && Array.isArray(json.data) && json.data.length >= 2) {
      return { tickers: json.data, source: json.source || 'mexc-futures' };
    }
  } catch {
    // Fall through to direct browser CORS providers
  }

  // 2. Direct browser MEXC Futures REST
  try {
    const [btcMexc, solMexc] = await Promise.all([
      fetchJsonWithTimeout('https://contract.mexc.com/api/v1/contract/ticker?symbol=BTC_USDT', 3500),
      fetchJsonWithTimeout('https://contract.mexc.com/api/v1/contract/ticker?symbol=SOL_USDT', 3500),
    ]);
    if (btcMexc?.success && btcMexc?.data && solMexc?.success && solMexc?.data) {
      const mapMexc = (d: any, coin: 'BTC' | 'SOL'): MarketTicker => ({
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
      });
      const tickers = [mapMexc(btcMexc.data, 'BTC'), mapMexc(solMexc.data, 'SOL')];
      if (tickers[0].lastPrice > 0 && tickers[1].lastPrice > 0) {
        return { tickers, source: 'mexc-futures' };
      }
    }
  } catch {
    // Fall through to Binance Futures/Spot
  }

  // 3. Direct browser Binance REST fallback
  try {
    const data = await fetchJsonWithTimeout(
      'https://api.binance.com/api/v3/ticker/24hr?symbols=["BTCUSDT","SOLUSDT"]',
      3500
    );
    if (Array.isArray(data) && data.length >= 2) {
      const formatted: MarketTicker[] = data.map((item: any) => ({
        symbol: `${item.symbol}.P`,
        coin: item.symbol === 'BTCUSDT' ? 'BTC' : 'SOL',
        lastPrice: parseFloat(item.lastPrice),
        priceChange: parseFloat(item.priceChange),
        priceChangePercent: parseFloat(item.priceChangePercent),
        highPrice: parseFloat(item.highPrice),
        lowPrice: parseFloat(item.lowPrice),
        volume: parseFloat(item.volume),
        quoteVolume: parseFloat(item.quoteVolume),
        updatedAt: new Date().toISOString(),
      }));
      return { tickers: formatted, source: 'binance' };
    }
  } catch {
    // Fall through to Kraken
  }

  // 4. Direct browser Kraken REST (CORS-enabled globally)
  try {
    const krakenJson = await fetchJsonWithTimeout(
      'https://api.kraken.com/0/public/Ticker?pair=XBTUSD,SOLUSD',
      4000
    );
    const result = krakenJson?.result;
    const btcRaw = result?.XXBTZUSD || result?.XBTUSD;
    const solRaw = result?.SOLUSD;
    if (btcRaw && solRaw) {
      const mapKraken = (raw: any, coin: 'BTC' | 'SOL'): MarketTicker => {
        const lastPrice = parseFloat(raw.c?.[0] || '0');
        const openPrice = parseFloat(raw.o || '0');
        const priceChange = openPrice > 0 ? lastPrice - openPrice : 0;
        const priceChangePercent = openPrice > 0 ? (priceChange / openPrice) * 100 : 0;
        const highPrice = parseFloat(raw.h?.[1] || raw.h?.[0] || String(lastPrice));
        const lowPrice = parseFloat(raw.l?.[1] || raw.l?.[0] || String(lastPrice));
        const volume = parseFloat(raw.v?.[1] || raw.v?.[0] || '0');
        const vwap = parseFloat(raw.p?.[1] || raw.p?.[0] || String(lastPrice));
        return {
          symbol: `${coin}USDT.P`,
          coin,
          lastPrice,
          priceChange,
          priceChangePercent,
          highPrice,
          lowPrice,
          volume,
          quoteVolume: volume * vwap,
          updatedAt: new Date().toISOString(),
        };
      };
      return {
        tickers: [mapKraken(btcRaw, 'BTC'), mapKraken(solRaw, 'SOL')],
        source: 'kraken',
      };
    }
  } catch {
    // Fall through to CoinGecko
  }

  // 5. Direct browser CoinGecko REST
  try {
    const cgJson = await fetchJsonWithTimeout(
      'https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,solana',
      4500
    );
    if (Array.isArray(cgJson) && cgJson.length >= 2) {
      const formatted: MarketTicker[] = cgJson
        .map((item: any): MarketTicker | null => {
          const coin = item.id === 'bitcoin' ? 'BTC' : item.id === 'solana' ? 'SOL' : null;
          if (!coin) return null;
          return {
            symbol: `${coin}USDT.P`,
            coin,
            lastPrice: Number(item.current_price || 0),
            priceChange: Number(item.price_change_24h || 0),
            priceChangePercent: Number(item.price_change_percentage_24h || 0),
            highPrice: Number(item.high_24h || item.current_price || 0),
            lowPrice: Number(item.low_24h || item.current_price || 0),
            volume: Number(item.total_volume || 0) / Math.max(Number(item.current_price || 1), 1),
            quoteVolume: Number(item.total_volume || 0),
            updatedAt: new Date().toISOString(),
          };
        })
        .filter((x): x is MarketTicker => x !== null);
      if (formatted.length >= 2) {
        return { tickers: formatted, source: 'coingecko' };
      }
    }
  } catch {
    // All providers failed
  }

  return { tickers: [], source: 'unavailable' };
}
