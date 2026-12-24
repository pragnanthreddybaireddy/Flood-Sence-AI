import { AlertTriangle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';
import type { RiskLevel } from '../lib/floodModel';

interface RiskLabelProps {
  level: RiskLevel;
  score?: number;
  showIcon?: boolean;
  className?: string;
}

const STYLE_MAP: Record<RiskLevel, string> = {
  Low: 'text-emerald-400',
  Moderate: 'text-amber-400',
  High: 'text-orange-400',
  Critical: 'text-red-400',
};

const ICON_MAP = {
  Low: CheckCircle2,
  Moderate: Info,
  High: AlertTriangle,
  Critical: ShieldAlert,
};

/**
 * Dual-coded risk level indicator (explicit text label + icon glyph, never color-only or decorative pill box).
 */
export function RiskLabel({ level, score, showIcon = true, className = '' }: RiskLabelProps) {
  const Icon = ICON_MAP[level];
  return (
    <span className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${STYLE_MAP[level]} ${className}`}>
      {showIcon && <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
      <span>{level}</span>
      {typeof score === 'number' && (
        <span className="font-mono text-slate-300 tabular-nums">· {score.toFixed(1)}</span>
      )}
    </span>
  );
}
