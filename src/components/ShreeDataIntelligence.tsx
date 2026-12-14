import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Database,
  Download,
  Info,
  Loader2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  SAMPLE_LABOUR_PRODUCTIVITY,
  SAMPLE_MATERIAL_USAGE,
  SAMPLE_REVENUE_SERIES,
  SAMPLE_SITE_METRICS,
} from '../data/platformData';
import { EnquirySummary, PlatformRoute } from '../types';

interface ShreeDataIntelligenceProps {
  onNavigate: (route: PlatformRoute) => void;
  enquiries: EnquirySummary[];
}

interface AiBrief {
  headline: string;
  costInsights: string[];
  delayMitigationActions: string[];
  growthOpportunities: string[];
  dataNote: string;
}

export const ShreeDataIntelligence: React.FC<ShreeDataIntelligenceProps> = ({
  onNavigate,
  enquiries,
}) => {
  const [typeFilter, setTypeFilter] = useState<'All' | 'Residential' | 'Commercial' | 'Villa'>('All');
  const [showIntegrationSpecs, setShowIntegrationSpecs] = useState(false);

  // Interactive What-If Delay Risk Simulator (explicitly labelled illustrative model)
  const [simMaterialLeadDays, setSimMaterialLeadDays] = useState(6);
  const [simAttendancePct, setSimAttendancePct] = useState(86);
  const [simWeatherImpact, setSimWeatherImpact] = useState(25);

  // AI Executive Brief state
  const [briefLoading, setBriefLoading] = useState(false);
  const [briefError, setBriefError] = useState('');
  const [aiBrief, setAiBrief] = useState<AiBrief | null>(null);

  const filteredSites = useMemo(() => {
    if (typeFilter === 'All') return SAMPLE_SITE_METRICS;
    return SAMPLE_SITE_METRICS.filter((s) => s.type === typeFilter);
  }, [typeFilter]);

  const kpis = useMemo(() => {
    const totalBudget = filteredSites.reduce((sum, s) => sum + s.budgetLakhs, 0);
    const totalActual = filteredSites.reduce((sum, s) => sum + s.actualLakhs, 0);
    const variancePct = totalBudget > 0 ? ((totalActual - totalBudget) / totalBudget) * 100 : 0;
    const totalRevenue = filteredSites.reduce((sum, s) => sum + s.revenueRecognizedLakhs, 0);
    const avgLabour =
      filteredSites.length > 0
        ? filteredSites.reduce((sum, s) => sum + s.labourEfficiencyPct, 0) / filteredSites.length
        : 0;
    const avgWaste =
      filteredSites.length > 0
        ? filteredSites.reduce((sum, s) => sum + s.materialWastePct, 0) / filteredSites.length
        : 0;
    const atRiskCount = filteredSites.filter((s) => s.delayRiskScore >= 45).length;

    return {
      totalBudget,
      totalActual,
      variancePct,
      totalRevenue,
      avgLabour: Math.round(avgLabour),
      avgWaste: Number(avgWaste.toFixed(1)),
      atRiskCount,
    };
  }, [filteredSites]);

  // Transparent deterministic formula for the illustrative what-if delay simulator
  const simulatedRisk = useMemo(() => {
    const attendancePenalty = Math.max(0, 95 - simAttendancePct) * 1.4;
    const leadTimePenalty = simMaterialLeadDays * 2.3;
    const weatherPenalty = simWeatherImpact * 0.45;
    const score = Math.min(100, Math.max(5, Math.round(attendancePenalty + leadTimePenalty + weatherPenalty)));
    const projectedDays = Math.max(0, Math.round((score - 22) * 0.38));

    let label: 'Low Risk' | 'Moderate Delay Risk' | 'High Delay Risk' = 'Low Risk';
    if (score >= 60) label = 'High Delay Risk';
    else if (score >= 35) label = 'Moderate Delay Risk';

    return { score, projectedDays, label };
  }, [simMaterialLeadDays, simAttendancePct, simWeatherImpact]);

  const enquiryChartData = useMemo(() => {
    return SAMPLE_REVENUE_SERIES.map((item, idx) =>
      idx === SAMPLE_REVENUE_SERIES.length - 1
        ? { ...item, enquiries: item.enquiries + enquiries.length }
        : item
    );
  }, [enquiries.length]);

  const handleExportCsv = () => {
    const headers = [
      'Site Name',
      'Category',
      'Location',
      'Budget (INR Lakhs)',
      'Actual Spend (INR Lakhs)',
      'Completion %',
      'Planned %',
      'Labour Efficiency %',
      'Material Waste %',
      'Illustrative Delay Risk',
      'Estimated Delay Days',
    ];
    const rows = filteredSites.map((s) => [
      `"${s.name}"`,
      s.type,
      `"${s.location}"`,
      s.budgetLakhs,
      s.actualLakhs,
      s.completionPct,
      s.plannedPct,
      s.labourEfficiencyPct,
      s.materialWastePct,
      `"${s.delayRiskLabel}"`,
      s.estimatedDelayDays,
    ]);

    const csv = [
      '# SAMPLE PORTFOLIO DATASET — SHREE DATTA CONSTRUCTIONS',
      headers.join(','),
      ...rows.map((r) => r.join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shree-data-intelligence-sample-report-${typeFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleGenerateAiBrief = async () => {
    setBriefError('');
    setBriefLoading(true);
    try {
      const res = await fetch('/api/ai/analytics-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          scopeLabel: `${typeFilter} Sample Projects (${filteredSites.length} sites)`,
          metrics: {
            kpis,
            sites: filteredSites.map((s) => ({
              name: s.name,
              budgetLakhs: s.budgetLakhs,
              actualLakhs: s.actualLakhs,
              completionPct: s.completionPct,
              plannedPct: s.plannedPct,
              wastePct: s.materialWastePct,
              delayRiskLabel: s.delayRiskLabel,
              primaryRiskFactor: s.primaryRiskFactor,
            })),
            sessionEnquiriesCount: enquiries.length,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to generate AI executive report.');
      }
      setAiBrief(data.brief);
    } catch (err) {
      setBriefError(err instanceof Error ? err.message : 'Unable to reach AI analytics endpoint.');
    } finally {
      setBriefLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#0A192F] py-8">
      <div className="mx-auto max-w-[1400px] px-4 sm:px-6 lg:px-8">
        {/* Top Module Header */}
        <div className="flex flex-col gap-4 border-b border-white/10 pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="inline-flex items-center gap-1.5 text-xs text-[#A8B8CC] hover:text-[#D4AF37] transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Platform Overview
            </button>
            <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              RUTUILOVEX Data Intelligence
            </h1>
            <p className="mt-1 text-sm text-[#A8B8CC]">
              Project Cost Analysis · Material Usage · Labour Productivity · Revenue & Delay Risk
              Simulation
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Project Category Filter */}
            <div
              role="tablist"
              aria-label="Filter Portfolio Analytics"
              className="inline-flex items-center rounded-md border border-white/15 bg-[#112240] p-1"
            >
              {(['All', 'Residential', 'Commercial', 'Villa'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={typeFilter === cat}
                  onClick={() => setTypeFilter(cat)}
                  className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    typeFilter === cat
                      ? 'bg-[#D4AF37] text-[#0A192F] font-semibold'
                      : 'text-[#A8B8CC] hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#112240] px-3.5 py-2 text-xs font-medium text-white hover:border-[#D4AF37]/60 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Download className="h-3.5 w-3.5 text-[#D4AF37]" />
              Download CSV
            </button>

            <button
              type="button"
              onClick={handleGenerateAiBrief}
              disabled={briefLoading}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#D4AF37] px-4 py-2 text-xs font-semibold text-[#0A192F] hover:bg-[#F0C75E] transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 min-h-[40px]"
            >
              {briefLoading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              Generate AI Report
            </button>
          </div>
        </div>

        {/* Mandatory Transparent Sample Data Notice */}
        <div className="mt-6 flex flex-col gap-3 rounded-lg border border-[#D4AF37]/35 bg-[#112240] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
            <div className="text-xs leading-relaxed text-[#A8B8CC]">
              <strong className="font-semibold text-white">Sample Portfolio Dataset Active:</strong>{' '}
              Charts and delay risk metrics below use clearly labelled illustrative sample data for
              Shree Datta Constructions ({filteredSites.length} sample sites) so you can explore the
              analytics workflow safely without fabricated production claims. Enquiries logged in
              this session ({enquiries.length}) are reflected live in the Enquiry Analysis chart.
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowIntegrationSpecs((p) => !p)}
            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 bg-[#1B2B45] px-3 py-2 text-xs font-medium text-[#F0C75E] hover:border-[#D4AF37] whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            <Database className="h-3.5 w-3.5" />
            {showIntegrationSpecs ? 'Hide ERP Endpoints' : 'ERP & ML Integration'}
          </button>
        </div>

        {/* Backend & ML Integration Points Drawer */}
        {showIntegrationSpecs && (
          <div className="mt-4 rounded-lg border border-white/10 bg-[#1B2B45]/90 p-5 text-xs">
            <h2 className="font-display text-sm font-semibold text-white">
              Backend Integration Points for Live ERP, Site Logs & ML Forecasting
            </h2>
            <p className="mt-1 text-[#A8B8CC]">
              Replace the sample dataset module with live site feeds by wiring your ERP, Tally, or
              ML inference service to these server endpoints:
            </p>
            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-md border border-white/10 bg-[#0A192F] p-3.5">
                <div className="font-mono text-[#D4AF37]">GET /api/erp/projects-cost</div>
                <p className="mt-1 text-[#A8B8CC]">
                  Streams live BOQ budgets, contractor bills, and cement/steel GRN material ledgers.
                </p>
              </div>
              <div className="rounded-md border border-white/10 bg-[#0A192F] p-3.5">
                <div className="font-mono text-[#D4AF37]">POST /api/ml/delay-predict</div>
                <p className="mt-1 text-[#A8B8CC]">
                  Accepts daily attendance, weather alerts, and vendor lead-times to return
                  calibrated ML schedule slippage probabilities.
                </p>
              </div>
              <div className="rounded-md border border-white/10 bg-[#0A192F] p-3.5">
                <div className="font-mono text-[#D4AF37]">POST /api/ai/analytics-brief</div>
                <p className="mt-1 text-[#A8B8CC]">
                  Active today — invokes Gemini server-side to produce executive summaries from the
                  currently loaded portfolio metrics.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* AI Executive Brief Output */}
        {briefError && (
          <div
            role="alert"
            className="mt-4 rounded-md border border-red-500/40 bg-red-950/40 px-4 py-3 text-xs text-red-200"
          >
            {briefError}
          </div>
        )}

        {aiBrief && (
          <section className="mt-6 rounded-lg border border-[#D4AF37]/40 bg-[#1B2B45]/90 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-medium text-[#D4AF37]">
                  AI Executive Operations Brief · Sample Dataset Analysis
                </div>
                <h2 className="mt-1 font-display text-lg font-bold text-white">
                  {aiBrief.headline}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setAiBrief(null)}
                className="text-xs text-[#A8B8CC] hover:text-white"
              >
                Dismiss
              </button>
            </div>
            <div className="mt-4 grid gap-5 md:grid-cols-3 text-xs">
              <div>
                <div className="font-semibold text-white">Cost & Material Insights</div>
                <ul className="mt-2 space-y-1.5 text-[#A8B8CC]">
                  {aiBrief.costInsights.map((c) => (
                    <li key={c}>• {c}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-white">Delay Mitigation Actions</div>
                <ul className="mt-2 space-y-1.5 text-[#A8B8CC]">
                  {aiBrief.delayMitigationActions.map((a) => (
                    <li key={a}>• {a}</li>
                  ))}
                </ul>
              </div>
              <div>
                <div className="font-semibold text-white">Business Growth Opportunities</div>
                <ul className="mt-2 space-y-1.5 text-[#A8B8CC]">
                  {aiBrief.growthOpportunities.map((g) => (
                    <li key={g}>• {g}</li>
                  ))}
                </ul>
              </div>
            </div>
            <p className="mt-4 border-t border-white/10 pt-3 text-[11px] text-[#A8B8CC]">
              {aiBrief.dataNote}
            </p>
          </section>
        )}

        {/* Top 4 Executive KPI Cards */}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
            <div className="text-xs text-[#A8B8CC]">Sample Portfolio Budget vs. Actual</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              ₹{(kpis.totalActual / 100).toFixed(2)} Cr
            </div>
            <div className="mt-1 text-xs tabular-nums text-[#A8B8CC]">
              Budget ₹{(kpis.totalBudget / 100).toFixed(2)} Cr ·{' '}
              <span className={kpis.variancePct > 2 ? 'text-amber-400' : 'text-emerald-400'}>
                {kpis.variancePct >= 0 ? '+' : ''}
                {kpis.variancePct.toFixed(1)}% variance
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
            <div className="text-xs text-[#A8B8CC]">Recognized Revenue (Sample)</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-[#D4AF37] tabular-nums">
              ₹{(kpis.totalRevenue / 100).toFixed(2)} Cr
            </div>
            <div className="mt-1 text-xs text-[#A8B8CC]">
              Across {filteredSites.length} tracked portfolio site{filteredSites.length === 1 ? '' : 's'}
            </div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
            <div className="text-xs text-[#A8B8CC]">Labour Efficiency · Material Waste</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {kpis.avgLabour}% <span className="text-sm text-[#A8B8CC]">/ {kpis.avgWaste}% waste</span>
            </div>
            <div className="mt-1 text-xs text-[#A8B8CC]">Target benchmark ≥ 85% efficiency</div>
          </div>

          <div className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-5">
            <div className="text-xs text-[#A8B8CC]">Sites Flagged for Schedule Review</div>
            <div className="mt-2 font-mono text-2xl font-semibold text-white tabular-nums">
              {kpis.atRiskCount} / {filteredSites.length}
            </div>
            <div className="mt-1 text-xs text-[#A8B8CC]">
              {enquiries.length} live session enquiries synced
            </div>
          </div>
        </div>

        {/* Row 1 Charts: Project Cost Analysis + Revenue & Enquiry Growth */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Project Cost Analysis */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Project Cost Analysis (Sample Data)
                </h2>
                <p className="text-xs text-[#A8B8CC]">
                  Budgeted vs. actual spend per site in ₹ Lakhs
                </p>
              </div>
              <span className="font-mono text-xs text-[#D4AF37]">INR Lakhs</span>
            </div>

            <div className="mt-5 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={filteredSites} margin={{ top: 8, right: 12, left: -10, bottom: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#A8B8CC', fontSize: 11 }}
                    tickFormatter={(v: string) => v.split(' ')[0]}
                  />
                  <YAxis tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A192F',
                      borderColor: 'rgba(212,175,55,0.4)',
                      borderRadius: '6px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#A8B8CC' }} />
                  <Bar dataKey="budgetLakhs" name="Budget (₹L)" fill="#385A8A" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="actualLakhs" name="Actual (₹L)" fill="#D4AF37" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Revenue & Business Growth Dashboard */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-6">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Revenue & Business Growth Trend (Sample Data)
                </h2>
                <p className="text-xs text-[#A8B8CC]">
                  6-month billing revenue vs. direct execution cost (₹ Lakhs)
                </p>
              </div>
              <span className="font-mono text-xs text-[#D4AF37]">Jul – Dec</span>
            </div>

            <div className="mt-5 h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SAMPLE_REVENUE_SERIES} margin={{ top: 8, right: 12, left: -10, bottom: 8 }}>
                  <defs>
                    <linearGradient id="goldRevGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4AF37" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#D4AF37" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="navyCostGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#60A5FA" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="month" tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A192F',
                      borderColor: 'rgba(212,175,55,0.4)',
                      borderRadius: '6px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '12px', color: '#A8B8CC' }} />
                  <Area
                    type="monotone"
                    dataKey="revenueLakhs"
                    name="Revenue (₹L)"
                    stroke="#D4AF37"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#goldRevGrad)"
                  />
                  <Area
                    type="monotone"
                    dataKey="costLakhs"
                    name="Execution Cost (₹L)"
                    stroke="#60A5FA"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#navyCostGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
        </div>

        {/* Row 2 Charts: Material Usage Analytics + Labour Productivity + Customer Enquiry Pipeline */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Material Usage Analytics */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-5">
            <h2 className="font-display text-base font-semibold text-white">
              Material Usage Analytics (Sample)
            </h2>
            <p className="text-xs text-[#A8B8CC]">
              Planned BOQ vs. actual consumption and site wastage percentage
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#A8B8CC]">
                    <th className="py-2.5 font-medium">Material</th>
                    <th className="py-2.5 text-right font-medium">Planned</th>
                    <th className="py-2.5 text-right font-medium">Actual</th>
                    <th className="py-2.5 text-right font-medium">Waste</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {SAMPLE_MATERIAL_USAGE.map((m) => (
                    <tr key={m.material} className="hover:bg-white/[0.02]">
                      <td className="py-2.5 font-medium text-white">{m.material}</td>
                      <td className="py-2.5 text-right font-mono text-[#A8B8CC] tabular-nums">
                        {m.planned.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 text-right font-mono text-white tabular-nums">
                        {m.actual.toLocaleString('en-IN')}
                      </td>
                      <td
                        className={`py-2.5 text-right font-mono tabular-nums ${
                          m.wastePct > 3.5 ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {m.wastePct.toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Labour Productivity Analysis */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-4">
            <h2 className="font-display text-base font-semibold text-white">
              Labour Productivity by Trade (Sample)
            </h2>
            <p className="text-xs text-[#A8B8CC]">Output efficiency % against civil benchmark</p>

            <div className="mt-4 h-[230px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={SAMPLE_LABOUR_PRODUCTIVITY}
                  layout="vertical"
                  margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis type="number" domain={[60, 100]} tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <YAxis
                    type="category"
                    dataKey="trade"
                    width={96}
                    tick={{ fill: '#FFFFFF', fontSize: 11 }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A192F',
                      borderColor: 'rgba(212,175,55,0.4)',
                      borderRadius: '6px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="efficiency" name="Efficiency %" radius={[0, 3, 3, 0]}>
                    {SAMPLE_LABOUR_PRODUCTIVITY.map((entry) => (
                      <Cell
                        key={entry.trade}
                        fill={entry.efficiency >= entry.benchmark ? '#D4AF37' : '#F59E0B'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Customer Enquiry Analysis */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-3">
            <h2 className="font-display text-base font-semibold text-white">
              Customer Enquiry Funnel
            </h2>
            <p className="text-xs text-[#A8B8CC]">
              Sample monthly enquiries + {enquiries.length} live session capture
              {enquiries.length === 1 ? '' : 's'}
            </p>

            <div className="mt-4 h-[190px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={enquiryChartData} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="month" tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <YAxis tick={{ fill: '#A8B8CC', fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0A192F',
                      borderColor: 'rgba(212,175,55,0.4)',
                      borderRadius: '6px',
                      color: '#FFFFFF',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="enquiries" name="Enquiries" fill="#60A5FA" radius={[2, 2, 0, 0]} />
                  <Bar dataKey="conversions" name="Converted" fill="#D4AF37" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-3 text-xs">
              <span className="text-[#A8B8CC]">Sample Avg Conversion</span>
              <span className="font-mono font-semibold text-[#D4AF37] tabular-nums">16.8%</span>
            </div>
          </section>
        </div>

        {/* Row 3: Interactive Project Delay Prediction Simulator + Site Performance Dashboard */}
        <div className="mt-6 grid gap-6 lg:grid-cols-12">
          {/* Interactive Project Delay Prediction (What-If Risk Model) */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-white">
                Project Delay Risk Simulator
              </h2>
              <SlidersHorizontal className="h-4 w-4 text-[#D4AF37]" aria-hidden="true" />
            </div>
            <p className="mt-1 text-xs text-[#A8B8CC]">
              Illustrative heuristic risk model — adjust site variables to test schedule sensitivity
              before wiring historical ML weights.
            </p>

            <div className="mt-5 space-y-4">
              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#A8B8CC]">Material Lead-Time Slippage</span>
                  <span className="font-mono text-white tabular-nums">{simMaterialLeadDays} days</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={21}
                  value={simMaterialLeadDays}
                  onChange={(e) => setSimMaterialLeadDays(Number(e.target.value))}
                  aria-label="Material Lead-Time Slippage in days"
                  className="mt-1.5 w-full accent-[#D4AF37]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#A8B8CC]">Daily Crew Attendance</span>
                  <span className="font-mono text-white tabular-nums">{simAttendancePct}%</span>
                </div>
                <input
                  type="range"
                  min={55}
                  max={100}
                  value={simAttendancePct}
                  onChange={(e) => setSimAttendancePct(Number(e.target.value))}
                  aria-label="Daily Crew Attendance Percentage"
                  className="mt-1.5 w-full accent-[#D4AF37]"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs">
                  <span className="text-[#A8B8CC]">Monsoon / Weather Exposure Index</span>
                  <span className="font-mono text-white tabular-nums">{simWeatherImpact}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={simWeatherImpact}
                  onChange={(e) => setSimWeatherImpact(Number(e.target.value))}
                  aria-label="Weather Exposure Index"
                  className="mt-1.5 w-full accent-[#D4AF37]"
                />
              </div>
            </div>

            {/* Simulated Outcome (No hue-only signaling — explicit icon + text label) */}
            <div className="mt-6 rounded-md border border-white/10 bg-[#0A192F] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#A8B8CC]">Simulated Schedule Status</span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold ${
                    simulatedRisk.label === 'High Delay Risk'
                      ? 'text-red-400'
                      : simulatedRisk.label === 'Moderate Delay Risk'
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {simulatedRisk.label === 'Low Risk' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  )}
                  {simulatedRisk.label}
                </span>
              </div>

              <div className="mt-3 flex items-baseline justify-between">
                <div className="font-mono text-2xl font-bold text-white tabular-nums">
                  {simulatedRisk.projectedDays} days
                </div>
                <div className="font-mono text-xs text-[#A8B8CC] tabular-nums">
                  Risk Index: {simulatedRisk.score} / 100
                </div>
              </div>
              <p className="mt-2 text-[11px] text-[#A8B8CC]">
                Illustrative estimate based on slider inputs. Connect historical DPR logs via{' '}
                <span className="font-mono text-white">/api/ml/delay-predict</span> for trained ML
                predictions.
              </p>
            </div>
          </section>

          {/* Project Performance Dashboard Table */}
          <section className="rounded-lg border border-white/10 bg-[#1B2B45]/80 p-6 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-semibold text-white">
                  Project Performance Dashboard (Sample Sites)
                </h2>
                <p className="text-xs text-[#A8B8CC]">
                  Progress vs. baseline plan, material control, and illustrative delay risk status
                </p>
              </div>
              <span className="text-xs text-[#A8B8CC] tabular-nums">
                Showing {filteredSites.length} site{filteredSites.length === 1 ? '' : 's'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[#A8B8CC]">
                    <th className="py-3 font-medium">Project Site</th>
                    <th className="py-3 text-right font-medium">Actual / Budget</th>
                    <th className="py-3 text-right font-medium">Progress</th>
                    <th className="py-3 text-right font-medium">Labour</th>
                    <th className="py-3 font-medium pl-4">Risk Status & Primary Factor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10">
                  {filteredSites.map((site) => (
                    <tr key={site.id} className="hover:bg-white/[0.02]">
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-white">{site.name}</div>
                        <div className="text-[11px] text-[#A8B8CC]">
                          {site.type} · {site.location}
                        </div>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-white">
                        ₹{site.actualLakhs}L / ₹{site.budgetLakhs}L
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums">
                        <span className="text-white">{site.completionPct}%</span>
                        <span className="text-[#A8B8CC]"> (Plan {site.plannedPct}%)</span>
                      </td>
                      <td className="py-3 text-right font-mono tabular-nums text-white">
                        {site.labourEfficiencyPct}%
                      </td>
                      <td className="py-3 pl-4">
                        <div
                          className={`font-semibold ${
                            site.delayRiskLabel === 'High Delay Risk'
                              ? 'text-red-400'
                              : site.delayRiskLabel === 'Moderate Delay Risk'
                              ? 'text-amber-400'
                              : 'text-emerald-400'
                          }`}
                        >
                          {site.delayRiskLabel}
                          {site.estimatedDelayDays > 0 ? ` (~${site.estimatedDelayDays}d)` : ''}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#A8B8CC]">
                          {site.primaryRiskFactor}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
