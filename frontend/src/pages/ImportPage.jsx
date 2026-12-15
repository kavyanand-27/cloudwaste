import { requestMessage, analysisNotice } from '../services/outcomes';
import { previewMetrics } from '../services/previewMetrics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { parseMetricsCsv, resolveResources, columns, exportCsv, rejectionCsv } from '../services/csv';
import { importMetrics, summarize } from '../services/importMetrics';
import { Upload, FileText, Download, Play, Trash2, AlertCircle, CheckCircle2 } from 'lucide-react';
import PageHeader from '../components/ui/PageHeader';
import Panel from '../components/ui/Panel';
import Button from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/Modal';
import { useToast } from '../components/ui/useToast';
import { analysisApi, metricsApi, resourcesApi } from '../services/api';

const MAX_FILE_BYTES = 2 * 1024 * 1024; // 2 MB
const downloadCsvFile = (filename, content) => {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  try {
    a.click();
  } finally {
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }
};

export default function ImportPage() {
  const [resourceMap, setResourceMap] = useState(new Map());
  const [sampleId, setSampleId] = useState('REPLACE_WITH_YOUR_RESOURCE_ID');
  const [reading, setReading] = useState(false);
  const busy = useRef(false);
  const [fileInfo, setFileInfo] = useState(null);
  const [parseError, setParseError] = useState('');
  const [rows, setRows] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState(null);
  const [runningAnalysis, setRunningAnalysis] = useState(false);

  const fileInputRef = useRef(null);
  const { addToast } = useToast();

  useEffect(() => {
    resourcesApi.list({ limit: 1 }).then(({ items }) => {
      if (items[0]) setSampleId(items[0]._id);
    }).catch(() => setSampleId('REPLACE_WITH_YOUR_RESOURCE_ID'));
  }, []);

  const processFile = async (file) => {
    if (!file || busy.current) return;
    setParseError('');
    setImportSummary(null);
    setFileInfo(null);
    setStatusFilter('all');
    setRows([]);
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setParseError('Only .csv files are supported.');
      return;
    }
    if (file.size === 0) {
      setParseError('The selected CSV file is empty.');
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setParseError('File exceeds the 2 MB limit.');
      return;
    }

    setFileInfo({ name: file.name, sizeKb: (file.size / 1024).toFixed(1) });

    busy.current = true;
    setReading(true);
    try {
      const text = await file.text();
      let data;
      try {
        data = parseMetricsCsv(text);
      } catch (err) {
        setParseError('File error: ' + err.message);
        return;
      }
      const map = await resolveResources(data, resourcesApi.lookup);
      const validated = previewMetrics(data, map);
      setResourceMap(map);
      setRows(validated);
      if (validated.every(row => row.status !== 'valid')) setImportSummary(summarize(validated));
    } catch {
      setParseError('Could not read the file or verify resource access. Select the file again to retry.');
    } finally {
      busy.current = false;
      setReading(false);
    }
  };

  const counts = useMemo(() => {
    const valid = rows.filter((r) => r.status === 'valid');
    const invalid = rows.filter((r) => r.status === 'invalid');
    const duplicate = rows.filter((r) => r.status === 'duplicate');
    const affectedResources = new Set(valid.map((r) => r.resourceId)).size;
    return {
      total: rows.length,
      validCount: valid.length,
      invalidCount: invalid.length,
      duplicateCount: duplicate.length,
      affectedResources,
    };
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === 'all') return rows;
    return rows.filter((r) => r.status === statusFilter);
  }, [rows, statusFilter]);

  const handleBulkImport = async () => {
    if (busy.current || !counts.validCount || importSummary) return;
    busy.current = true;
    setImporting(true);
    try {
      const result = await importMetrics(rows, metricsApi.bulkCreate);
      setImportSummary(result);
      addToast(result.imported + ' of ' + result.total + ' rows confirmed imported.', 'info');
    } catch {
      setParseError('Import interrupted. Check stored metrics before retrying.');
    } finally {
      setConfirmOpen(false);
      busy.current = false;
      setImporting(false);
    }
  };

  const handleRunAnalysis = async () => {
    if (runningAnalysis || busy.current) return;
    setRunningAnalysis(true);
    try {
      const res = await analysisApi.runAll(30);
      addToast(...analysisNotice(res));
    } catch (err) {
      addToast(requestMessage(err, 'Analysis failed.'), 'error');
    } finally {
      setRunningAnalysis(false);
    }
  };

  const handleDownloadTemplate = () => {
    const today = new Date().toISOString().slice(0, 10);
    downloadCsvFile('cloudwaste-utilization-template.csv', exportCsv([columns, [sampleId, today, 15, 25]]));
  };

  const handleDownloadExample = () => {
    downloadCsvFile('cloudwaste-utilization-example.csv', exportCsv([columns,
      [sampleId, '2026-12-01', 12.5, 22], [sampleId, '2026-12-02', 14, 24.5],
      [sampleId, '2026-12-03', 0, 19.5],
    ]));
  };

  const handleDownloadRejected = () => {
    downloadCsvFile('cloudwaste-rejected-rows.csv', rejectionCsv(importSummary.rejectedReport));
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Import"
        description="Bulk import historical daily CPU and memory utilization using CloudWaste CSV format."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={handleDownloadTemplate}>
              <Download className="w-3.5 h-3.5" />
              Download Template
            </Button>
            <Button variant="secondary" size="sm" onClick={handleDownloadExample}>
              <Download className="w-3.5 h-3.5" />
              Example CSV
            </Button>
          </div>
        }
      />

      {/* Upload & Instructions */}
      <Panel
        title="Upload Utilization CSV"
        subtitle="Required columns: resource_id, date, cpu, memory (max 2 MB, max 1,000 rows; native AWS/Azure/GCP billing exports are not supported)"
      >
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            processFile(e.dataTransfer.files?.[0]);
          }}
          className="border border-dashed border-[#263345] rounded-lg bg-[#0B111C]/60 p-6 text-center space-y-3"
        >
          <Upload className="w-7 h-7 text-[#56C7DF] mx-auto" />
          <p className="text-xs text-[#E8EDF5]">
            Drag and drop a <code className="font-mono-tabular text-[#56C7DF]">.csv</code> file
            here, or browse from your computer.
          </p>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => { processFile(e.target.files?.[0]); e.target.value = ''; }}
          />
          <Button
            variant="secondary"
            size="sm"
            disabled={reading || importing}
            onClick={() => fileInputRef.current?.click()}
          >
            {reading ? 'Verifying resources...' : 'Browse CSV File'}
          </Button>

          {fileInfo && (
            <div className="inline-flex items-center gap-2 bg-[#151F2E] border border-[#1F2D42] rounded px-3 py-1.5 text-xs text-[#E8EDF5]">
              <FileText className="w-3.5 h-3.5 text-[#56C7DF]" />
              <span>{fileInfo.name}</span>
              <span className="text-[#94A3B8] font-mono-tabular">({fileInfo.sizeKb} KB)</span>
              <button
                type="button"
                onClick={() => {
                  setFileInfo(null);
                  setRows([]);
                  setParseError('');
                  setImportSummary(null);
                }}
                className="text-[#94A3B8] hover:text-rose-400 cursor-pointer"
                disabled={reading || importing}
                title="Remove file"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {parseError && (
          <div
            role="alert"
            className="mt-4 flex items-center gap-2 rounded bg-rose-500/10 border border-rose-500/40 px-3 py-2 text-xs text-rose-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{parseError}</span>
          </div>
        )}
      </Panel>

      {/* Validation Preview */}
      {rows.length > 0 && (
        <Panel
          title="CSV Validation Preview"
          subtitle="Only valid rows will be imported. Invalid rows and duplicates appear in the rejection report."
          actions={
            <Button
              variant="primary"
              size="sm"
              disabled={counts.validCount === 0 || importing || Boolean(importSummary)}
              loading={importing}
              onClick={() => setConfirmOpen(true)}
            >
              Import {counts.validCount} Valid Row{counts.validCount === 1 ? '' : 's'}
            </Button>
          }
        >
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
              <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-3">
                <span className="text-[#94A3B8] block">Total Rows</span>
                <span className="text-base font-semibold font-mono-tabular">{counts.total}</span>
              </div>
              <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-3">
                <span className="text-[#94A3B8] block">Valid</span>
                <span className="text-base font-semibold font-mono-tabular text-[#34D399]">
                  {counts.validCount}
                </span>
              </div>
              <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-3">
                <span className="text-[#94A3B8] block">Invalid</span>
                <span className="text-base font-semibold font-mono-tabular text-rose-400">
                  {counts.invalidCount}
                </span>
              </div>
              <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-3">
                <span className="text-[#94A3B8] block">Duplicates</span>
                <span className="text-base font-semibold font-mono-tabular text-amber-300">
                  {counts.duplicateCount}
                </span>
              </div>
              <div className="bg-[#0B111C] border border-[#1F2D42] rounded p-3">
                <span className="text-[#94A3B8] block">Resources</span>
                <span className="text-base font-semibold font-mono-tabular text-[#56C7DF]">
                  {counts.affectedResources}
                </span>
              </div>
            </div>

            <div className="flex gap-1.5">
              {['all', 'valid', 'invalid', 'duplicate'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setStatusFilter(f)}
                  className={`px-2.5 py-1 rounded text-xs font-medium capitalize cursor-pointer ${
                    statusFilter === f
                      ? 'bg-[#56C7DF] text-[#0B111C]'
                      : 'bg-[#0B111C] text-[#94A3B8] border border-[#1F2D42]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="overflow-x-auto max-h-72 border border-[#1F2D42] rounded-md">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-[#1F2D42] text-[#94A3B8] bg-[#101826]">
                    <th className="py-2 px-3">Row</th>
                    <th className="py-2 px-3">Resource</th>
                    <th className="py-2 px-3">Date</th>
                    <th className="py-2 px-3 text-right">CPU %</th>
                    <th className="py-2 px-3 text-right">Mem %</th>
                    <th className="py-2 px-3">Status</th>
                    <th className="py-2 px-3">Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F2D42] font-mono-tabular">
                  {filteredRows.map((r) => (
                    <tr key={r.rowNumber}>
                      <td className="py-2 px-3 text-[#94A3B8]">{r.rowNumber}</td>
                      <td className="py-2 px-3 text-[#E8EDF5] font-sans">{r.resourceName}</td>
                      <td className="py-2 px-3">{r.date}</td>
                      <td className="py-2 px-3 text-right">{r.cpu}</td>
                      <td className="py-2 px-3 text-right">{r.memory}</td>
                      <td className="py-2 px-3 uppercase">{r.status}</td>
                      <td className="py-2 px-3 text-rose-300 font-sans">{r.error || '--'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Panel>
      )}

      {/* Import Summary */}
      {importSummary && (
        <Panel
          title="Import Summary"
          actions={
            <div className="flex gap-2">
              {importSummary.rejectedReport.length > 0 && (
                <Button variant="secondary" size="sm" onClick={handleDownloadRejected}>
                  <Download className="w-3.5 h-3.5" />
                  Rejected Rows CSV
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={handleRunAnalysis}
                loading={runningAnalysis}
              >
                <Play className="w-3.5 h-3.5" />
                Run Analysis
              </Button>
            </div>
          }
        >
          <div className="space-y-3 text-xs">
            <div className="flex items-center gap-2 text-[#34D399]">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {importSummary.total} rows: {importSummary.imported} imported, {importSummary.invalid} invalid at preview,{' '}
                {importSummary.duplicate} duplicates, {importSummary.rejected} backend rejected,{' '}
                {importSummary.failed} failed, {importSummary.uncertain} uncertain.
              </span>
            </div>
            <p className="text-[#94A3B8]">
              {importSummary.uncertain > 0 && 'Check uncertain rows against stored metrics before retrying. '}
              {importSummary.imported === 0 && 'No writes confirmed. '}
              Imported metrics require reanalysis. Click <strong>Run Analysis</strong> to
              refresh recommendations.
            </p>
            <div className="flex flex-wrap gap-2">
              {importSummary.affectedResourceIds.map((rid) => (
                <Link
                  key={rid}
                  to={`/resources/${rid}`}
                  className="text-[#56C7DF] hover:underline font-mono-tabular"
                >
                  View {resourceMap.get(rid)?.resourceName || rid}
                </Link>
              ))}
            </div>
          </div>
        </Panel>
      )}

      <ConfirmDialog
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleBulkImport}
        title="Confirm Bulk Import"
        message={`Import ${counts.validCount} valid daily metric row(s) across ${counts.affectedResources} resource(s)? Existing database records will not be overwritten.`}
        confirmLabel="Start Import"
        loading={importing}
      />
    </div>
  );
}
