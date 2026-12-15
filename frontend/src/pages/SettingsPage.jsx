import { useEffect, useState } from 'react';
import { ErrorState } from '../components/ui/States';
import { LogOut } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { useAuth } from '../context/useAuth';
import { dashboardApi } from '../services/api';

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const [summary, setSummary] = useState(null);

  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    dashboardApi.getSummary()
      .then(data => { if (current) setSummary(data); })
      .catch(() => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [attempt]);

  const latestAnalyzedAt = summary?.recentAnalyses?.[0]?.analyzedAt
    ? new Date(summary.recentAnalyses[0].analyzedAt).toLocaleString()
    : 'No analysis run yet';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings & Methodology"
        description="Account details, workspace summary, and CloudWaste analysis methodology."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Panel
          title="Account Information"
          actions={
            <Button variant="danger" size="sm" onClick={logout}>
              <LogOut className="w-3.5 h-3.5" />
              Sign Out
            </Button>
          }
        >
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Name</dt>
              <dd className="text-[#E8EDF5] font-medium">{user?.name || '--'}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Email</dt>
              <dd className="text-[#E8EDF5] font-mono-tabular">{user?.email || '--'}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Account Created</dt>
              <dd className="text-[#E8EDF5] font-mono-tabular">
                {user?.createdAt ? new Date(user.createdAt).toLocaleDateString() : '--'}
              </dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-[#94A3B8]">Authentication Status</dt>
              <dd className="text-[#34D399] font-medium">Authenticated (JWT)</dd>
            </div>
          </dl>
        </Panel>

        <Panel title="Workspace Information">
          {failed ? <ErrorState title="Workspace summary unavailable" message="Check the connection and retry."
            onRetry={() => { setFailed(false); setAttempt(n => n + 1); }} />
            : !summary ? <p role="status" className="text-slate-300">Loading workspace...</p> :
          <dl className="space-y-2.5 text-xs">
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Total Cloud Resources</dt>
              <dd className="text-[#E8EDF5] font-mono-tabular">
                {summary?.totalResources ?? '--'}
              </dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Latest Analysis</dt>
              <dd className="text-[#E8EDF5] font-mono-tabular">{latestAnalyzedAt}</dd>
            </div>
            <div className="flex justify-between py-1.5 border-b border-[#1F2D42]">
              <dt className="text-[#94A3B8]">Demo Dataset</dt>
              <dd className="text-[#94A3B8]">12 synthetic resources (AWS, Azure, GCP)</dd>
            </div>
            <div className="flex justify-between py-1.5">
              <dt className="text-[#94A3B8]">Application Version</dt>
              <dd className="text-[#E8EDF5] font-mono-tabular">CloudWaste v1.0.0</dd>
            </div>
          </dl>}
        </Panel>

        <Panel title="Analysis Methodology">
          <ul className="space-y-2 text-xs text-[#94A3B8] list-disc pl-4">
            <li>
              <strong className="text-[#E8EDF5]">Analysis Window:</strong> Default 30 UTC calendar
              days; minimum 7 unique daily records and 70% completeness required.
            </li>
            <li>
              <strong className="text-[#E8EDF5]">Classification Thresholds:</strong> IDLE (&lt;5%
              CPU, &lt;10% Mem, &ge;90% joint low days), UNDERUTILIZED (&lt;20% CPU, &lt;30% Mem),
              BURSTY (spikes &ge;80% CPU / &ge;85% Mem), OVERLOADED (sustained &ge;75% CPU / &ge;80%
              Mem).
            </li>
            <li>
              <strong className="text-[#E8EDF5]">P95 Calculation:</strong> R-7 linear
              interpolation on daily observations; confidence is a heuristic 0–100 indicator.
            </li>
            <li>
              <strong className="text-[#E8EDF5]">Rightsizing Safety Limits:</strong> Projected P95
              CPU &le;70%, P95 Memory &le;75%, Max CPU/Memory &le;90%.
            </li>
          </ul>
        </Panel>

        <Panel title="Application Limitations">
          <ul className="space-y-2 text-xs text-[#94A3B8] list-disc pl-4">
            <li>Historical daily utilization only — no real-time cloud monitoring.</li>
            <li>Advisory-only platform — never automatically modifies cloud infrastructure.</li>
            <li>Pricing catalogue uses illustrative demonstration rates (730 hrs/month).</li>
            <li>Estimated savings are projections, not guaranteed billing reductions.</li>
            <li>Daily averages and P95 cannot capture unrecorded intraday spikes.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
