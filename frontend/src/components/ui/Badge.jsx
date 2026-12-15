import { useTheme } from '../../context/useTheme';

const CLASSIFICATION_STYLES = {
  IDLE: 'bg-slate-500/20 text-slate-200 border-slate-400/40 html-light-badge-idle',
  UNDERUTILIZED: 'bg-sky-500/20 text-sky-200 border-sky-400/40',
  BURSTY: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  HEALTHY: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  OVERLOADED: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
  INSUFFICIENT_DATA: 'bg-slate-600/30 text-slate-300 border-slate-500/40',
};

const LIGHT_CLASSIFICATION_STYLES = {
  IDLE: 'bg-slate-100 text-slate-800 border-slate-300',
  UNDERUTILIZED: 'bg-sky-100 text-sky-900 border-sky-300',
  BURSTY: 'bg-amber-100 text-amber-900 border-amber-300',
  HEALTHY: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  OVERLOADED: 'bg-rose-100 text-rose-900 border-rose-300',
  INSUFFICIENT_DATA: 'bg-slate-200 text-slate-800 border-slate-300',
};

const RISK_STYLES = {
  Low: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/40',
  Medium: 'bg-amber-500/20 text-amber-200 border-amber-400/40',
  High: 'bg-rose-500/20 text-rose-200 border-rose-400/40',
};

const LIGHT_RISK_STYLES = {
  Low: 'bg-emerald-100 text-emerald-900 border-emerald-300',
  Medium: 'bg-amber-100 text-amber-900 border-amber-300',
  High: 'bg-rose-100 text-rose-900 border-rose-300',
};

export function ClassificationBadge({ classification }) {
  const isLight = useTheme().theme === 'light';
  const map = isLight ? LIGHT_CLASSIFICATION_STYLES : CLASSIFICATION_STYLES;
  const style = map[classification] || map.INSUFFICIENT_DATA;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono-tabular font-medium border ${style}`}
    >
      {classification}
    </span>
  );
}

export function RiskBadge({ riskLevel }) {
  const isLight = useTheme().theme === 'light';
  const map = isLight ? LIGHT_RISK_STYLES : RISK_STYLES;
  const style = map[riskLevel] || map.Low;
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-medium border ${style}`}
    >
      {riskLevel} Risk
    </span>
  );
}
