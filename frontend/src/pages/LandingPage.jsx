import { Link } from 'react-router-dom';
import { Activity, Cpu, DollarSign, ShieldCheck, ArrowRight, Sun, Moon } from 'lucide-react';
import CloudWasteLogo from '../components/common/CloudWasteLogo';
import Button from '../components/ui/Button';
import { useTheme } from '../context/useTheme';

const CAPABILITIES = [
  {
    icon: Activity,
    title: 'Historical Utilization Analysis',
    description:
      'Evaluates 30-day UTC-normalized CPU and memory telemetry using mean, P95, standard deviation, and data completeness.',
  },
  {
    icon: ShieldCheck,
    title: 'Explainable Classifications',
    description:
      'Categorizes resources into IDLE, UNDERUTILIZED, BURSTY, HEALTHY, OVERLOADED, or INSUFFICIENT_DATA with supporting evidence.',
  },
  {
    icon: Cpu,
    title: 'Estimated Rightsizing',
    description:
      'Projects post-resize P95 and peak utilization against configurable safety limits before suggesting smaller instances.',
  },
  {
    icon: DollarSign,
    title: 'Estimated Cost Savings',
    description:
      'Calculates monthly and annual savings using an illustrative AWS, Azure, and GCP catalogue without modifying live cloud accounts.',
  },
];

export default function LandingPage() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div className="min-h-screen bg-[#0B111C] text-[#E8EDF5] flex flex-col">
      {/* Top Bar */}
      <header className="border-b border-[#263345] bg-[#101826]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <CloudWasteLogo />
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              className="p-2 rounded-md bg-[#151F2E] border border-[#263345] text-[#94A3B8] hover:text-[#E8EDF5] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <Button as={Link} to="/login" variant="ghost" size="sm">
                Login
              </Button>
            <Button as={Link} to="/register" variant="primary" size="sm">
                Get Started
              </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14 lg:py-20 grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-[#151F2E] border border-[#263345] text-[11px] font-mono-tabular text-[#56C7DF]">
              <span>AWS EC2</span>
              <span className="text-[#263345]">|</span>
              <span>Azure VMs</span>
              <span className="text-[#263345]">|</span>
              <span>GCP Compute Engine</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#E8EDF5] leading-tight">
              Explainable Cloud Resource Waste Analysis &amp; FinOps Rightsizing
            </h1>

            <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed max-w-2xl">
              CloudWaste analyzes historical CPU and memory utilization, detects
              over-provisioned and idle compute instances, and generates transparent,
              advisory-only optimization recommendations with projected capacity safety checks.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button as={Link} to="/register" variant="primary" size="lg">
                  Get Started
                  <ArrowRight className="w-4 h-4" />
                </Button>
              <Button as={Link} to="/login" variant="secondary" size="lg">
                  Sign In to Console
                </Button>
            </div>
          </div>

          {/* Original Infrastructure Telemetry Schematic */}
          <div className="lg:col-span-5">
            <div className="bg-[#151F2E] border border-[#263345] rounded-lg p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-[#263345] pb-3">
                <span className="text-xs font-mono-tabular text-[#94A3B8]">
                  PIPELINE // TELEMETRY_INSPECTOR
                </span>
                <span className="text-[11px] font-mono-tabular px-2 py-0.5 rounded bg-[#56C7DF]/15 text-[#56C7DF] border border-[#56C7DF]/30">
                  ADVISORY
                </span>
              </div>

              <div className="space-y-3 font-mono-tabular text-xs">
                <div className="bg-[#0B111C] border border-[#263345] rounded p-3">
                  <div className="flex justify-between text-[#94A3B8] mb-1.5">
                    <span>1. 30-Day UTC Window</span>
                    <span className="text-[#E8EDF5]">Mean / P95 / StdDev</span>
                  </div>
                  <div className="grid grid-cols-10 gap-1">
                    {[12, 14, 11, 15, 13, 18, 12, 10, 14, 13].map((v, idx) => (
                      <div
                        key={idx}
                        className="h-3 rounded-xs bg-[#56C7DF]/40 border border-[#56C7DF]/50"
                        title={`Sample day ${idx + 1}: ${v}%`}
                      />
                    ))}
                  </div>
                </div>

                <div className="bg-[#0B111C] border border-[#263345] rounded p-3 flex items-center justify-between">
                  <span className="text-[#94A3B8]">2. Classification Engine</span>
                  <span className="text-[#56C7DF]">6 Deterministic States</span>
                </div>

                <div className="bg-[#0B111C] border border-[#263345] rounded p-3 flex items-center justify-between">
                  <span className="text-[#94A3B8]">3. Capacity Safety Gate</span>
                  <span className="text-[#34D399]">P95 CPU &le; 70% | Mem &le; 75%</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities Grid */}
        <section className="border-t border-[#263345] bg-[#101826]/60">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {CAPABILITIES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="bg-[#151F2E] border border-[#263345] rounded-lg p-4 space-y-2"
              >
                <Icon className="w-5 h-5 text-[#56C7DF]" />
                <h2 className="text-sm font-semibold text-[#E8EDF5]">{title}</h2>
                <p className="text-xs text-[#94A3B8] leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#263345] bg-[#101826] py-5">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#94A3B8]">
          <span>CloudWaste — Cloud Resource Waste Analyzer</span>
          <span>
            Advisory recommendations only. Pricing figures are illustrative demonstration rates.
          </span>
        </div>
      </footer>
    </div>
  );
}
