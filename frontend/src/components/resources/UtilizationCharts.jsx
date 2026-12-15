import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from 'recharts';
import Panel from '../ui/Panel';
import { EmptyState } from '../ui/States';

const buildChartSeries = (metrics = []) => {
  const byDate = new Map();
  for (const m of metrics) {
    const key = new Date(m.date).toISOString().slice(0, 10);
    byDate.set(key, {
      date: key,
      cpu: m.cpuUtilizationPercent,
      memory: m.memoryUtilizationPercent,
    });
  }

  const end = new Date();
  const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  const msPerDay = 24 * 60 * 60 * 1000;

  return Array.from({ length: 30 }, (_, i) => {
    const d = new Date(endUtc - (29 - i) * msPerDay).toISOString().slice(0, 10);
    return byDate.get(d) || { date: d, cpu: null, memory: null };
  });
};

export default function UtilizationCharts({ metrics = [] }) {
  const series = buildChartSeries(metrics);
  const hasAnyData = series.some(day => day.cpu !== null);

  return (
    <Panel
      title="30-Day Historical Utilization (UTC)"
      subtitle="Daily observations only (missing days are left as gaps, never interpolated)"
    >
      {!hasAnyData ? (
        <EmptyState
          title="No historical utilization records"
          description="Add daily metrics below to visualize CPU and memory utilization trends."
        />
      ) : (
        <div className="space-y-6">
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-[#56C7DF]">CPU Utilization (%)</span>
              <span className="text-[#94A3B8] font-mono-tabular">
                Thresholds: 20% Low | 80% High
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2D42" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#94A3B8"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    tickFormatter={(v) => v.slice(5)}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#94A3B8"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101826',
                      borderColor: '#263345',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#E8EDF5',
                    }}
                    formatter={(v) => [v === null ? 'No Data' : `${v}%`, 'CPU']}
                  />
                  <ReferenceLine y={20} stroke="#56C7DF" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={80} stroke="#F43F5E" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <Line
                    type="monotone"
                    dataKey="cpu"
                    stroke="#56C7DF"
                    strokeWidth={2}
                    dot={{ r: 2, fill: '#56C7DF' }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-[#9B8AFB]">Memory Utilization (%)</span>
              <span className="text-[#94A3B8] font-mono-tabular">
                Thresholds: 30% Low | 85% High
              </span>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series} margin={{ top: 6, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1F2D42" vertical={false} />
                  <XAxis
                    dataKey="date"
                    stroke="#94A3B8"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                    tickFormatter={(v) => v.slice(5)}
                  />
                  <YAxis
                    domain={[0, 100]}
                    stroke="#94A3B8"
                    tick={{ fill: '#94A3B8', fontSize: 10 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#101826',
                      borderColor: '#263345',
                      borderRadius: '6px',
                      fontSize: '12px',
                      color: '#E8EDF5',
                    }}
                    formatter={(v) => [v === null ? 'No Data' : `${v}%`, 'Memory']}
                  />
                  <ReferenceLine y={30} stroke="#9B8AFB" strokeDasharray="3 3" strokeOpacity={0.5} />
                  <ReferenceLine y={85} stroke="#F43F5E" strokeDasharray="3 3" strokeOpacity={0.6} />
                  <Line
                    type="monotone"
                    dataKey="memory"
                    stroke="#9B8AFB"
                    strokeWidth={2}
                    dot={{ r: 2, fill: '#9B8AFB' }}
                    connectNulls={false}
                    isAnimationActive={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}
