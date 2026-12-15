import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { classificationShares } from '../../services/outcomes';
import Panel from '../ui/Panel';
import { EmptyState } from '../ui/States';

const CLASS_META = [
  { key: 'IDLE', label: 'Idle', color: '#94A3B8' },
  { key: 'UNDERUTILIZED', label: 'Underutilized', color: '#56C7DF' },
  { key: 'BURSTY', label: 'Bursty', color: '#F59E0B' },
  { key: 'HEALTHY', label: 'Healthy', color: '#34D399' },
  { key: 'OVERLOADED', label: 'Overloaded', color: '#F43F5E' },
  { key: 'INSUFFICIENT_DATA', label: 'Insufficient Data', color: '#475569' },
];

export default function ClassificationDonutChart({
  distribution = {},
  analyzedResources = 0,
  totalResources = 0,
}) {
  const unanalyzed = Math.max(0, totalResources - analyzedResources);
  const shares = classificationShares(CLASS_META, distribution);
  const data = shares.filter((d) => d.value > 0);

  return (
    <Panel
      title="Resource Classification Distribution"
      subtitle={
        unanalyzed > 0
          ? `${analyzedResources} analyzed, ${unanalyzed} unanalyzed`
          : `${analyzedResources} analyzed resource${analyzedResources === 1 ? '' : 's'}`
      }
      className="lg:col-span-4"
    >
      {!data.length ? (
        <EmptyState
          title="No analyzed resources"
          description="Run analysis to classify your cloud resources."
        />
      ) : (
        <div className="flex flex-col gap-4">
          <div className="relative h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={data}
                  dataKey="value"
                  nameKey="label"
                  cx="50%"
                  cy="50%"
                  innerRadius={48}
                  outerRadius={72}
                  paddingAngle={0}
                  stroke="none"
                  isAnimationActive={false}
                >
                  {data.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name, entry) => [value + " (" + entry.payload.pct + "%)", name]}
                  itemStyle={{ color: "#E8EDF5" }}
                  contentStyle={{
                    backgroundColor: '#101826',
                    borderColor: '#263345',
                    borderRadius: '6px',
                    fontSize: '12px',
                    color: '#E8EDF5',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-semibold font-mono-tabular text-[#E8EDF5]">
                {analyzedResources}
              </span>
              <span className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                Analyzed
              </span>
            </div>
          </div>

          <p className="text-xs text-[#94A3B8]">Shares are rounded to total 100%. Equal counts have equal slices.</p>
          <div role="list" aria-label="Classification counts and rounded percentages" className="grid gap-y-1.5 text-xs">
            {shares.map((item) => {
              const { value: count, pct } = item;
              return (
                <div role="listitem" key={item.key} className="flex items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-[#94A3B8] whitespace-normal break-words">{item.label}</span>
                  </div>
                  <span className="font-mono-tabular text-[#E8EDF5] shrink-0">
                    {count} ({pct}%)
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Panel>
  );
}
