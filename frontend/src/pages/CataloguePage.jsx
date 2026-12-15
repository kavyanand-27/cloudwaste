import { requestMessage } from '../services/outcomes';
import { useEffect, useRef, useMemo, useState } from 'react';
import { Plus, Search, X, Info } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Input from '../components/ui/Input';
import Select from '../components/ui/Select';
import Button from '../components/ui/Button';
import { Skeleton } from '../components/ui/Loader';
import { EmptyState, ErrorState } from '../components/ui/States';
import { useToast } from '../components/ui/useToast';
import { catalogueApi, resourcesApi } from '../services/api';
import ResourceFormModal from '../components/resources/ResourceFormModal';

export default function CataloguePage() {
  const [items, setItems] = useState([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [providerFilter, setProviderFilter] = useState('');
  const [regionFilter, setRegionFilter] = useState('');
  const [familyFilter, setFamilyFilter] = useState('');
  const [minVcpu, setMinVcpu] = useState('');
  const [minMem, setMinMem] = useState('');
  const [sortBy, setSortBy] = useState('monthlyCostUsd');
  const [sortOrder, setSortOrder] = useState('asc');

  const [modalOpen, setModalOpen] = useState(false);
  const [prefillResource, setPrefillResource] = useState(null);

  const { addToast } = useToast();

  const generation = useRef(0);
  const loadCatalogue = async () => {
    const request = ++generation.current;
    setLoading(true);
    setError('');
    try {
      const data = await catalogueApi.list();
      if (request !== generation.current) return;
      setItems(data.items || []);
      setDisclaimer(data.disclaimer || '');
    } catch (err) {
      if (request !== generation.current) return;
      setError(requestMessage(err, 'Failed to load pricing catalogue.'));
    } finally {
      if (request === generation.current) setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadCatalogue, 0);
    return () => clearTimeout(timer);
  }, []);

  const regions = useMemo(
    () => Array.from(new Set(items.map((i) => i.region))).sort(),
    [items]
  );
  const families = useMemo(
    () => Array.from(new Set(items.map((i) => i.instanceFamily))).sort(),
    [items]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items
      .filter((item) => {
        if (q && !item.instanceType.toLowerCase().includes(q)) return false;
        if (providerFilter && item.cloudProvider !== providerFilter) return false;
        if (regionFilter && item.region !== regionFilter) return false;
        if (familyFilter && item.instanceFamily !== familyFilter) return false;
        if (minVcpu && item.vcpuCount < Number(minVcpu)) return false;
        if (minMem && item.memoryCapacityGb < Number(minMem)) return false;
        return true;
      })
      .sort((a, b) => {
        const diff = (a[sortBy] || 0) - (b[sortBy] || 0);
        return sortOrder === 'asc' ? diff : -diff;
      });
  }, [
    items,
    search,
    providerFilter,
    regionFilter,
    familyFilter,
    minVcpu,
    minMem,
    sortBy,
    sortOrder,
  ]);

  const handleUseInstance = (item) => {
    const defaultType =
      item.cloudProvider === 'AWS'
        ? 'EC2'
        : item.cloudProvider === 'Azure'
        ? 'Virtual Machine'
        : 'Compute Engine';

    setPrefillResource({
      resourceName: '',
      cloudProvider: item.cloudProvider,
      resourceType: defaultType,
      instanceType: item.instanceType,
      region: item.region,
      environment: 'Development',
      vcpuCount: item.vcpuCount,
      memoryCapacityGb: item.memoryCapacityGb,
      monthlyCostUsd: item.monthlyCostUsd,
    });
    setModalOpen(true);
  };

  const handleCreateFromCatalogue = async (payload) => {
    await resourcesApi.create(payload);
    addToast(`Created resource "${payload.resourceName}".`, 'success');
  };

  const clearFilters = () => {
    setSearch('');
    setProviderFilter('');
    setRegionFilter('');
    setFamilyFilter('');
    setMinVcpu('');
    setMinMem('');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Pricing Catalogue"
        description="Illustrative compute instance rates for AWS, Azure, and GCP."
      />

      <div className="flex items-start gap-2.5 rounded-md bg-[#151F2E] border border-[#263345] px-4 py-3 text-xs text-[#94A3B8]">
        <Info className="w-4 h-4 text-[#56C7DF] shrink-0 mt-0.5" />
        <span>
          {disclaimer ||
            'Illustrative demonstration pricing (730 hrs/month); not live or verified cloud-provider quotes. Taxes, discounts, storage, and networking are excluded.'}
        </span>
      </div>

      <Panel>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 items-end">
          <Input
            id="cat-search"
            label="Instance"
            placeholder="e.g. t3.large"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            rightElement={<Search className="w-3.5 h-3.5 text-[#64748B]" />}
          />
          <Select
            id="cat-provider"
            label="Provider"
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value)}
            options={[
              { value: '', label: 'All' },
              { value: 'AWS', label: 'AWS' },
              { value: 'Azure', label: 'Azure' },
              { value: 'GCP', label: 'GCP' },
            ]}
          />
          <Select
            id="cat-region"
            label="Region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            options={[
              { value: '', label: 'All' },
              ...regions.map((r) => ({ value: r, label: r })),
            ]}
          />
          <Select
            id="cat-family"
            label="Family"
            value={familyFilter}
            onChange={(e) => setFamilyFilter(e.target.value)}
            options={[
              { value: '', label: 'All' },
              ...families.map((f) => ({ value: f, label: f })),
            ]}
          />
          <Input
            id="cat-vcpu"
            label="Min vCPU"
            type="number"
            min="1"
            placeholder="Any"
            value={minVcpu}
            onChange={(e) => setMinVcpu(e.target.value)}
          />
          <Input
            id="cat-mem"
            label="Min Mem (GB)"
            type="number"
            min="1"
            placeholder="Any"
            value={minMem}
            onChange={(e) => setMinMem(e.target.value)}
          />
          <div className="flex gap-1.5">
            <Select
              id="cat-sort"
              label="Sort"
              value={`${sortBy}:${sortOrder}`}
              onChange={(e) => {
                const [f, o] = e.target.value.split(':');
                setSortBy(f);
                setSortOrder(o);
              }}
              options={[
                { value: 'monthlyCostUsd:asc', label: 'Price (Low-High)' },
                { value: 'monthlyCostUsd:desc', label: 'Price (High-Low)' },
                { value: 'vcpuCount:asc', label: 'vCPU (Low-High)' },
                { value: 'memoryCapacityGb:asc', label: 'Memory (Low-High)' },
              ]}
            />
            {(search || providerFilter || regionFilter || familyFilter || minVcpu || minMem) && (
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
        <ErrorState title="Catalogue unavailable" message={error} onRetry={loadCatalogue} />
      )}
      {!loading && !error && filtered.length === 0 && (
        <Panel>
          <EmptyState
            title="No matching instances"
            description="Adjust your filters to view available catalogue entries."
          />
        </Panel>
      )}

      {!loading && !error && filtered.length > 0 && (
        <Panel noPadding>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]/60">
                  <th className="py-2.5 px-3 font-medium">Provider</th>
                  <th className="py-2.5 px-2.5 font-medium">Instance</th>
                  <th className="py-2.5 px-2.5 font-medium">Family</th>
                  <th className="py-2.5 px-2.5 font-medium">Region</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">vCPU</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Memory</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Hourly</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Monthly</th>
                  <th className="py-2.5 px-3 font-medium text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F2D42] font-mono-tabular">
                {filtered.map((item) => (
                  <tr
                    key={`${item.cloudProvider}-${item.instanceType}-${item.region}`}
                    className="hover:bg-[#101826]/40"
                  >
                    <td className="py-2.5 px-4 text-[#94A3B8]">{item.cloudProvider}</td>
                    <td className="py-2.5 px-3 font-medium text-[#E8EDF5]">
                      {item.instanceType}
                    </td>
                    <td className="py-2.5 px-3 text-[#94A3B8]">{item.instanceFamily}</td>
                    <td className="py-2.5 px-3 text-[#94A3B8]">{item.region}</td>
                    <td className="py-2.5 px-3 text-right">{item.vcpuCount}</td>
                    <td className="py-2.5 px-3 text-right">{item.memoryCapacityGb} GB</td>
                    <td className="py-2.5 px-3 text-right text-[#94A3B8]">
                      ${item.hourlyCostUsd.toFixed(4)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-semibold text-[#56C7DF]">
                      ${item.monthlyCostUsd.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-sans">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => handleUseInstance(item)}
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Use
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <ResourceFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreateFromCatalogue}
        initialResource={prefillResource}
      />
    </div>
  );
}
