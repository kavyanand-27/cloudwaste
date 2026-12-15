import { requestMessage, analysisNotice } from '../services/outcomes';
import Pagination from '../components/ui/Pagination';
import { useWindowRefresh } from '../services/useWindowRefresh';
import { useCallback, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Search, X, Eye } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { ClassificationBadge, RiskBadge } from '../components/ui/Badge';
import { Skeleton } from '../components/ui/Loader';
import { EmptyState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/useToast';
import { analysisApi, dashboardApi, recommendationsApi } from '../services/api';
import SavingsSimulatorPanel from '../components/optimization/SavingsSimulatorPanel';
import RecommendationDetailModal from '../components/optimization/RecommendationDetailModal';

import { loadCurrentRecommendations, filterRecommendations, selectEligible, isEligibleForSimulator } from '../services/recommendations';

export default function OptimizationPage() {
  const generation = useRef(0);
  const [page, setPage] = useState(1);
  const [recommendations, setRecommendations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [runningAnalysis, setRunningAnalysis] = useState(false);

  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [riskFilter, setRiskFilter] = useState('');
  const [effortFilter, setEffortFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [sortBy, setSortBy] = useState('priorityScore');
  const [sortOrder, setSortOrder] = useState('desc');

  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [inspectingRec, setInspectingRec] = useState(null);

  const { addToast } = useToast();

  const loadOptimizationData = useCallback(async () => {
    const request = ++generation.current;
    try {
      const [items, sumData] = await Promise.all([
        loadCurrentRecommendations(recommendationsApi.list),
        dashboardApi.getSummary(),
      ]);
      if (generation.current !== request) return;
      setError('');
      setInspectingRec(previous => items.find(item => item._id === previous?._id) || null);
      setRecommendations(items);
      setSummary(sumData);

      // Prune any selected IDs that are no longer eligible
      const eligibleIds = new Set(items.filter(isEligibleForSimulator).map((r) => r._id));
      setSelectedIds((prev) => new Set([...prev].filter((id) => eligibleIds.has(id))));
    } catch (err) {
      if (generation.current !== request) return;
      setError(requestMessage(err, 'Failed to load optimization center.'));
    } finally {
      if (generation.current === request) setLoading(false);
    }
  }, []);

  useWindowRefresh(loadOptimizationData);

  const filteredRecommendations = useMemo(
    () => filterRecommendations({ recommendations, search, providerFilter, classFilter, riskFilter, effortFilter, statusFilter, sortBy, sortOrder }),
    [recommendations, search, providerFilter, classFilter, riskFilter, effortFilter, statusFilter, sortBy, sortOrder]
  );
  const totalPages = Math.ceil(filteredRecommendations.length / 25) || 1;
  const currentPage = Math.min(page, totalPages);
  const visible = filteredRecommendations.slice((currentPage - 1) * 25, currentPage * 25);

  const eligibleFiltered = useMemo(
    () => filteredRecommendations.filter(isEligibleForSimulator),
    [filteredRecommendations]
  );

  const selectedRecommendations = useMemo(
    () => recommendations.filter((r) => selectedIds.has(r._id) && isEligibleForSimulator(r)),
    [recommendations, selectedIds]
  );

  const toggleSelection = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAllEligible = () => setSelectedIds(prev => selectEligible(prev, eligibleFiltered));

  const handleClearSelection = () => setSelectedIds(new Set());

  const handleRunAnalysis = async () => {
    if (runningAnalysis) return;
    setRunningAnalysis(true);
    try {
      const res = await analysisApi.runAll(30);
      addToast(...analysisNotice(res));
      await loadOptimizationData();
    } catch (err) {
      addToast(requestMessage(err, 'Analysis failed.'), 'error');
    } finally {
      setRunningAnalysis(false);
    }
  };

  const handleUpdateStatus = async (recId, actionStatus) => {
    try {
      const res = await recommendationsApi.updateStatus(recId, actionStatus);
      setInspectingRec(res.recommendation);
      addToast(`Recommendation marked as ${actionStatus}.`, 'success');
      await loadOptimizationData();
    } catch (err) {
      if (err.response?.status === 409) {
        setInspectingRec(null);
        addToast('Recommendation changed. Refresh and reanalyze before updating.', 'error');
        await loadOptimizationData();
      }
      return false;
    }
  };

  const clearFilters = () => {
    setPage(1);
    setSearch('');
    setProviderFilter('');
    setClassFilter('');
    setRiskFilter('');
    setEffortFilter('');
    setStatusFilter('');
  };

  const highRiskCount = recommendations.filter((r) => r.riskLevel === 'High').length;
  const pendingCount = recommendations.filter((r) => r.actionStatus === 'Pending').length;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Optimization Center"
        description="Advisory estimates exclude dismissed and user-marked implemented actions. Billing savings are unverified."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={handleRunAnalysis}
            loading={runningAnalysis}
          >
            <Play className="w-3.5 h-3.5" />
            Run Analysis
          </Button>
        }
      />

      {loading && <Skeleton className="h-64 w-full rounded-lg" />}
      {!loading && error && (
        <ErrorState
          title="Unable to load Optimization Center"
          message={error}
          onRetry={loadOptimizationData}
        />
      )}

      {!loading && !error && (
        <>
          {summary?.staleResources > 0 && (
            <p role="status" className="text-sm text-amber-300">
              Reanalysis required for {summary.staleResources} resource(s). These estimates are excluded from savings. Select Run Analysis to refresh.
            </p>
          )}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="bg-[#151F2E] border border-[#1F2D42] rounded-lg p-4">
              <span className="text-xs text-[#94A3B8] block">Current Recommendations</span>
              <span className="text-xl font-semibold font-mono-tabular text-[#E8EDF5]">
                {recommendations.length}{' '}
                <span className="text-xs text-[#94A3B8]">({pendingCount} pending)</span>
              </span>
            </div>
            <div className="bg-[#151F2E] border border-[#1F2D42] rounded-lg p-4">
              <span className="text-xs text-[#94A3B8] block">Est. Monthly Savings</span>
              <span className="text-xl font-semibold font-mono-tabular text-[#34D399]">
                ${Number(summary?.spending?.potentialMonthlySavings || 0).toFixed(2)}
              </span>
            </div>
            <div className="bg-[#151F2E] border border-[#1F2D42] rounded-lg p-4">
              <span className="text-xs text-[#94A3B8] block">Est. Annual Savings</span>
              <span className="text-xl font-semibold font-mono-tabular text-[#34D399]">
                ${Number(summary?.spending?.potentialAnnualSavings || 0).toFixed(2)}
              </span>
            </div>
            <div className="bg-[#151F2E] border border-[#1F2D42] rounded-lg p-4">
              <span className="text-xs text-[#94A3B8] block">High-Risk Items</span>
              <span className="text-xl font-semibold font-mono-tabular text-rose-400">
                {highRiskCount}
              </span>
            </div>
          </div>

          <SavingsSimulatorPanel
            currentMonthlySpending={summary?.spending?.currentMonthlySpending || 0}
            selectedRecommendations={selectedRecommendations}
            eligibleFilteredCount={eligibleFiltered.length}
            onSelectAllEligible={handleSelectAllEligible}
            onClearSelection={handleClearSelection}
          />

          {/* Filters */}
          <Panel>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end">
              <Input
                id="opt-search"
                label="Resource"
                placeholder="Search name..."
                value={search}
                onChange={(e) => { setPage(1); setSearch(e.target.value); }}
                rightElement={<Search className="w-3.5 h-3.5 text-[#64748B]" />}
              />
              <Select
                id="opt-provider"
                label="Provider"
                value={providerFilter}
                onChange={(e) => { setPage(1); setProviderFilter(e.target.value); }}
                options={[
                  { value: '', label: 'All' },
                  { value: 'AWS', label: 'AWS' },
                  { value: 'Azure', label: 'Azure' },
                  { value: 'GCP', label: 'GCP' },
                ]}
              />
              <Select
                id="opt-class"
                label="Classification"
                value={classFilter}
                onChange={(e) => { setPage(1); setClassFilter(e.target.value); }}
                options={[
                  { value: '', label: 'All' },
                  { value: 'IDLE', label: 'IDLE' },
                  { value: 'UNDERUTILIZED', label: 'UNDERUTILIZED' },
                  { value: 'BURSTY', label: 'BURSTY' },
                  { value: 'HEALTHY', label: 'HEALTHY' },
                  { value: 'OVERLOADED', label: 'OVERLOADED' },
                  { value: 'INSUFFICIENT_DATA', label: 'INSUFFICIENT_DATA' },
                ]}
              />
              <Select
                id="opt-risk"
                label="Risk"
                value={riskFilter}
                onChange={(e) => { setPage(1); setRiskFilter(e.target.value); }}
                options={[
                  { value: '', label: 'All' },
                  { value: 'Low', label: 'Low' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'High', label: 'High' },
                ]}
              />
              <Select
                id="opt-effort"
                label="Effort"
                value={effortFilter}
                onChange={(e) => { setPage(1); setEffortFilter(e.target.value); }}
                options={[
                  { value: '', label: 'All' },
                  { value: 'Low', label: 'Low' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'High', label: 'High' },
                ]}
              />
              <Select
                id="opt-status"
                label="Status"
                value={statusFilter}
                onChange={(e) => { setPage(1); setStatusFilter(e.target.value); }}
                options={[
                  { value: '', label: 'All' },
                  { value: 'Pending', label: 'Pending' },
                  { value: 'Accepted', label: 'Accepted' },
                  { value: 'Dismissed', label: 'Dismissed' },
                  { value: 'Implemented', label: 'Implemented' },
                ]}
              />
              <div className="flex gap-1.5">
                <Select
                  id="opt-sort"
                  label="Sort"
                  value={`${sortBy}:${sortOrder}`}
                  onChange={(e) => {
                    const [f, o] = e.target.value.split(':');
                    setPage(1);
                    setSortBy(f);
                    setSortOrder(o);
                  }}
                  options={[
                    { value: 'priorityScore:desc', label: 'Priority' },
                    { value: 'estimatedMonthlySavings:desc', label: 'Savings' },
                    { value: 'analyzedAt:desc', label: 'Date' },
                  ]}
                />
                {(search ||
                  providerFilter ||
                  classFilter ||
                  riskFilter ||
                  effortFilter ||
                  statusFilter) && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFilters}
                    title="Clear filters"
                    className="self-end mb-0.5"
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </div>
          </Panel>

          {/* Action Queue */}
          {filteredRecommendations.length === 0 ? (
            <Panel>
              <EmptyState
                title="No matching recommendations"
                description="Adjust your filters or run analysis to generate recommendations."
              />
            </Panel>
          ) : (
            <Panel noPadding>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]/60">
                      <th className="py-2.5 px-3 font-medium w-8">Sim</th>
                      <th className="py-2.5 px-3 font-medium">Resource</th>
                      <th className="py-2.5 px-3 font-medium">Classification</th>
                      <th className="py-2.5 px-3 font-medium">Suggested</th>
                      <th className="py-2.5 px-3 font-medium text-right">Est. Savings/mo</th>
                      <th className="py-2.5 px-3 font-medium">Risk</th>
                      <th className="py-2.5 px-3 font-medium">Status</th>
                      <th className="py-2.5 px-3 font-medium text-right">Priority</th>
                      <th className="py-2.5 px-4 font-medium text-right">Inspect</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F2D42]">
                    {visible.map((rec) => {
                      const eligible = isEligibleForSimulator(rec);
                      const checked = selectedIds.has(rec._id);
                      return (
                        <tr key={rec._id} className="hover:bg-[#101826]/40">
                          <td className="py-3 px-3">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!eligible}
                              onChange={() => toggleSelection(rec._id)}
                              aria-label={`Select ${rec.resource?.resourceName} for simulator`}
                              className="rounded border-[#263345] bg-[#0B111C] text-[#56C7DF] disabled:opacity-30 cursor-pointer"
                            />
                          </td>
                          <td className="py-3 px-3">
                            <Link
                              to={rec.resource?._id ? `/resources/${rec.resource._id}` : '/resources'}
                              className="font-medium text-[#E8EDF5] hover:text-[#56C7DF] hover:underline block"
                            >
                              {rec.resource?.resourceName || 'Resource'}
                            </Link>
                            <span className="text-[11px] text-[#94A3B8]">
                              {rec.resource?.cloudProvider} · {rec.resource?.environment}
                            </span>
                          </td>
                          <td className="py-3 px-3">
                            <ClassificationBadge classification={rec.classification} />
                          </td>
                          <td className="py-3 px-3 font-mono-tabular text-[#94A3B8]">
                            {rec.suggestedInstanceType || '--'}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#34D399]">
                            ${Number(rec.estimatedMonthlySavings || 0).toFixed(2)}
                            {rec.classification === 'IDLE' && (
                              <span className="block text-[10px] text-amber-300 font-normal">
                                Conditional
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-3">
                            <RiskBadge riskLevel={rec.riskLevel} />
                          </td>
                          <td className="py-3 px-3 font-mono-tabular text-[#E8EDF5]">
                            {rec.actionStatus}
                          </td>
                          <td className="py-3 px-3 text-right font-mono-tabular font-semibold text-[#56C7DF]">
                            {rec.priorityScore}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setInspectingRec(rec)}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination label="Recommendation pages" page={currentPage} total={filteredRecommendations.length}
                totalPages={totalPages} onChange={setPage} />
            </Panel>
          )}
        </>
      )}

      <RecommendationDetailModal key={inspectingRec?._id}
        open={Boolean(inspectingRec)}
        onClose={() => setInspectingRec(null)}
        recommendation={inspectingRec}
        onUpdateStatus={handleUpdateStatus}
      />
    </div>
  );
}
