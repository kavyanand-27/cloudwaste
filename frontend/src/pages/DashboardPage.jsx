import { requestMessage, analysisNotice } from '../services/outcomes';
import { useWindowRefresh } from '../services/useWindowRefresh';
import { useCallback, useRef, useState } from 'react';
import { Play, Database } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Button from '../components/ui/Button';
import Panel from '../components/ui/Panel';
import { Skeleton } from '../components/ui/Loader';
import { EmptyState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/useToast';
import { analysisApi, dashboardApi, demoApi } from '../services/api';
import KpiCards from '../components/dashboard/KpiCards';
import SpendStreamCard from '../components/dashboard/SpendStreamCard';
import ProviderComparisonChart from '../components/dashboard/ProviderComparisonChart';
import ClassificationDonutChart from '../components/dashboard/ClassificationDonutChart';
import UtilizationHeatmap from '../components/dashboard/UtilizationHeatmap';
import OpportunitiesTable from '../components/dashboard/OpportunitiesTable';

export default function DashboardPage() {
  const [summary, setSummary] = useState(null);
  const [heatmap, setHeatmap] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [runningAnalysis, setRunningAnalysis] = useState(false);
  const [seedingDemo, setSeedingDemo] = useState(false);

  const generation = useRef(0);
  const { addToast } = useToast();

  const loadDashboard = useCallback(async () => {
    const request = ++generation.current;
    try {
      const [summaryData, heatmapData] = await Promise.all([
        dashboardApi.getSummary(),
        dashboardApi.getHeatmap(30, 20),
      ]);
      if (request !== generation.current) return;
      setError('');
      setSummary(summaryData);
      setHeatmap(heatmapData);
    } catch (err) {
      if (generation.current !== request) return;
      setError(requestMessage(err, 'Failed to load dashboard data.'));
    } finally {
      if (generation.current === request) setLoading(false);
    }
  }, []);

  useWindowRefresh(loadDashboard);

  const handleRunAnalysis = async () => {
    if (runningAnalysis) return;
    setRunningAnalysis(true);
    try {
      const res = await analysisApi.runAll(30);
      addToast(...analysisNotice(res));
      await loadDashboard();
    } catch (err) {
      addToast(requestMessage(err, 'Analysis failed.'), 'error');
    } finally {
      setRunningAnalysis(false);
    }
  };

  const handleLoadDemo = async () => {
    if (seedingDemo) return;
    setSeedingDemo(true);
    try {
      const res = await demoApi.seed();
      addToast(
        `Synthetic demo loaded: ${res.createdResources} new, ${res.existingResources} existing.`,
        'success'
      );
      await loadDashboard();
    } catch (err) {
      addToast(requestMessage(err, 'Failed to load demo data.'), 'error');
    } finally {
      setSeedingDemo(false);
    }
  };

  const latestAnalyzedAt = summary?.recentAnalyses?.[0]?.analyzedAt
    ? new Date(summary.recentAnalyses[0].analyzedAt).toLocaleString()
    : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Executive Overview"
        description={
          latestAnalyzedAt
            ? `Last analyzed: ${latestAnalyzedAt} · Advisory estimates only`
            : 'Cloud resource utilization, waste classification, and estimated savings'
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleLoadDemo}
              loading={seedingDemo}
              disabled={runningAnalysis}
            >
              <Database className="w-3.5 h-3.5" />
              Load Demo Data
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleRunAnalysis}
              loading={runningAnalysis}
              disabled={seedingDemo || (summary?.totalResources || 0) === 0}
            >
              <Play className="w-3.5 h-3.5" />
              Run Analysis
            </Button>
          </>
        }
      />

      {loading && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-28 w-full rounded-lg" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Skeleton className="h-72 lg:col-span-8 rounded-lg" />
            <Skeleton className="h-72 lg:col-span-4 rounded-lg" />
          </div>
        </div>
      )}

      {!loading && error && (
        <ErrorState title={summary ? "Refresh failed. Showing the last loaded data." : "Dashboard unavailable"} message={error} onRetry={loadDashboard} />
      )}

      {!loading && summary && summary.totalResources === 0 && (
        <Panel>
          <EmptyState
            title="Your CloudWaste workspace is empty"
            description="Load the 12-resource synthetic demonstration dataset (AWS, Azure, GCP) or add your own cloud resources in Resource Inventory."
            action={
              <Button
                variant="primary"
                size="md"
                onClick={handleLoadDemo}
                loading={seedingDemo}
              >
                <Database className="w-4 h-4" />
                Load Synthetic Demo Data
              </Button>
            }
          />
        </Panel>
      )}

      {!loading && summary && summary.totalResources > 0 && (
        <>
          <SpendStreamCard summary={summary} />
          {summary?.staleResources > 0 && (
            <p role="status" className="text-sm text-amber-300">
              Reanalysis required for {summary.staleResources} resource(s). These estimates are excluded from savings. Select Run Analysis to refresh.
            </p>
          )}
          <KpiCards summary={summary} />
          <p className="text-xs text-[#94A3B8]">
            User-marked implemented estimate: ${Number(summary.spending.userMarkedImplementedMonthlyEstimate).toFixed(2)}/mo.
            No billing verification. Excluded from potential savings.
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <ProviderComparisonChart
              spendingByProvider={summary.distributions?.spendingByProvider}
              savingsByProvider={summary.distributions?.savingsByProvider}
            />
            <ClassificationDonutChart
              distribution={summary.distributions?.classification}
              analyzedResources={summary.analyzedResources}
              totalResources={summary.totalResources}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <UtilizationHeatmap heatmap={heatmap} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <OpportunitiesTable opportunities={summary.topOptimizationOpportunities} />
          </div>

          <p className="text-[11px] text-[#94A3B8]">
            {summary.spending?.savingsNote}
          </p>
        </>
      )}
    </div>
  );
}
