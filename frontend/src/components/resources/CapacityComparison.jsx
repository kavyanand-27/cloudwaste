import Panel from '../ui/Panel';

export default function CapacityComparison({ resource, recommendation, statistics }) {
  if (!resource || !recommendation) return null;

  const isIdle = recommendation.classification === 'IDLE';
  const hasSuggested = Boolean(recommendation.suggestedInstanceType);
  const proj = recommendation.projectedUtilization;

  return (
    <Panel
      title="Before & After Capacity Comparison"
      subtitle={
        hasSuggested
          ? 'Projected utilization against safety limits (P95 CPU ≤70%, P95 Mem ≤75%, Max ≤90%)'
          : isIdle
          ? 'Conditional compute-only shutdown scenario'
          : 'Instance rightsizing assessment'
      }
    >
      <div className="space-y-4 text-xs">
        {hasSuggested ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#1F2D42] text-[#94A3B8]">
                  <th className="py-2 font-medium">Attribute</th>
                  <th className="py-2 font-medium text-right">Current</th>
                  <th className="py-2 font-medium text-right text-[#34D399]">Suggested</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2D42] font-mono-tabular">
                <tr>
                  <td className="py-2 text-[#94A3B8] font-sans">Instance Type</td>
                  <td className="py-2 text-right text-[#E8EDF5]">{resource.instanceType}</td>
                  <td className="py-2 text-right text-[#34D399] font-semibold">
                    {recommendation.suggestedInstanceType}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#94A3B8] font-sans">Monthly Cost</td>
                  <td className="py-2 text-right text-[#E8EDF5]">
                    ${Number(recommendation.currentMonthlyCost).toFixed(2)}
                  </td>
                  <td className="py-2 text-right text-[#34D399]">
                    ${Number(recommendation.estimatedOptimizedMonthlyCost).toFixed(2)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#94A3B8] font-sans">P95 CPU</td>
                  <td className="py-2 text-right text-[#E8EDF5]">
                    {statistics?.cpu?.p95 !== null ? `${statistics.cpu.p95.toFixed(1)}%` : '--'}
                  </td>
                  <td className="py-2 text-right text-[#56C7DF]">
                    {proj ? `${proj.projectedP95CpuPercent}%` : '--'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 text-[#94A3B8] font-sans">P95 Memory</td>
                  <td className="py-2 text-right text-[#E8EDF5]">
                    {statistics?.memory?.p95 !== null
                      ? `${statistics.memory.p95.toFixed(1)}%`
                      : '--'}
                  </td>
                  <td className="py-2 text-right text-[#9B8AFB]">
                    {proj ? `${proj.projectedP95MemoryPercent}%` : '--'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-[#94A3B8]">
            {isIdle
              ? 'No smaller instance suggested; conditional compute-only shutdown scenario applies.'
              : 'No cheaper compatible instance is recommended for this resource.'}
          </p>
        )}

        <div className="grid grid-cols-3 gap-2.5 pt-1">
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Est. Monthly Savings</span>
            <span className="text-sm font-semibold font-mono-tabular text-[#34D399]">
              ${Number(recommendation.estimatedMonthlySavings || 0).toFixed(2)}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Est. Annual Savings</span>
            <span className="text-sm font-semibold font-mono-tabular text-[#34D399]">
              ${Number(recommendation.estimatedAnnualSavings || 0).toFixed(2)}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Savings %</span>
            <span className="text-sm font-semibold font-mono-tabular text-[#E8EDF5]">
              {Number(recommendation.savingsPercent || 0).toFixed(1)}%
            </span>
          </div>
        </div>
      </div>
    </Panel>
  );
}
