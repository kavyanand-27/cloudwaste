import { requestMessage } from '../services/outcomes';
import Pagination from '../components/ui/Pagination';
import { watchAnalysisWindow } from '../services/analysisRefresh';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, ExternalLink, Search, X } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import { ClassificationBadge } from '../components/ui/Badge';
import { ConfirmDialog } from '../components/ui/Modal';
import { Skeleton } from '../components/ui/Loader';
import { EmptyState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/useToast';
import { resourcesApi } from '../services/api';
import ResourceFormModal from '../components/resources/ResourceFormModal';

export default function ResourcesPage() {
  const [resources, setResources] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState(null);
  const generation = useRef(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [envFilter, setEnvFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [sortBy, setSortBy] = useState('resourceName');
  const [sortOrder, setSortOrder] = useState('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingResource, setEditingResource] = useState(null);
  const [deletingResource, setDeletingResource] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const { addToast } = useToast();

  const loadInventory = useCallback(async () => {
    const request = ++generation.current;
    setError('');
    try {
      const result = await resourcesApi.list({
        inventory: 1, page, limit: 25, sortBy, order: sortOrder,
        search: search.trim() || undefined, cloudProvider: providerFilter || undefined,
        environment: envFilter || undefined, classification: classFilter || undefined,
      });
      if (request !== generation.current) return;
      if (page > result.pagination.totalPages) {
        generation.current++;
        setPage(result.pagination.totalPages);
        return;
      }
      setResources(result.items);
      setPagination(result.pagination);
    } catch (err) {
      if (request === generation.current) setError(requestMessage(err, 'Failed to load resource inventory.'));
    } finally {
      if (request === generation.current) setLoading(false);
    }
  }, [page, search, providerFilter, envFilter, classFilter, sortBy, sortOrder]);

  useEffect(() => {
    generation.current++;
    const timer = setTimeout(loadInventory, 150);
    const stop = watchAnalysisWindow(loadInventory);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [loadInventory]);

  const handleSaveResource = async (payload) => {
    if (editingResource) {
      await resourcesApi.update(editingResource._id, payload);
      addToast('Resource updated.', 'success');
    } else {
      await resourcesApi.create(payload);
      addToast('Resource created.', 'success');
    }
    await loadInventory();
  };

  const handleConfirmDelete = async () => {
    if (deleting || !deletingResource) return;
    setDeleting(true);
    try {
      await resourcesApi.remove(deletingResource._id);
      addToast(`Deleted ${deletingResource.resourceName}.`, 'success');
      setDeletingResource(null);
      await loadInventory();
    } catch (err) {
      setDeletingResource(null);
      addToast(requestMessage(err, 'Failed to delete resource.'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const clearFilters = () => {
    setPage(1);
    setSearch('');
    setProviderFilter('');
    setEnvFilter('');
    setClassFilter('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Resource Inventory"
        description="Manage cloud compute resources across AWS, Azure, and GCP."
        actions={
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingResource(null);
              setModalOpen(true);
            }}
          >
            <Plus className="w-4 h-4" />
            Add Resource
          </Button>
        }
      />

      {/* Filter Bar */}
      <Panel>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div className="lg:col-span-2">
            <Input
              id="inv-search"
              label="Search"
              placeholder="Name, instance, region..."
              value={search}
              onChange={(e) => { setPage(1); setSearch(e.target.value); }}
              rightElement={<Search className="w-3.5 h-3.5 text-[#64748B]" />}
            />
          </div>
          <Select
            id="inv-provider"
            label="Provider"
            value={providerFilter}
            onChange={(e) => { setPage(1); setProviderFilter(e.target.value); }}
            options={[
              { value: '', label: 'All Providers' },
              { value: 'AWS', label: 'AWS' },
              { value: 'Azure', label: 'Azure' },
              { value: 'GCP', label: 'GCP' },
            ]}
          />
          <Select
            id="inv-env"
            label="Environment"
            value={envFilter}
            onChange={(e) => { setPage(1); setEnvFilter(e.target.value); }}
            options={[
              { value: '', label: 'All Environments' },
              { value: 'Production', label: 'Production' },
              { value: 'Testing', label: 'Testing' },
              { value: 'Development', label: 'Development' },
            ]}
          />
          <Select
            id="inv-class"
            label="Classification"
            value={classFilter}
            onChange={(e) => { setPage(1); setClassFilter(e.target.value); }}
            options={[
              { value: '', label: 'All Classifications' },
              { value: 'IDLE', label: 'IDLE' },
              { value: 'UNDERUTILIZED', label: 'UNDERUTILIZED' },
              { value: 'BURSTY', label: 'BURSTY' },
              { value: 'HEALTHY', label: 'HEALTHY' },
              { value: 'OVERLOADED', label: 'OVERLOADED' },
              { value: 'INSUFFICIENT_DATA', label: 'INSUFFICIENT_DATA' },
              { value: 'STALE', label: 'Reanalysis required' },
              { value: 'NOT_ANALYZED', label: 'Not Analyzed' },
            ]}
          />
          <div className="flex gap-2">
            <Select
              id="inv-sort"
              label="Sort By"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setPage(1);
                setSortBy(f);
                setSortOrder(o);
              }}
              options={[
                { value: 'resourceName:asc', label: 'Name (A-Z)' },
                { value: 'monthlyCostUsd:desc', label: 'Cost (High-Low)' },
                { value: 'savings:desc', label: 'Savings (High-Low)' },
              ]}
            />
            {(search || providerFilter || envFilter || classFilter) && (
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

      {loading && <Skeleton className="h-64 w-full rounded-lg" />}
      {!loading && error && (
        <ErrorState title="Unable to load inventory" message={error} onRetry={loadInventory} />
      )}

      {!loading && !error && resources.length === 0 && (
        <Panel>
          <EmptyState
            title="No matching resources"
            description="Adjust your filters or add a new cloud resource."
          />
        </Panel>
      )}

      {!loading && !error && resources.length > 0 && (
        <Panel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]/60">
                  <th className="py-2.5 px-3 font-medium">Resource</th>
                  <th className="py-2.5 px-2.5 font-medium">Provider</th>
                  <th className="py-2.5 px-2.5 font-medium">Instance</th>
                  <th className="py-2.5 px-2.5 font-medium">Region</th>
                  <th className="py-2.5 px-2.5 font-medium">Env</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Specs</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Cost/mo</th>
                  <th className="py-2.5 px-2.5 font-medium">Classification</th>
                  <th className="py-2.5 px-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2D42]">
                {resources.map((res) => {
                  return (
                    <tr key={res._id} className="hover:bg-[#101826]/40">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/resources/${res._id}`}
                            className="font-medium text-[#E8EDF5] hover:text-[#56C7DF] hover:underline"
                          >
                            {res.resourceName}
                          </Link>
                          {res.isDemo && (
                            <span className="px-1.5 py-0.5 text-[10px] font-mono-tabular rounded bg-[#9B8AFB]/15 text-[#9B8AFB] border border-[#9B8AFB]/30">
                              DEMO
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-[#94A3B8]">
                        {res.cloudProvider}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-[#E8EDF5]">
                        {res.instanceType}
                      </td>
                      <td className="py-3 px-3 font-mono-tabular text-[#94A3B8]">
                        {res.region}
                      </td>
                      <td className="py-3 px-3 text-[#94A3B8]">{res.environment}</td>
                      <td className="py-3 px-3 text-right font-mono-tabular text-[#94A3B8]">
                        {res.vcpuCount} vCPU / {res.memoryCapacityGb} GB
                      </td>
                      <td className="py-3 px-3 text-right font-mono-tabular font-medium text-[#E8EDF5]">
                        ${Number(res.monthlyCostUsd).toFixed(2)}
                      </td>
                      <td className="py-3 px-3">
                        {res.classification === 'STALE' ? (
                          <span className="text-xs text-amber-300">Reanalysis required</span>
                        ) : res.classification !== 'NOT_ANALYZED' ? (
                          <ClassificationBadge classification={res.classification} />
                        ) : (
                          <span className="text-[11px] font-mono-tabular text-[#64748B]">
                            Not Analyzed
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            to={`/resources/${res._id}`}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-[#56C7DF] hover:bg-[#101826]"
                            title="Inspect resource"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResource(res);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-[#E8EDF5] hover:bg-[#101826] cursor-pointer"
                            title="Edit resource"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingResource(res)}
                            className="p-1.5 rounded text-[#94A3B8] hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            title="Delete resource"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pagination {...pagination} label="Inventory pages" onChange={setPage} />
        </Panel>
      )}

      <ResourceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSaveResource}
        initialResource={editingResource}
      />

      <ConfirmDialog
        open={Boolean(deletingResource)}
        onClose={() => setDeletingResource(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Cloud Resource"
        message={`Are you sure you want to delete "${deletingResource?.resourceName}"? This will also remove its historical metrics and recommendations.`}
        confirmLabel="Delete Resource"
        loading={deleting}
      />
    </div>
  );
}
