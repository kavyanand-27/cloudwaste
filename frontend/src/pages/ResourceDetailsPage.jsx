import { requestMessage } from '../services/outcomes';
import { useWindowRefresh } from '../services/useWindowRefresh';
import { useCallback, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Play, AlertCircle } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { ClassificationBadge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Loader';
import { ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/useToast';
import { analysisApi, metricsApi, resourcesApi } from '../services/api';
import UtilizationCharts from '../components/resources/UtilizationCharts';
import StatisticalBreakdown from '../components/resources/StatisticalBreakdown';
import AnalysisInspector from '../components/resources/AnalysisInspector';
import CapacityComparison from '../components/resources/CapacityComparison';
import ManualMetricsSection from '../components/resources/ManualMetricsSection';

export default function ResourceDetailsPage() {
  const { id } = useParams();
  if (!/^[a-f0-9]{24}$/i.test(id)) return <Link to="/resources">Invalid resource ID. Back to Resource Inventory</Link>;
  return <Details key={id} id={id} />;
}

function Details({ id }) {
  const [resource, setResource] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [isStale, setIsStale] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const generation = useRef(0);
  const { addToast } = useToast();

  const loadResourceDetails = useCallback(async () => {
    const request = ++generation.current;
    try {
      const [resData, metricsData] = await Promise.all([
        resourcesApi.getById(id),
        metricsApi.list(id, { view: 'details' }),
      ]);
      const analysisData = await analysisApi.getResource(id).catch(error => {
        if (error.response?.status === 404) return null;
        throw error;
      });
      if (generation.current !== request) return;
      setError('');
      setResource(resData.resource);
      setMetrics(metricsData.metrics || []);
      setAnalysis(analysisData);
      setIsStale(Boolean(analysisData?.isStale));
    } catch (err) {
      if (generation.current !== request) return;
      setError(
        requestMessage(err, 'Unable to load resource details.')
      );
    } finally {
      if (generation.current === request) setLoading(false);
    }
  }, [id]);

  useWindowRefresh(loadResourceDetails);

  const handleRunAnalysis = async () => {
    if (analyzing) return;
    setAnalyzing(true);
    try {
      await analysisApi.runResource(id, 30);
      await loadResourceDetails();
      addToast('Resource analysis completed.', 'success');
    } catch (err) {
      addToast(requestMessage(err, 'Analysis failed.'), 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddMetric = async (payload) => {
    await metricsApi.create(id, payload);
    setIsStale(true);
    await loadResourceDetails();
    addToast('Daily metric added. Run analysis to refresh recommendations.', 'info');
  };

  const handleDeleteMetric = async (metricId) => {
    await metricsApi.remove(id, metricId);
    setIsStale(true);
    await loadResourceDetails();
    addToast('Metric deleted. Run analysis to refresh recommendations.', 'info');
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-14 w-full rounded-lg" />
        <Skeleton className="h-80 w-full rounded-lg" />
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="space-y-4">
        <Link
          to="/resources"
          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#56C7DF]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Resource Inventory
        </Link>
        <ErrorState
          title="Resource unavailable"
          message={error || 'Resource not found.'}
          onRetry={loadResourceDetails}
        />
      </div>
    );
  }

  const rec = isStale ? null : analysis?.recommendation;

  return (
    <div className="space-y-5">
      <div>
        <Link
          to="/resources"
          className="inline-flex items-center gap-1.5 text-xs text-[#94A3B8] hover:text-[#56C7DF] mb-3"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Resource Inventory
        </Link>

        <PageHeader
          title={resource.resourceName}
          description={`${resource.cloudProvider} · ${resource.instanceType} · ${resource.region} · ${resource.environment} · $${Number(
            resource.monthlyCostUsd
          ).toFixed(2)}/mo`}
          actions={
            <div className="flex items-center gap-2.5">
              {rec ? (
                <ClassificationBadge classification={rec.classification} />
              ) : (
                <span className="text-xs font-mono-tabular text-[#64748B]">
                  {isStale ? 'Reanalysis required' : 'Not Analyzed'}
                </span>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={handleRunAnalysis}
                loading={analyzing}
              >
                <Play className="w-3.5 h-3.5" />
                Run Analysis
              </Button>
            </div>
          }
        />
      </div>

      {isStale && (
        <div className="flex items-center justify-between gap-3 rounded-md bg-amber-500/10 border border-amber-500/30 px-4 py-2.5 text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              This analysis is outdated. Savings are excluded until you select{' '}
              <strong>Run Analysis</strong> to refresh.
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <UtilizationCharts metrics={metrics} />
          <ManualMetricsSection
            metrics={metrics}
            onAddMetric={handleAddMetric}
            onDeleteMetric={handleDeleteMetric}
          />
        </div>

        <div className="lg:col-span-5 space-y-5">
          {rec ? (
            <>
              <AnalysisInspector recommendation={rec} />
              <CapacityComparison
                resource={resource}
                recommendation={rec}
                statistics={analysis?.statistics}
              />
              <StatisticalBreakdown
                statistics={analysis?.statistics}
                completeness={analysis?.completeness}
              />
            </>
          ) : (
            <Panel title="Analysis Pending">
              <p className="text-xs text-[#94A3B8] mb-4">
                Click <strong>Run Analysis</strong>{' '}
                to evaluate historical utilization and generate an advisory recommendation.
              </p>
              <Button variant="primary" size="sm" onClick={handleRunAnalysis} loading={analyzing}>
                <Play className="w-3.5 h-3.5" />
                Run Analysis Now
              </Button>
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}
