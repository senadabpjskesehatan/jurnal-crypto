import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GripHorizontal, ArrowUpDown } from 'lucide-react';

interface TradingViewChartProps {
  symbol: 'BTCUSDT.P' | 'SOLUSDT.P' | string;
  interval?: string;
  height: number;
  onHeightChange: (newHeight: number) => void;
  minHeight?: number;
  maxHeight?: number;
}

export const TradingViewChart: React.FC<TradingViewChartProps> = ({
  symbol,
  interval = '60',
  height,
  onHeightChange,
  minHeight = 350,
  maxHeight = 1400,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [liveHeight, setLiveHeight] = useState(() => {
    try {
      const saved = localStorage.getItem('crypto_chart_height');
      if (saved) {
        const val = parseInt(saved, 10);
        if (!isNaN(val) && val >= 300) return val;
      }
    } catch {}
    return height || 600;
  });

  // Keep liveHeight strictly in sync with external height prop
  useEffect(() => {
    if (!isDragging && height && height !== liveHeight) {
      setLiveHeight(height);
    }
  }, [height, isDragging, liveHeight]);

  // Load TradingView Widget ONLY when symbol or interval changes
  useEffect(() => {
    if (!containerRef.current) return;

    try {
      containerRef.current.innerHTML = '';

      const widgetContainer = document.createElement('div');
      widgetContainer.className = 'tradingview-widget-container__widget';
      widgetContainer.style.height = '100%';
      widgetContainer.style.width = '100%';

      const script = document.createElement('script');
      script.type = 'text/javascript';
      script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js';
      script.async = true;
      script.innerHTML = JSON.stringify({
        autosize: true,
        symbol: `MEXC:${symbol}`,
        interval: interval,
        timezone: 'Asia/Jakarta',
        theme: 'dark',
        style: '1',
        locale: 'id',
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_legend: false,
        save_image: true,
        calendar: false,
        hide_volume: false,
        support_host: 'https://www.tradingview.com',
        backgroundColor: '#090d16',
        gridColor: 'rgba(255, 255, 255, 0.05)',
      });

      script.onerror = (e) => {
        console.warn('TradingView embed script notice:', e);
      };

      containerRef.current.appendChild(widgetContainer);
      containerRef.current.appendChild(script);
    } catch (err) {
      console.warn('Failed to initialize TradingView widget container:', err);
    }

    return () => {
      if (containerRef.current) {
        containerRef.current.innerHTML = '';
      }
    };
  }, [symbol, interval]);

  // Drag-to-Resize Logic (permanently saves last height, never reverts)
  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      setIsDragging(true);

      const startY = e.clientY;
      const startHeight = liveHeight;

      const handleMouseMove = (moveEvent: MouseEvent) => {
        const deltaY = moveEvent.clientY - startY;
        const newHeight = Math.min(
          maxHeight,
          Math.max(minHeight, Math.round(startHeight + deltaY))
        );
        setLiveHeight(newHeight);
        onHeightChange(newHeight);
        try {
          localStorage.setItem('crypto_chart_height', newHeight.toString());
        } catch {}
      };

      const handleMouseUp = (upEvent: MouseEvent) => {
        const deltaY = upEvent.clientY - startY;
        const finalHeight = Math.min(
          maxHeight,
          Math.max(minHeight, Math.round(startHeight + deltaY))
        );
        setIsDragging(false);
        setLiveHeight(finalHeight);
        onHeightChange(finalHeight);
        try {
          localStorage.setItem('crypto_chart_height', finalHeight.toString());
        } catch {}
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleMouseUp);
      };

      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    },
    [liveHeight, minHeight, maxHeight, onHeightChange]
  );

  // Touch support for mobile / tablet drag
  const handleTouchStart = useCallback(
    (e: React.TouchEvent) => {
      if (e.touches.length !== 1) return;
      setIsDragging(true);

      const startY = e.touches[0].clientY;
      const startHeight = liveHeight;

      const handleTouchMove = (moveEvent: TouchEvent) => {
        if (moveEvent.touches.length !== 1) return;
        const deltaY = moveEvent.touches[0].clientY - startY;
        const newHeight = Math.min(
          maxHeight,
          Math.max(minHeight, Math.round(startHeight + deltaY))
        );
        setLiveHeight(newHeight);
        onHeightChange(newHeight);
        try {
          localStorage.setItem('crypto_chart_height', newHeight.toString());
        } catch {}
      };

      const handleTouchEnd = () => {
        setIsDragging(false);
        onHeightChange(liveHeight);
        try {
          localStorage.setItem('crypto_chart_height', liveHeight.toString());
        } catch {}
        window.removeEventListener('touchmove', handleTouchMove);
        window.removeEventListener('touchend', handleTouchEnd);
      };

      window.addEventListener('touchmove', handleTouchMove, { passive: false });
      window.addEventListener('touchend', handleTouchEnd);
    },
    [liveHeight, minHeight, maxHeight, onHeightChange]
  );

  return (
    <div className="relative w-full overflow-hidden rounded-xl border border-slate-800 bg-slate-900/60 shadow-xl group/frame select-none">
      {/* TradingView Chart Container with strictly preserved height */}
      <div
        ref={containerRef}
        className="tradingview-widget-container w-full"
        style={{ height: `${liveHeight}px` }}
      />

      {/* Transparent overlay during drag to prevent iframe from intercepting mousemove */}
      {isDragging && (
        <div className="fixed inset-0 z-50 cursor-row-resize select-none bg-slate-950/20 backdrop-blur-[1px] flex items-center justify-center">
          <div className="px-4 py-2 rounded-xl bg-slate-900/95 border border-emerald-500 shadow-2xl text-emerald-400 font-mono-numbers font-bold text-sm flex items-center gap-2 animate-pulse">
            <ArrowUpDown className="w-4 h-4 text-emerald-400" />
            <span>Ukuran Terakhir: {liveHeight}px</span>
          </div>
        </div>
      )}

      {/* Interactive Resizer Bar (Garis Penarik Ukuran Frame) */}
      <div
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
        title="Tarik garis ini ke atas atau ke bawah untuk merubah ukuran grafik (Ukuran terakhir akan otomatis tersimpan permanen)"
        className={`w-full py-1.5 flex items-center justify-center gap-2 border-t cursor-row-resize transition-all ${
          isDragging
            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
            : 'bg-slate-950/90 hover:bg-slate-900 border-slate-800 hover:border-emerald-500/60 text-slate-400 hover:text-emerald-400'
        }`}
      >
        <div className="flex items-center gap-2">
          {/* Decorative Drag Handle Line */}
          <div className="w-12 h-1 rounded-full bg-slate-700 group-hover/frame:bg-emerald-500/70 transition-colors" />
          <GripHorizontal className="w-4 h-4" />
          <span className="text-[11px] font-medium tracking-wide">
            Tarik garis ini untuk mengatur ukuran ({liveHeight}px) • Tersimpan Otomatis
          </span>
          <div className="w-12 h-1 rounded-full bg-slate-700 group-hover/frame:bg-emerald-500/70 transition-colors" />
        </div>
      </div>
    </div>
  );
};
