import { Info } from 'lucide-react';
import Panel from '../ui/Panel';
import Tooltip from '../ui/Tooltip';

const fmt = (val) => (val === null || val === undefined ? '--' : `${Number(val).toFixed(1)}%`);

export default function StatisticalBreakdown({ statistics, completeness }) {
  if (!statistics || !completeness) return null;
  const { cpu, memory } = statistics;

  return (
    <Panel
      title="Statistical Analysis & Completeness"
      subtitle="Daily observations cannot capture unrecorded intraday spikes"
    >
      <div className="space-y-4 text-xs">
        {/* Completeness */}
        <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[#94A3B8]">Data Completeness</span>
            <span className="font-mono-tabular font-semibold text-[#E8EDF5]">
              {completeness.availableDays} / {completeness.expectedDays} days (
              {Number(completeness.dataCompletenessPercent).toFixed(1)}%)
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-[#151F2E] overflow-hidden">
            <div
              className={`h-full ${
                completeness.isReliableForOptimization ? 'bg-[#34D399]' : 'bg-amber-400'
              }`}
              style={{ width: `${Math.min(100, completeness.dataCompletenessPercent)}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-[#94A3B8]">
            <span>Missing days: {completeness.missingDays}</span>
            <span>
              {completeness.isReliableForOptimization
                ? 'Reliable for optimization'
                : 'Insufficient completeness (<70% or <7 days)'}
            </span>
          </div>
        </div>

        {/* CPU & Memory Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1F2D42] text-[#94A3B8]">
                <th className="py-2 font-medium">Metric</th>
                <th className="py-2 font-medium text-right">CPU</th>
                <th className="py-2 font-medium text-right">Memory</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2D42] font-mono-tabular">
              <tr>
                <td className="py-2 text-[#94A3B8] font-sans">Mean</td>
                <td className="py-2 text-right text-[#E8EDF5]">{fmt(cpu?.mean)}</td>
                <td className="py-2 text-right text-[#E8EDF5]">{fmt(memory?.mean)}</td>
              </tr>
              <tr>
                <td className="py-2 text-[#94A3B8] font-sans">Min / Max</td>
                <td className="py-2 text-right text-[#E8EDF5]">
                  {fmt(cpu?.min)} / {fmt(cpu?.max)}
                </td>
                <td className="py-2 text-right text-[#E8EDF5]">
                  {fmt(memory?.min)} / {fmt(memory?.max)}
                </td>
              </tr>
              <tr>
                <td className="py-2 text-[#94A3B8] font-sans inline-flex items-center gap-1">
                  P95
                  <Tooltip content="95th percentile using linear interpolation (95% of days are at or below this value).">
                    <Info className="w-3 h-3 text-[#64748B]" />
                  </Tooltip>
                </td>
                <td className="py-2 text-right text-[#56C7DF]">{fmt(cpu?.p95)}</td>
                <td className="py-2 text-right text-[#9B8AFB]">{fmt(memory?.p95)}</td>
              </tr>
              <tr>
                <td className="py-2 text-[#94A3B8] font-sans inline-flex items-center gap-1">
                  Std Dev
                  <Tooltip content="Population standard deviation measuring day-to-day volatility.">
                    <Info className="w-3 h-3 text-[#64748B]" />
                  </Tooltip>
                </td>
                <td className="py-2 text-right text-[#E8EDF5]">{fmt(cpu?.stdDev)}</td>
                <td className="py-2 text-right text-[#E8EDF5]">{fmt(memory?.stdDev)}</td>
              </tr>
              <tr>
                <td className="py-2 text-[#94A3B8] font-sans">Low / High Days</td>
                <td className="py-2 text-right text-[#E8EDF5]">
                  {cpu?.lowUtilizationDays ?? 0} / {cpu?.highUtilizationDays ?? 0}
                </td>
                <td className="py-2 text-right text-[#E8EDF5]">
                  {memory?.lowUtilizationDays ?? 0} / {memory?.highUtilizationDays ?? 0}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </Panel>
  );
}
