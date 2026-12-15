import { useState } from 'react';
import { Modal, ConfirmDialog } from '../ui/Modal';
import Button from '../ui/Button';
import AnalysisInspector from '../resources/AnalysisInspector';
import CapacityComparison from '../resources/CapacityComparison';

const STATUS_DESCRIPTIONS = {
  Pending: 'Awaiting review.',
  Accepted: 'User intends to review or implement this recommendation.',
  Dismissed: 'Excluded from the current optimization plan.',
  Implemented: 'User-marked implementation. Estimated savings have no billing verification.',
};

export default function RecommendationDetailModal({
  open,
  onClose,
  recommendation,
  onUpdateStatus,
}) {
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [failed, setFailed] = useState(false);
  const [updating, setUpdating] = useState(false);

  if (!recommendation) return null;

  const handleConfirmStatus = async () => {
    if (updating || !confirmTarget) return;
    setUpdating(true);
    try {
      const saved = await onUpdateStatus(recommendation._id, confirmTarget);
      setFailed(saved === false);
    } catch {
      setFailed(true);
    } finally {
      setConfirmTarget(null);
      setUpdating(false);
    }
  };

  return (
    <>
      <Modal
        busy={updating}
        open={open}
        onClose={onClose}
        title={`Recommendation — ${recommendation.resource?.resourceName || 'Resource'}`}
        maxWidth="max-w-3xl"
      >
        <div className="space-y-4 max-h-[75vh] overflow-y-auto pr-1">
          <AnalysisInspector recommendation={recommendation} />

          <CapacityComparison
            resource={recommendation.resource}
            recommendation={recommendation}
            statistics={recommendation.evidence}
          />

          {failed && <p role="alert" className="text-rose-300">Could not confirm the status change. Refresh before retrying.</p>}
          <div className="bg-[#0B111C] border border-[#1F2D42] rounded-md p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-semibold text-[#E8EDF5] block">
                  Action Status: {recommendation.actionStatus}
                </span>
                <span className="text-[11px] text-[#94A3B8]">
                  {STATUS_DESCRIPTIONS[recommendation.actionStatus]} Changing status does not
                  modify live cloud infrastructure.
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {['Pending', 'Accepted', 'Dismissed', 'Implemented'].map((status) => (
                  <Button
                    key={status}
                    variant={
                      recommendation.actionStatus === status ? 'primary' : 'secondary'
                    }
                    size="sm"
                    disabled={recommendation.actionStatus === status}
                    onClick={() => setConfirmTarget(status)}
                  >
                    {status}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        onClose={() => setConfirmTarget(null)}
        onConfirm={handleConfirmStatus}
        title={`Mark as ${confirmTarget}`}
        message={`${
          STATUS_DESCRIPTIONS[confirmTarget] || ''
        } This is an advisory status update only and will not modify cloud infrastructure.`}
        confirmLabel={`Set ${confirmTarget}`}
        loading={updating}
      />
    </>
  );
}
