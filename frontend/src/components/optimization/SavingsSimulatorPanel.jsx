import { AlertTriangle, CheckSquare, Square } from 'lucide-react';
import Panel from '../ui/Panel';
import Button from '../ui/Button';

const fmtUsd = (v) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(v) || 0);

export default function SavingsSimulatorPanel({
  currentMonthlySpending = 0,
  selectedRecommendations = [],
  eligibleFilteredCount = 0,
  onSelectAllEligible,
  onClearSelection,
}) {
  let rightsizingSavings = 0;
  let idleSavings = 0;
  let highRiskCount = 0;
  let prodCount = 0;

  for (const rec of selectedRecommendations) {
    const s = Number(rec.estimatedMonthlySavings) || 0;
    if (rec.classification === 'IDLE') {
      idleSavings += s;
    } else {
      rightsizingSavings += s;
    }
    if (rec.riskLevel === 'High') highRiskCount += 1;
    if (rec.resource?.environment === 'Production') prodCount += 1;
  }

  const totalMonthlySavings = rightsizingSavings + idleSavings;
  const totalAnnualSavings = totalMonthlySavings * 12;
  const projectedMonthlySpending = Math.max(0, currentMonthlySpending - totalMonthlySavings);
  const reductionPercent =
    currentMonthlySpending > 0
      ? (totalMonthlySavings / currentMonthlySpending) * 100
      : 0;

  const spendBarPct =
    currentMonthlySpending > 0
      ? Math.min(100, (projectedMonthlySpending / currentMonthlySpending) * 100)
      : 0;
  const saveBarPct =
    currentMonthlySpending > 0
      ? Math.min(100, (totalMonthlySavings / currentMonthlySpending) * 100)
      : 0;

  return (
    <Panel
      title="Interactive Savings Simulator"
      subtitle="Advisory financial scenario — select eligible Pending/Accepted actions below"
      actions={
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={onSelectAllEligible}
            disabled={eligibleFilteredCount === 0}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Select All Eligible ({eligibleFilteredCount} across filtered pages)
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearSelection}
            disabled={selectedRecommendations.length === 0}
          >
            <Square className="w-3.5 h-3.5" />
            Clear
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3">
            <span className="text-[11px] text-[#94A3B8] block">Selected Actions</span>
            <span className="text-lg font-semibold font-mono-tabular text-[#56C7DF]">
              {selectedRecommendations.length}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3">
            <span className="text-[11px] text-[#94A3B8] block">Selected Monthly Savings</span>
            <span className="text-lg font-semibold font-mono-tabular text-[#34D399]">
              {fmtUsd(totalMonthlySavings)}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3">
            <span className="text-[11px] text-[#94A3B8] block">Selected Annual Savings</span>
            <span className="text-lg font-semibold font-mono-tabular text-[#34D399]">
              {fmtUsd(totalAnnualSavings)}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3">
            <span className="text-[11px] text-[#94A3B8] block">Projected Monthly Spend</span>
            <span className="text-lg font-semibold font-mono-tabular text-[#E8EDF5]">
              {fmtUsd(projectedMonthlySpending)}{' '}
              <span className="text-xs text-[#34D399]">(-{reductionPercent.toFixed(1)}%)</span>
            </span>
          </div>
        </div>

        {/* Visual Spend vs Savings Bar */}
        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between text-[#94A3B8]">
            <span>
              Rightsizing: <strong className="text-[#56C7DF]">{fmtUsd(rightsizingSavings)}</strong>{' '}
              | Conditional Idle: <strong className="text-amber-300">{fmtUsd(idleSavings)}</strong>
            </span>
            <span className="font-mono-tabular">
              Current Spend: {fmtUsd(currentMonthlySpending)}
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-[#0B111C] border border-[#1F2D42] overflow-hidden flex">
            <div
              className="h-full bg-[#56C7DF]"
              style={{ width: `${spendBarPct}%` }}
              title={`Projected Spend: ${fmtUsd(projectedMonthlySpending)}`}
            />
            <div
              className="h-full bg-[#34D399]"
              style={{ width: `${saveBarPct}%` }}
              title={`Estimated Savings: ${fmtUsd(totalMonthlySavings)}`}
            />
          </div>
        </div>

        {(highRiskCount > 0 || prodCount > 0) && (
          <div className="flex items-start gap-2 rounded bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <span>
              Selection includes {highRiskCount} high-risk and {prodCount} production
              recommendation(s). Validate workload impact before acting.
            </span>
          </div>
        )}
      </div>
    </Panel>
  );
}
