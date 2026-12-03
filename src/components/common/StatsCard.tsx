import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive?: boolean;
  };
  variant?: 'blue' | 'peach' | 'mint' | 'lavender' | 'amber' | 'indigo' | 'emerald' | 'orange' | 'pink' | 'teal';
  onClick?: () => void;
}

export const StatsCard: React.FC<StatsCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'blue',
  onClick,
}) => {
  // Vibrant gradient KPI card palette matching the reference dashboard UI
  const gradientMap: Record<NonNullable<StatsCardProps['variant']>, { bg: string; shadow: string }> = {
    indigo: {
      bg: 'bg-gradient-to-br from-[#6C5CE7] via-[#5B4DF0] to-[#4A3CE0]',
      shadow: 'shadow-[0_8px_20px_rgba(91,77,240,0.28)]',
    },
    lavender: {
      bg: 'bg-gradient-to-br from-[#6C5CE7] via-[#5B4DF0] to-[#4A3CE0]',
      shadow: 'shadow-[0_8px_20px_rgba(91,77,240,0.28)]',
    },
    emerald: {
      bg: 'bg-gradient-to-br from-[#10B981] via-[#0EA472] to-[#047857]',
      shadow: 'shadow-[0_8px_20px_rgba(16,185,129,0.28)]',
    },
    mint: {
      bg: 'bg-gradient-to-br from-[#10B981] via-[#0EA472] to-[#047857]',
      shadow: 'shadow-[0_8px_20px_rgba(16,185,129,0.28)]',
    },
    orange: {
      bg: 'bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#EA580C]',
      shadow: 'shadow-[0_8px_20px_rgba(249,115,22,0.28)]',
    },
    amber: {
      bg: 'bg-gradient-to-br from-[#FB923C] via-[#F97316] to-[#EA580C]',
      shadow: 'shadow-[0_8px_20px_rgba(249,115,22,0.28)]',
    },
    blue: {
      bg: 'bg-gradient-to-br from-[#3B82F6] via-[#2563EB] to-[#1D4ED8]',
      shadow: 'shadow-[0_8px_20px_rgba(37,99,235,0.28)]',
    },
    pink: {
      bg: 'bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#DB2777]',
      shadow: 'shadow-[0_8px_20px_rgba(236,72,153,0.28)]',
    },
    peach: {
      bg: 'bg-gradient-to-br from-[#F43F5E] via-[#EC4899] to-[#DB2777]',
      shadow: 'shadow-[0_8px_20px_rgba(236,72,153,0.28)]',
    },
    teal: {
      bg: 'bg-gradient-to-br from-[#2DD4BF] via-[#06B6D4] to-[#0D9488]',
      shadow: 'shadow-[0_8px_20px_rgba(6,182,212,0.28)]',
    },
  };

  const style = gradientMap[variant] || gradientMap.blue;

  return (
    <div
      onClick={onClick}
      className={`rounded-2xl p-4 sm:p-5 text-white relative overflow-hidden transition-all duration-200 hover:-translate-y-1 flex flex-col justify-between min-h-[126px] ${style.bg} ${style.shadow} ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      {/* Subtle decorative sparkline wave SVG at bottom (matching reference KPI cards) */}
      <svg
        viewBox="0 0 200 50"
        preserveAspectRatio="none"
        className="absolute bottom-0 left-0 right-0 w-full h-11 opacity-25 pointer-events-none"
      >
        <path
          d="M0,42 Q25,35 45,30 T90,26 T135,16 T175,18 L200,8 L200,50 L0,50 Z"
          fill="rgba(255,255,255,0.45)"
        />
        <path
          d="M0,42 Q25,35 45,30 T90,26 T135,16 T175,18 L200,8"
          fill="none"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="2.5"
        />
      </svg>

      {/* Top Row: Title + Translucent Icon Box */}
      <div className="flex items-start justify-between gap-2 relative z-10">
        <div className="min-w-0">
          <p className="text-[11px] sm:text-xs font-semibold text-white/90 leading-tight">
            {title}
          </p>
          <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white mt-1.5 leading-none truncate">
            {value}
          </h3>
        </div>

        <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur-sm border border-white/25 flex items-center justify-center flex-shrink-0">
          <Icon className="w-5 h-5 text-white stroke-[2.2]" />
        </div>
      </div>

      {/* Bottom Row: Trend / Subtitle */}
      <div className="relative z-10 mt-3 pt-1 flex items-center justify-between gap-2 text-[11px] font-semibold text-white/95">
        <span className="truncate">
          {trend?.value ? `▲ ${trend.value}` : subtitle || ''}
        </span>
        {trend?.value && subtitle && (
          <span className="text-[10px] text-white/80 truncate hidden sm:inline">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
};
