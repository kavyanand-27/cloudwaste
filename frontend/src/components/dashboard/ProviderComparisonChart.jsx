import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import Panel from '../ui/Panel';
import { EmptyState } from '../ui/States';

const PROVIDERS = ['AWS', 'Azure', 'GCP'];

export default function ProviderComparisonChart({ spendingByProvider = {}, savingsByProvider = {} }) {
  const data = PROVIDERS.map((provider) => ({
    provider,
    spending: Number(spendingByProvider[provider] || 0),
    savings: Number(savingsByProvider[provider] || 0),
  })).filter((d) => d.spending > 0 || d.savings > 0);

  return (
    <Panel
      title="Provider Spending & Savings Comparison"
      subtitle="Monthly cloud spend vs. estimated optimization savings (USD)"
      className="lg:col-span-8"
    >
      {data.length === 0 ? (
        <EmptyState
          title="No provider spending data"
          description="Add resources or load the synthetic demo dataset to compare AWS, Azure, and GCP spending."
        />
      ) : (
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1F2D42" vertical={false} />
              <XAxis
                dataKey="provider"
                stroke="#94A3B8"
                tick={{ fill: '#94A3B8', fontSize: 12 }}
                axisLine={{ stroke: '#1F2D42' }}
              />
              <YAxis
                stroke="#94A3B8"
                tick={{ fill: '#94A3B8', fontSize: 11 }}
                axisLine={{ stroke: '#1F2D42' }}
                tickFormatter={(v) => `$${v}`}
              />
              <Tooltip
                cursor={{ fill: '#1F2D42', opacity: 0.35 }}
                contentStyle={{
                  backgroundColor: '#101826',
                  borderColor: '#263345',
                  borderRadius: '6px',
                  fontSize: '12px',
                  color: '#E8EDF5',
                }}
                formatter={(value, name) => [
                  `$${Number(value).toFixed(2)}`,
                  name === 'spending' ? 'Monthly Spend' : 'Est. Savings',
                ]}
              />
              <Legend
                wrapperStyle={{ fontSize: '12px', color: '#94A3B8' }}
                formatter={(value) =>
                  value === 'spending' ? 'Monthly Spend' : 'Est. Savings'
                }
              />
              <Bar dataKey="spending" fill="#56C7DF" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
              <Bar dataKey="savings" fill="#34D399" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
