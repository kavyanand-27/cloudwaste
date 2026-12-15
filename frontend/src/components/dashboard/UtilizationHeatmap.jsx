import { useEffect, useId, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Panel from '../ui/Panel';
import { EmptyState } from '../ui/States';

const getCellColor = (value) => {
  if (value === null || value === undefined) {
    return 'bg-[#0B111C] border border-dashed border-[#263345]';
  }
  if (value === 0) return 'bg-[#163447] border border-[#1F2D42]';
  if (value < 20) return 'bg-[#1D4E68]';
  if (value < 50) return 'bg-[#2B7A9B]';
  if (value < 80) return 'bg-[#56C7DF]';
  return 'bg-rose-500';
};

export default function UtilizationHeatmap({ heatmap }) {
  const [metricType, setMetricType] = useState('cpu');
  const [activeCoord, setActiveCoord] = useState({ row: 0, col: 0 });
  const navigate = useNavigate();

  const dates = heatmap?.dates || [];
  const resources = heatmap?.resources || [];

  const grid = useRef(null);
  const prefix = useId();
  const activeId = `${prefix}-${activeCoord.row}-${activeCoord.col}`;
  useEffect(() => {
    if (grid.current && document.activeElement === grid.current) {
      document.getElementById(activeId)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }, [activeId]);

  const activeResource = resources[activeCoord.row];
  const activeDate = dates[activeCoord.col];
  const activeEntry = activeResource?.metricsByDate?.[activeDate];
  const activeVal = activeEntry ? activeEntry[metricType] : null;

  const handleGridKeyDown = (e) => {
    if (resources.length === 0 || dates.length === 0) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveCoord((c) => ({ ...c, col: Math.min(dates.length - 1, c.col + 1) }));
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveCoord((c) => ({ ...c, col: Math.max(0, c.col - 1) }));
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveCoord((c) => ({ ...c, row: Math.min(resources.length - 1, c.row + 1) }));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveCoord((c) => ({ ...c, row: Math.max(0, c.row - 1) }));
    } else if (e.key === 'Enter' && activeResource) {
      e.preventDefault();
      navigate(`/resources/${activeResource.id}`);
    }
  };

  return (
    <Panel
      title="30-Day Historical Utilization Heatmap"
      subtitle="Daily UTC utilization across resources (arrow keys navigate cells; missing days shown as No Data)"
      className="lg:col-span-12"
      actions={
        <div className="inline-flex rounded-md bg-[#0B111C] border border-[#1F2D42] p-0.5">
          {['cpu', 'memory'].map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={metricType === type}
              onClick={() => setMetricType(type)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer ${
                metricType === type
                  ? 'bg-[#151F2E] text-[#56C7DF]'
                  : 'text-[#94A3B8] hover:text-[#E8EDF5]'
              }`}
            >
              {type === 'cpu' ? 'CPU %' : 'Memory %'}
            </button>
          ))}
        </div>
      }
    >
      {resources.length === 0 ? (
        <EmptyState
          title="No utilization telemetry"
          description="Import CSV metrics or load demo data to inspect 30-day CPU and memory patterns."
        />
      ) : (
        <div className="space-y-3">
          {/* Persistent Selected / Active Cell Readout */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#0B111C] border border-[#1F2D42] rounded px-3 py-1.5 font-mono-tabular">
            {activeResource && activeDate ? (
              <span>
                <strong className="text-[#E8EDF5] font-sans">{activeResource.resourceName}</strong>{' '}
                · {activeDate} ·{' '}
                <span className="text-[#56C7DF]">
                  {activeVal === null || activeVal === undefined
                    ? 'No Data'
                    : `${activeVal.toFixed(1)}% ${metricType.toUpperCase()}`}
                </span>
              </span>
            ) : (
              <span className="text-[#94A3B8]">Select or focus a cell to inspect utilization.</span>
            )}
            <span className="text-[11px] text-[#94A3B8] font-sans">
              Use Arrow keys to inspect · Enter to open resource
            </span>
          </div>

          <div className="overflow-x-auto pb-2">
            <div
              ref={grid}
              aria-activedescendant={activeResource && activeDate ? activeId : undefined}
              tabIndex={0}
              onKeyDown={handleGridKeyDown}
              role="grid"
              aria-label="30-day resource utilization heatmap"
              className="min-w-[680px] space-y-1.5 focus:outline-none focus-visible:ring-1 focus-visible:ring-[#56C7DF] rounded p-0.5"
            >
              {/* Weekly UTC Date Ticks */}
              <div aria-hidden="true" className="flex items-center gap-3 text-[10px] font-mono-tabular text-[#94A3B8]">
                <div className="w-28 sm:w-44 shrink-0">Resource</div>
                <div className="flex-1 flex justify-between">
                  <span>{dates[0]?.slice(5)}</span>
                  <span>{dates[Math.floor(dates.length / 4)]?.slice(5)}</span>
                  <span>{dates[Math.floor(dates.length / 2)]?.slice(5)}</span>
                  <span>{dates[Math.floor((dates.length * 3) / 4)]?.slice(5)}</span>
                  <span>{dates[dates.length - 1]?.slice(5)}</span>
                </div>
              </div>

              {resources.map((res, rIdx) => (
                <div key={res.id} className="flex items-center gap-3" role="row">
                  <div role="rowheader" className="w-28 sm:w-44 shrink-0">
                    <button
                      tabIndex={-1}
                      type="button"
                      onClick={() => navigate(`/resources/${res.id}`)}
                      className="w-28 sm:w-44 shrink-0 text-left text-xs font-medium text-[#E8EDF5] hover:text-[#56C7DF] truncate cursor-pointer"
                      title={`${res.resourceName} (${res.cloudProvider} ${res.instanceType})`}
                    >
                      {res.resourceName}
                    </button>
                  </div>

                  <div role="presentation" className="flex-1 grid grid-cols-30 gap-1">
                    {dates.map((dateStr, cIdx) => {
                      const entry = res.metricsByDate?.[dateStr];
                      const val = entry ? entry[metricType] : null;
                      const isActive = activeCoord.row === rIdx && activeCoord.col === cIdx;
                      return (
                        <div
                          key={dateStr}
                          role="gridcell"
                          id={`${prefix}-${rIdx}-${cIdx}`}
                          aria-selected={isActive}
                          onClick={() => setActiveCoord({ row: rIdx, col: cIdx })}
                          onMouseEnter={() => setActiveCoord({ row: rIdx, col: cIdx })}
                          aria-label={`${res.resourceName} on ${dateStr}: ${
                            val === null || val === undefined ? 'No Data' : `${val}% ${metricType}`
                          }`}
                          className={`h-4 w-full rounded-[2px] cursor-pointer ${getCellColor(
                            val
                          )} ${isActive ? 'ring-2 ring-[#E8EDF5] ring-offset-1 ring-offset-[#0B111C]' : ''}`}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-1 text-[11px] text-[#94A3B8]">
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#0B111C] border border-dashed border-[#263345]" />
              No Data
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#163447]" /> 0%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#1D4E68]" /> &lt;20%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#2B7A9B]" /> &lt;50%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-[#56C7DF]" /> &lt;80%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="w-3 h-3 rounded-[2px] bg-rose-500" /> &ge;80%
            </span>
          </div>
        </div>
      )}
    </Panel>
  );
}
