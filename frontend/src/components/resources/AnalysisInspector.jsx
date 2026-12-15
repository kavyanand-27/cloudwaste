import { AlertTriangle } from 'lucide-react';
import Panel from '../ui/Panel';
import { ClassificationBadge, RiskBadge } from '../ui/Badge';

export default function AnalysisInspector({ recommendation }) {
  if (!recommendation) return null;

  return (
    <Panel
      title="Explainable Analysis Inspector"
      subtitle="Advisory-only classification and supporting evidence"
      actions={<ClassificationBadge classification={recommendation.classification} />}
    >
      <div className="space-y-4 text-xs">
        <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3 space-y-1.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
            Recommended Action
          </div>
          <p className="text-sm font-medium text-[#E8EDF5]">
            {recommendation.recommendedAction}
          </p>
          <p className="text-[#94A3B8] leading-relaxed">{recommendation.explanation}</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Heuristic Confidence</span>
            <span className="text-base font-semibold font-mono-tabular text-[#56C7DF]">
              {recommendation.heuristicConfidenceScore}/100
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Risk Level</span>
            <div className="mt-1">
              <RiskBadge riskLevel={recommendation.riskLevel} />
            </div>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Effort</span>
            <span className="text-sm font-semibold text-[#E8EDF5]">
              {recommendation.implementationEffort || 'Medium'}
            </span>
          </div>
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-2.5">
            <span className="text-[11px] text-[#94A3B8] block">Priority Score</span>
            <span className="text-base font-semibold font-mono-tabular text-[#E8EDF5]">
              {recommendation.priorityScore} / 100
            </span>
          </div>
        </div>

        <p className="text-[11px] text-[#94A3B8]">
          {recommendation.confidenceNote ||
            'Confidence score is a heuristic indicator, not a calibrated probability.'}
        </p>

        {recommendation.warnings?.length > 0 && (
          <div className="space-y-1.5">
            {recommendation.warnings.map((w, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2 rounded bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-[11px] text-amber-200"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Panel>
  );
}
