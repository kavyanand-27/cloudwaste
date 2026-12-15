import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import Panel from '../ui/Panel';
import { ClassificationBadge, RiskBadge } from '../ui/Badge';
import { EmptyState } from '../ui/States';

export default function OpportunitiesTable({ opportunities = [] }) {
  return (
    <Panel
      title="Prioritized Optimization Opportunities"
      subtitle="Top active Pending/Accepted recommendations sorted by priority score"
      className="lg:col-span-12"
      noPadding
      actions={
        <Link
          to="/optimization"
          className="inline-flex items-center gap-1 text-xs font-medium text-[#56C7DF] hover:underline"
        >
          Open Optimization Center
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      }
    >
      {opportunities.length === 0 ? (
        <div className="p-5">
          <EmptyState
            title="No pending optimization opportunities"
            description="Run analysis on resources with sufficient historical data to surface savings opportunities."
          />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]/60">
                <th className="py-2.5 px-4 font-medium">Resource</th>
                <th className="py-2.5 px-3 font-medium">Provider</th>
                <th className="py-2.5 px-3 font-medium">Classification</th>
                <th className="py-2.5 px-3 font-medium">Recommended Action</th>
                <th className="py-2.5 px-3 font-medium text-right">Est. Savings/mo</th>
                <th className="py-2.5 px-3 font-medium text-right">Heuristic score</th>
                <th className="py-2.5 px-3 font-medium">Risk</th>
                <th className="py-2.5 px-4 font-medium text-right">Priority</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1F2D42]">
              {opportunities.map((rec) => (
                <tr key={rec._id} className="hover:bg-[#101826]/40">
                  <td className="py-3 px-4 font-medium text-[#E8EDF5]">
                    {rec.resource?._id ? (
                      <Link
                        to={`/resources/${rec.resource._id}`}
                        className="hover:text-[#56C7DF] hover:underline"
                      >
                        {rec.resource.resourceName}
                      </Link>
                    ) : (
                      rec.resource?.resourceName || 'Unknown Resource'
                    )}
                  </td>
                  <td className="py-3 px-3 font-mono-tabular text-[#94A3B8]">
                    {rec.resource?.cloudProvider || '--'}
                  </td>
                  <td className="py-3 px-3">
                    <ClassificationBadge classification={rec.classification} />
                  </td>
                  <td className="py-3 px-3 text-[#94A3B8] max-w-xs truncate">
                    {rec.recommendedAction}
                    {rec.classification === 'IDLE' && (
                      <span className="ml-1.5 text-[10px] text-amber-300 font-mono-tabular">
                        (Conditional)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#34D399]">
                    ${Number(rec.estimatedMonthlySavings || 0).toFixed(2)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono-tabular text-[#E8EDF5]">
                    {rec.heuristicConfidenceScore}/100
                  </td>
                  <td className="py-3 px-3">
                    <RiskBadge riskLevel={rec.riskLevel} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold text-[#56C7DF]">
                    {rec.priorityScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
