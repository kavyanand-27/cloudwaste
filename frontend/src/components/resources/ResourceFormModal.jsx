import { useEffect, useState } from 'react';
import { Modal } from '../ui/Modal';
import Input from '../ui/Input';
import Select from '../ui/Select';
import Button from '../ui/Button';
import { catalogueApi } from '../../services/api';

const INITIAL_FORM = {
  resourceName: '',
  cloudProvider: 'AWS',
  resourceType: 'EC2',
  instanceType: '',
  region: 'us-east-1',
  environment: 'Development',
  vcpuCount: '2',
  memoryCapacityGb: '8',
  monthlyCostUsd: '60',
};

const DEFAULT_TYPES = {
  AWS: 'EC2',
  Azure: 'Virtual Machine',
  GCP: 'Compute Engine',
};

const DEFAULT_REGIONS = {
  AWS: 'us-east-1',
  Azure: 'eastus',
  GCP: 'us-central1',
};

export default function ResourceFormModal(props) {
  return props.open ? <ResourceForm key={props.initialResource?._id || 'new'} {...props} /> : null;
}

function ResourceForm({
  open,
  onClose,
  onSubmit,
  initialResource = null,
}) {
  const [form, setForm] = useState(() => initialResource ? {
      resourceName: initialResource.resourceName || '',
      cloudProvider: initialResource.cloudProvider || 'AWS',
      resourceType: initialResource.resourceType || 'EC2',
      instanceType: initialResource.instanceType || '',
      region: initialResource.region || 'us-east-1',
      environment: initialResource.environment || 'Development',
      vcpuCount: String(initialResource.vcpuCount ?? 2),
      memoryCapacityGb: String(initialResource.memoryCapacityGb ?? 8),
      monthlyCostUsd: String(initialResource.monthlyCostUsd ?? 0),
    } : INITIAL_FORM);
  const [catalogue, setCatalogue] = useState([]);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isEdit = Boolean(initialResource?._id);

  useEffect(() => {
    let current = true;
    catalogueApi.list({ cloudProvider: form.cloudProvider })
      .then(res => { if (current) setCatalogue(res.items || []); })
      .catch(() => { if (current) setCatalogue(null); });
    return () => { current = false; };
  }, [form.cloudProvider]);

  const handleProviderChange = (provider) => {
    setCatalogue([]);
    setForm((prev) => ({
      ...prev,
      cloudProvider: provider,
      resourceType: DEFAULT_TYPES[provider] || prev.resourceType,
      region: DEFAULT_REGIONS[provider] || prev.region,
    }));
  };

  const handleCatalogueSelect = (instanceType) => {
    const match = catalogue.find((c) => c.instanceType === instanceType);
    if (!match) return;
    setForm((prev) => ({
      ...prev,
      instanceType: match.instanceType,
      region: match.region,
      vcpuCount: String(match.vcpuCount),
      memoryCapacityGb: String(match.memoryCapacityGb),
      monthlyCostUsd: String(match.monthlyCostUsd),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');

    const vcpu = Number(form.vcpuCount);
    const mem = Number(form.memoryCapacityGb);
    const cost = Number(form.monthlyCostUsd);

    if (!form.resourceName.trim()) {
      setError('Resource name is required.');
      return;
    }
    if (!form.instanceType.trim() || !form.region.trim() || !form.resourceType.trim()) {
      setError('Resource type, instance type, and region are required.');
      return;
    }
    if (!Number.isFinite(vcpu) || vcpu < 0.25) {
      setError('vCPU count must be at least 0.25.');
      return;
    }
    if (!Number.isFinite(mem) || mem < 0.25) {
      setError('Memory capacity must be at least 0.25 GB.');
      return;
    }
    if (!Number.isFinite(cost) || cost < 0) {
      setError('Monthly cost must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        resourceName: form.resourceName.trim(),
        cloudProvider: form.cloudProvider,
        resourceType: form.resourceType.trim(),
        instanceType: form.instanceType.trim(),
        region: form.region.trim(),
        environment: form.environment,
        vcpuCount: vcpu,
        memoryCapacityGb: mem,
        monthlyCostUsd: cost,
      });
      onClose();
    } catch {
      setError('Could not save resource. Check inputs and refresh before retrying.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal busy={submitting}
      open={open}
      onClose={onClose}
      title={isEdit ? 'Edit Cloud Resource' : 'Add Cloud Resource'}
      maxWidth="max-w-xl"
    >
      {error && (
        <div
          role="alert"
          className="mb-4 rounded bg-rose-500/10 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Input
            id="res-name"
            label="Resource Name"
            placeholder="api-worker-01"
            value={form.resourceName}
            onChange={(e) => setForm({ ...form, resourceName: e.target.value })}
            required
          />
          <Select
            id="res-provider"
            label="Cloud Provider"
            value={form.cloudProvider}
            onChange={(e) => handleProviderChange(e.target.value)}
            options={[
              { value: 'AWS', label: 'AWS' },
              { value: 'Azure', label: 'Azure' },
              { value: 'GCP', label: 'GCP' },
            ]}
          />
        </div>

        {catalogue === null && <p role="alert">Catalogue unavailable. Enter specifications manually.</p>}
        {catalogue?.length > 0 && (
          <Select
            id="res-catalogue-helper"
            label="Quick-Fill from Illustrative Pricing Catalogue (Optional)"
            value=""
            onChange={(e) => handleCatalogueSelect(e.target.value)}
            options={[
              { value: '', label: 'Select a catalogue instance to pre-fill specs...' },
              ...catalogue.map((c) => ({
                value: c.instanceType,
                label: `${c.instanceType} (${c.vcpuCount} vCPU, ${c.memoryCapacityGb} GB, ~$${c.monthlyCostUsd}/mo)`,
              })),
            ]}
          />
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            id="res-type"
            label="Resource Type"
            value={form.resourceType}
            onChange={(e) => setForm({ ...form, resourceType: e.target.value })}
            required
          />
          <Input
            id="res-instance"
            label="Instance Type"
            placeholder="t3.large"
            value={form.instanceType}
            onChange={(e) => setForm({ ...form, instanceType: e.target.value })}
            required
          />
          <Input
            id="res-region"
            label="Region"
            placeholder="us-east-1"
            value={form.region}
            onChange={(e) => setForm({ ...form, region: e.target.value })}
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <Select
            id="res-env"
            label="Environment"
            value={form.environment}
            onChange={(e) => setForm({ ...form, environment: e.target.value })}
            options={[
              { value: 'Development', label: 'Development' },
              { value: 'Testing', label: 'Testing' },
              { value: 'Production', label: 'Production' },
            ]}
          />
          <Input
            id="res-vcpu"
            label="vCPU Count"
            type="number"
            step="0.25"
            min="0.25"
            value={form.vcpuCount}
            onChange={(e) => setForm({ ...form, vcpuCount: e.target.value })}
            required
          />
          <Input
            id="res-mem"
            label="Memory (GB)"
            type="number"
            step="0.25"
            min="0.25"
            value={form.memoryCapacityGb}
            onChange={(e) => setForm({ ...form, memoryCapacityGb: e.target.value })}
            required
          />
          <Input
            id="res-cost"
            label="Monthly Cost ($)"
            type="number"
            step="0.01"
            min="0"
            value={form.monthlyCostUsd}
            onChange={(e) => setForm({ ...form, monthlyCostUsd: e.target.value })}
            required
          />
        </div>

        <p className="text-[11px] text-[#94A3B8]">
          Catalogue rates are illustrative demonstration estimates (730 hrs/mo), not live provider billing.
        </p>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" loading={submitting}>
            {isEdit ? 'Save Changes' : 'Create Resource'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
