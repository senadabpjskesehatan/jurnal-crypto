import React, { useEffect, useRef } from 'react';

interface TradingViewTechnicalGaugeProps {
  symbol: 'BTCUSDT.P' | 'SOLUSDT.P' | string;
  interval?: '1m' | '5m' | '15m' | '1h' | '4h' | '1D' | '1W';
}

export const TradingViewTechnicalGauge: React.FC<TradingViewTechnicalGaugeProps> = ({
  symbol,
  interval = '1h',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';

    const widgetDiv = document.createElement('div');
    widgetDiv.className = 'tradingview-widget-container__widget';

    const script = document.createElement('script');
    script.type = 'text/javascript';
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      interval: interval,
      width: '100%',
      isTransparent: true,
      height: 420,
      symbol: `MEXC:${symbol}`,
      showIntervalTabs: true,
      displayMode: 'multiple',
      locale: 'id',
      colorTheme: 'dark',
    });

    containerRef.current.appendChild(widgetDiv);
    containerRef.current.appendChild(script);

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [symbol, interval]);

  return (
    <div className="w-full rounded-xl border border-slate-800 bg-slate-900/60 p-2 shadow-xl">
      <div className="px-3 py-2 border-b border-slate-800/80 flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
          Indikator Teknikal TradingView (MEXC {symbol})
        </span>
        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
          Live Feed
        </span>
      </div>
      <div ref={containerRef} className="tradingview-widget-container min-h-[420px]" />
    </div>
  );
};
