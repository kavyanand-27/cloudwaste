import { metricDay } from '../../../../shared/metricDate.mjs';
import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import Panel from '../ui/Panel';
import Input from '../ui/Input';
import Button from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';

export default function ManualMetricsSection({
  metrics = [],
  onAddMetric,
  onDeleteMetric,
}) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [cpu, setCpu] = useState('');
  const [memory, setMemory] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deletingMetric, setDeletingMetric] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const cpuNum = Number(cpu);
    const memNum = Number(memory);

    if (!metricDay(date)) {
      setError('Enter a valid calendar date.');
      return;
    }
    if (!Number.isFinite(cpuNum) || cpuNum < 0 || cpuNum > 100) {
      setError('CPU utilization must be between 0 and 100.');
      return;
    }
    if (!Number.isFinite(memNum) || memNum < 0 || memNum > 100) {
      setError('Memory utilization must be between 0 and 100.');
      return;
    }

    setSubmitting(true);
    try {
      await onAddMetric({
        date,
        cpuUtilizationPercent: cpuNum,
        memoryUtilizationPercent: memNum,
      });
      setCpu('');
      setMemory('');
    } catch (err) {
      setError(err.response?.status === 409 ? 'A metric already exists for this day.' : 'Could not add the metric. Check your inputs and retry.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (deleting || !deletingMetric) return;
    setDeleting(true);
    try {
      await onDeleteMetric(deletingMetric._id);
      setDeletingMetric(null);
    } catch {
      setDeletingMetric(null);
      setError('Could not confirm deletion. Refresh the metrics before retrying.');
    } finally {
      setDeleting(false);
    }
  };

  const recentMetrics = [...metrics].reverse().slice(0, 15);

  return (
    <Panel
      title="Manual Historical Metrics"
      subtitle="Add or remove daily UTC utilization records (0–100%)"
    >
      <div className="space-y-5">
        {error && (
          <div
            role="alert"
            className="rounded bg-rose-500/10 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Input
            id="metric-date"
            label="UTC Date"
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
          />
          <Input
            id="metric-cpu"
            label="CPU Utilization (%)"
            type="number"
            step="0.1"
            min="0"
            max="100"
            placeholder="0 - 100"
            value={cpu}
            onChange={(e) => setCpu(e.target.value)}
            required
          />
          <Input
            id="metric-mem"
            label="Memory Utilization (%)"
            type="number"
            step="0.1"
            min="0"
            max="100"
            placeholder="0 - 100"
            value={memory}
            onChange={(e) => setMemory(e.target.value)}
            required
          />
          <Button type="submit" variant="primary" size="md" loading={submitting}>
            <Plus className="w-4 h-4" />
            Add Metric
          </Button>
        </form>

        {recentMetrics.length > 0 && (
          <div className="overflow-x-auto border border-[#1F2D42] rounded-md">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]/60">
                  <th className="py-2 px-3 font-medium">UTC Date</th>
                  <th className="py-2 px-3 font-medium text-right">CPU %</th>
                  <th className="py-2 px-3 font-medium text-right">Memory %</th>
                  <th className="py-2 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2D42] font-mono-tabular">
                {recentMetrics.map((m) => (
                  <tr key={m._id} className="hover:bg-[#101826]/40">
                    <td className="py-2 px-3 text-[#E8EDF5]">
                      {new Date(m.date).toISOString().slice(0, 10)}
                    </td>
                    <td className="py-2 px-3 text-right text-[#56C7DF]">
                      {Number(m.cpuUtilizationPercent).toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-right text-[#9B8AFB]">
                      {Number(m.memoryUtilizationPercent).toFixed(1)}%
                    </td>
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => setDeletingMetric(m)}
                        className="p-1 text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                        title="Delete metric"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deletingMetric)}
        onClose={() => setDeletingMetric(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Daily Metric"
        message={`Delete the metric for ${
          deletingMetric ? new Date(deletingMetric.date).toISOString().slice(0, 10) : ''
        }?`}
        confirmLabel="Delete"
        loading={deleting}
      />
    </Panel>
  );
}
