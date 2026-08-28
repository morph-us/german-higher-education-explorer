"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  EnrollmentLineChart,
  ShareAreaChart,
} from "@/components/charts/Charts";
import {
  ChartFrame,
  Delta,
  InsightList,
  KpiCard,
  OverlayToggles,
  Section,
} from "@/components/dashboard/ui";
import {
  calculateCAGR,
  calculateChange,
  calculateEnrollmentIndex,
  calculatePeak,
  calculatePercentChange,
  calculatePercentagePointChange,
  calculateShare,
  calculateVolatility,
  latestValid,
  nYearPercent,
  observationAt,
  yoySeries,
} from "@/lib/analytics";
import {
  classifyMomentum,
  classifyPeakState,
  trendForWindow,
  troughAfterPeak,
} from "@/lib/classify";
import { CHART } from "@/lib/constants";
import { fetchProcessedJson } from "@/lib/data/load-client";
import { projectLinearTrend } from "@/lib/forecast";
import {
  formatCagr,
  formatNumber,
  formatPct,
  formatPp,
  formatSignedPct,
} from "@/lib/formatters";
import { universityInsights } from "@/lib/insights";
import type { Observation, UniversityFile } from "@/lib/types";
import { COVID_END_YEAR, COVID_START_YEAR } from "@/lib/types";

const emptyOverlays = { female: false, male: false, german: false, foreign: false };

export function UniversityView({ data }: { data: UniversityFile }) {
  const [overlays, setOverlays] = useState(emptyOverlays);
  const [showIndex, setShowIndex] = useState(false);
  const [windowYears, setWindowYears] = useState<5 | 10 | "full">(10);
  const [compare, setCompare] = useState<UniversityFile | null>(null);

  const latest = latestValid(data.series);
  const peak = calculatePeak(data.series);
  const first = data.series.find((o) => o.total != null);
  const year = latest?.year ?? data.series.at(-1)?.year ?? 0;

  const femaleShare = calculateShare(latest?.female ?? null, latest?.total ?? null);
  const maleShare = calculateShare(latest?.male ?? null, latest?.total ?? null);
  const foreignShare = calculateShare(latest?.foreign ?? null, latest?.total ?? null);
  const germanShare = calculateShare(latest?.german ?? null, latest?.total ?? null);
  const c1 = nYearPercent(data.series, year, 1);
  const c3 = nYearPercent(data.series, year, 3);
  const c5 = nYearPercent(data.series, year, 5);
  const c10 = nYearPercent(data.series, year, 10);
  const cFull = first
    ? calculatePercentChange(latest?.total ?? null, first.total)
    : null;
  const yearsSpan = first && latest ? latest.year - first.year : 0;
  const cagrFull = calculateCAGR(latest?.total ?? null, first?.total ?? null, yearsSpan);
  const cagr5 = calculateCAGR(
    latest?.total ?? null,
    observationAt(data.series, year - 5)?.total ?? null,
    5,
  );
  const cagr10 = calculateCAGR(
    latest?.total ?? null,
    observationAt(data.series, year - 10)?.total ?? null,
    10,
  );
  const fromPeak = calculatePercentChange(latest?.total ?? null, peak?.enrollment ?? null);
  const fromPeakAbs = calculateChange(latest?.total ?? null, peak?.enrollment ?? null);
  const volatility = calculateVolatility(data.series);
  const trend = trendForWindow(data.series, year, windowYears);
  const trend5 = trendForWindow(data.series, year, 5);
  const trend10 = trendForWindow(data.series, year, 10);
  const trendFull = trendForWindow(data.series, year, "full");
  const momentum = classifyMomentum(c1, c5, c10);
  const peakState = classifyPeakState({
    latest: latest?.total ?? null,
    peak: peak?.enrollment ?? null,
    peakYear: peak?.year ?? null,
    latestYear: year,
    change1yPct: c1,
    change3yPct: c3,
    troughAfterPeak: peak ? troughAfterPeak(data.series, peak.year) : null,
  });

  const covidPct = calculatePercentChange(
    observationAt(data.series, COVID_END_YEAR)?.total ?? null,
    observationAt(data.series, COVID_START_YEAR)?.total ?? null,
  );

  const firstForeignShare = first
    ? calculateShare(first.foreign, first.total)
    : null;
  const foreignPp = calculatePercentagePointChange(foreignShare, firstForeignShare);
  const foreign5 = calculateChange(
    latest?.foreign ?? null,
    observationAt(data.series, year - 5)?.foreign ?? null,
  );
  const foreign10 = calculateChange(
    latest?.foreign ?? null,
    observationAt(data.series, year - 10)?.foreign ?? null,
  );
  const femalePp = calculatePercentagePointChange(
    femaleShare,
    first ? calculateShare(first.female, first.total) : null,
  );

  const indexValues = calculateEnrollmentIndex(data.series.map((s) => s.total));
  const projections = projectLinearTrend(data.series, 3, 10);

  const chartData = useMemo(() => {
    const hist = data.series.map((s, i) => ({
      semester: s.semester,
      year: s.year,
      total: showIndex ? indexValues[i] : s.total,
      female: overlays.female ? (showIndex ? null : s.female) : undefined,
      male: overlays.male ? (showIndex ? null : s.male) : undefined,
      german: overlays.german ? (showIndex ? null : s.german) : undefined,
      foreign: overlays.foreign ? (showIndex ? null : s.foreign) : undefined,
      projected: false as boolean | undefined,
    }));
    if (showIndex) return hist;
    return [
      ...hist,
      ...projections.map((p) => ({
        semester: p.semester,
        year: p.year,
        total: p.value,
        female: undefined,
        male: undefined,
        german: undefined,
        foreign: undefined,
        projected: true,
      })),
    ];
  }, [data.series, overlays, showIndex, indexValues, projections]);

  const series = [
    { key: "total", label: showIndex ? "Enrollment index" : "Total students", color: CHART.total },
    ...(overlays.female && !showIndex ? [{ key: "female", label: "Female", color: CHART.female }] : []),
    ...(overlays.male && !showIndex ? [{ key: "male", label: "Male", color: CHART.male }] : []),
    ...(overlays.german && !showIndex
      ? [{ key: "german", label: "German nationality", color: CHART.german }]
      : []),
    ...(overlays.foreign && !showIndex
      ? [{ key: "foreign", label: "Foreign nationality", color: CHART.foreign }]
      : []),
  ];

  const peakMark =
    peak && !showIndex ? { x: peak.semester, y: peak.enrollment } : null;
  const latestMark =
    latest && latest.total != null && !showIndex
      ? { x: latest.semester, y: latest.total }
      : null;

  const yoy = yoySeries(data.series);

  async function loadCompare(code: string) {
    const file = await fetchProcessedJson<UniversityFile>(`universities/${code}.json`);
    setCompare(file);
  }

  return (
    <div className="space-y-12">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">
          Destatis institution {data.code}
        </p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">{data.name}</h1>
        <p className="mt-3 text-muted">
          Latest available semester: {latest?.semester ?? "No data"}. Enrollment figures use
          nationality = Total and sex = Total unless a breakdown is selected.
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <Link className="rounded-full border border-line px-3 py-1 hover:bg-accent-soft" href={`/compare?universities=${data.code}`}>
            Compare
          </Link>
          <Link className="rounded-full border border-line px-3 py-1 hover:bg-accent-soft" href="/rankings">
            Rankings
          </Link>
        </div>
      </div>

      <nav className="flex gap-2 overflow-x-auto text-sm" aria-label="On this page">
        {[
          ["history", "History"],
          ["growth", "Growth"],
          ["demographics", "Demographics"],
          ["benchmark", "Germany benchmark"],
          ["similar", "Similar universities"],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`} className="shrink-0 rounded-full bg-accent-soft px-3 py-1">
            {label}
          </a>
        ))}
      </nav>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Latest enrollment" value={formatNumber(latest?.total ?? null)} hint={latest?.semester} />
        <KpiCard
          label="Historical peak"
          value={formatNumber(peak?.enrollment ?? null)}
          hint={peak ? `${peak.semester}` : undefined}
        />
        <KpiCard label="Change from peak" value={formatSignedPct(fromPeak)} hint={fromPeakAbs != null ? `${fromPeakAbs > 0 ? "+" : ""}${formatNumber(fromPeakAbs)} students` : undefined} />
        <KpiCard label="1-year change" value={formatSignedPct(c1)} />
        <KpiCard label="5-year change" value={formatSignedPct(c5)} />
        <KpiCard label="10-year change" value={formatSignedPct(c10)} />
        <KpiCard label="Female share" value={formatPct(femaleShare)} hint={`Male ${formatPct(maleShare)}`} />
        <KpiCard
          label="Foreign-nationality share"
          value={formatPct(foreignShare)}
          hint={`German nationality ${formatPct(germanShare)}`}
        />
      </div>

      <Section title="Automated observations" question="What stands out in the numbers?">
        <p className="mb-4 text-sm text-muted">
          These sentences are produced by formulas. They do not explain why enrollment changed.
        </p>
        <InsightList items={universityInsights(data.series)} />
      </Section>

      <Section id="history" title="Enrollment history" question="How has enrollment moved since the first available semester?">
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <OverlayToggles value={overlays} onChange={setOverlays} />
          <label className="inline-flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showIndex} onChange={(e) => setShowIndex(e.target.checked)} />
            Enrollment index (first valid year = 100)
          </label>
        </div>
        {showIndex ? (
          <p className="mb-3 text-sm text-muted">
            The index measures relative growth rather than absolute university size. Overlays are hidden in index mode.
          </p>
        ) : (
          <p className="mb-3 text-sm text-muted">
            Dashed continuation after the latest semester is a trend-based projection, not a predicted student count.
          </p>
        )}
        <ChartFrame title={`${data.name} enrollment`} heightClass="h-96">
          <EnrollmentLineChart
            data={chartData}
            series={series}
            markPeak={peakMark}
            markLatest={latestMark}
          />
        </ChartFrame>
      </Section>

      <Section id="growth" title="Growth analysis" question="Is recent momentum different from the long-term path?">
        <div className="overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[36rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">Window</th>
                <th className="px-4 py-3 font-medium">Change</th>
                <th className="px-4 py-3 font-medium">CAGR</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["1 year", c1, null],
                ["3 years", c3, calculateCAGR(latest?.total ?? null, observationAt(data.series, year - 3)?.total ?? null, 3)],
                ["5 years", c5, cagr5],
                ["10 years", c10, cagr10],
                ["Full available history", cFull, cagrFull],
              ].map(([label, pct, cagr]) => (
                <tr key={String(label)} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{label}</td>
                  <td className="px-4 py-3">
                    <Delta value={pct as number | null} />
                  </td>
                  <td className="px-4 py-3">{formatCagr(cagr as number | null)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-sm text-muted">
          CAGR is an annualized growth rate: (latest / initial)^(1 / years) − 1. It is not calculated when the starting value is missing or zero.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-3">
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Trend ({windowYears === "full" ? "full history" : `last ${windowYears} years`})</h3>
            <label className="mt-2 block text-sm text-muted">
              Window
              <select
                className="ml-2 rounded-full border border-line bg-paper px-2 py-1"
                value={String(windowYears)}
                onChange={(e) => setWindowYears(e.target.value === "full" ? "full" : (Number(e.target.value) as 5 | 10))}
              >
                <option value="5">Last 5 years</option>
                <option value="10">Last 10 years</option>
                <option value="full">Full history</option>
              </select>
            </label>
            <p className="mt-3 text-xl">{trend.label}</p>
            <p className="mt-2 text-sm text-muted">
              Slope {trend.slope == null ? "No data" : `${trend.slope.toFixed(1)} students / year`}
              {trend.relativeAnnualChange != null
                ? ` (${formatSignedPct(trend.relativeAnnualChange * 100)} of mean enrollment)`
                : ""}
              . Thresholds are documented on the methodology page.
            </p>
            <ul className="mt-3 text-sm text-muted">
              <li>5y: {trend5.label}</li>
              <li>10y: {trend10.label}</li>
              <li>Full: {trendFull.label}</li>
            </ul>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Enrollment momentum</h3>
            <p className="mt-3 text-xl">{momentum}</p>
            <p className="mt-2 text-sm text-muted">
              10-year {formatSignedPct(c10)} · 5-year {formatSignedPct(c5)} · 1-year {formatSignedPct(c1)}
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Peak / recovery state</h3>
            <p className="mt-3 text-xl">{peakState.state}</p>
            <ul className="mt-2 space-y-1 text-sm text-muted">
              {peakState.evidence.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted">Descriptive classification, not a forecast.</p>
          </article>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Volatility</h3>
            <p className="mt-3 text-2xl">
              {volatility == null ? "Insufficient history" : `${volatility.toFixed(1)} pp`}
            </p>
            <p className="mt-2 text-sm text-muted">
              Sample standard deviation of year-over-year percentage changes. Requires at least five valid YoY observations.
            </p>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">COVID-era period</h3>
            <p className="mt-3 text-2xl">{formatSignedPct(covidPct)}</p>
            <p className="mt-2 text-sm text-muted">
              Enrollment change from WS 2019/20 to WS 2023/24. This observational series cannot establish that COVID caused the change.
            </p>
          </article>
        </div>
      </Section>

      <Section id="demographics" title="Demographic composition" question="Are composition shifts concentrated in one group?">
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartFrame title="Sex share over time">
            <ShareAreaChart
              percent
              data={data.series.map((s) => ({
                semester: s.semester,
                Female: calculateShare(s.female, s.total),
                Male: calculateShare(s.male, s.total),
              }))}
              areas={[
                { key: "Female", label: "Female share", color: CHART.female },
                { key: "Male", label: "Male share", color: CHART.male },
              ]}
            />
          </ChartFrame>
          <ChartFrame title="Nationality share over time">
            <ShareAreaChart
              percent
              data={data.series.map((s) => ({
                semester: s.semester,
                German: calculateShare(s.german, s.total),
                Foreign: calculateShare(s.foreign, s.total),
              }))}
              areas={[
                { key: "German", label: "German nationality", color: CHART.german },
                { key: "Foreign", label: "Foreign nationality", color: CHART.foreign },
              ]}
            />
          </ChartFrame>
        </div>
        <div className="mt-6">
          <ChartFrame
            title="Four-category composition"
            description="German female, German male, foreign female, foreign male as 100% stacked shares of total enrollment."
          >
            <ShareAreaChart
              percent
              data={data.series.map((s) => ({
                semester: s.semester,
                germanFemale: calculateShare(s.germanFemale, s.total),
                germanMale: calculateShare(s.germanMale, s.total),
                foreignFemale: calculateShare(s.foreignFemale, s.total),
                foreignMale: calculateShare(s.foreignMale, s.total),
              }))}
              areas={[
                { key: "germanFemale", label: "German female", color: CHART.germanFemale },
                { key: "germanMale", label: "German male", color: CHART.germanMale },
                { key: "foreignFemale", label: "Foreign female", color: CHART.foreignFemale },
                { key: "foreignMale", label: "Foreign male", color: CHART.foreignMale },
              ]}
            />
          </ChartFrame>
        </div>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Nationality composition</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt>Latest foreign-nationality students</dt><dd>{formatNumber(latest?.foreign ?? null)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Latest share</dt><dd>{formatPct(foreignShare)}</dd></div>
              <div className="flex justify-between gap-4"><dt>5-year change in count</dt><dd>{formatNumber(foreign5)}</dd></div>
              <div className="flex justify-between gap-4"><dt>10-year change in count</dt><dd>{formatNumber(foreign10)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Share at start of history</dt><dd>{formatPct(firstForeignShare)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Change in share (percentage points)</dt><dd>{formatPp(foreignPp)}</dd></div>
            </dl>
          </article>
          <article className="rounded-2xl border border-line bg-card p-4">
            <h3 className="font-serif text-lg">Gender composition</h3>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4"><dt>Female share</dt><dd>{formatPct(femaleShare)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Male share</dt><dd>{formatPct(maleShare)}</dd></div>
              <div className="flex justify-between gap-4"><dt>Female enrollment, 5-year change</dt><dd>{formatNumber(calculateChange(latest?.female ?? null, observationAt(data.series, year - 5)?.female ?? null))}</dd></div>
              <div className="flex justify-between gap-4"><dt>Male enrollment, 5-year change</dt><dd>{formatNumber(calculateChange(latest?.male ?? null, observationAt(data.series, year - 5)?.male ?? null))}</dd></div>
              <div className="flex justify-between gap-4"><dt>Change in female share</dt><dd>{formatPp(femalePp)}</dd></div>
            </dl>
          </article>
        </div>
      </Section>

      <Section id="benchmark" title="Germany benchmark" question="How does this institution compare with others in the latest semester?">
        <p className="text-sm text-muted">
          Comparisons exclude institutions with missing values for that metric. Rank 1 is the highest value.
        </p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <Bench
            label="Enrollment rank"
            value={
              data.benchmark.enrollmentRank != null
                ? `${data.benchmark.enrollmentRank} of ${data.benchmark.enrollmentN} reporting institutions`
                : "No data"
            }
          />
          <Bench label="Enrollment percentile" value={formatPct(data.benchmark.enrollmentPercentile)} />
          <Bench label="Female-share percentile" value={formatPct(data.benchmark.femaleSharePercentile)} />
          <Bench label="Foreign-nationality-share percentile" value={formatPct(data.benchmark.foreignSharePercentile)} />
          <Bench label="5-year growth percentile" value={formatPct(data.benchmark.growth5yPercentile)} />
        </dl>
      </Section>

      <Section id="similar" title="Similar universities" question="Which universities have trajectories similar to this one?">
        <p className="text-sm text-muted">
          Similarity is based on enrollment size, growth trajectory and demographic composition.
          Features are z-scored across eligible institutions; distance is Euclidean. Size enters as
          log(enrollment) so a few very large universities do not dominate. Similarity is not claimed
          beyond the variables in this dataset.
        </p>
        <div className="mt-4 overflow-x-auto rounded-2xl border border-line bg-card">
          <table className="w-full min-w-[48rem] text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-3 font-medium">University</th>
                <th className="px-4 py-3 font-medium">Distance</th>
                <th className="px-4 py-3 font-medium">Students</th>
                <th className="px-4 py-3 font-medium">5y</th>
                <th className="px-4 py-3 font-medium">10y</th>
                <th className="px-4 py-3 font-medium">Female</th>
                <th className="px-4 py-3 font-medium">Foreign nat.</th>
                <th className="px-4 py-3 font-medium">vs peak</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-line bg-accent-soft/50">
                <td className="px-4 py-3">{data.name}</td>
                <td className="px-4 py-3">—</td>
                <td className="px-4 py-3">{formatNumber(latest?.total ?? null)}</td>
                <td className="px-4 py-3">{formatSignedPct(c5)}</td>
                <td className="px-4 py-3">{formatSignedPct(c10)}</td>
                <td className="px-4 py-3">{formatPct(femaleShare)}</td>
                <td className="px-4 py-3">{formatPct(foreignShare)}</td>
                <td className="px-4 py-3">{formatSignedPct(fromPeak)}</td>
              </tr>
              {data.similar.map((s) => (
                <tr key={s.code} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">
                    <Link href={`/universities/${s.code}`} className="hover:text-accent">
                      {s.name}
                    </Link>
                    <button
                      type="button"
                      className="ml-2 text-xs text-accent"
                      onClick={() => loadCompare(s.code)}
                    >
                      overlay
                    </button>
                  </td>
                  <td className="px-4 py-3">{s.distance.toFixed(2)}</td>
                  <td className="px-4 py-3">{formatNumber(s.latestEnrollment)}</td>
                  <td className="px-4 py-3">{formatSignedPct(s.change5yPct)}</td>
                  <td className="px-4 py-3">{formatSignedPct(s.change10yPct)}</td>
                  <td className="px-4 py-3">{formatPct(s.femaleShare)}</td>
                  <td className="px-4 py-3">{formatPct(s.foreignShare)}</td>
                  <td className="px-4 py-3">{formatSignedPct(s.changeFromPeakPct)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {compare ? (
          <div className="mt-4">
            <ChartFrame title={`Index overlay: ${data.name} and ${compare.name}`}>
              <EnrollmentLineChart
                data={mergeIndex(data.series, compare.series, data.code, compare.code)}
                series={[
                  { key: data.code, label: data.name, color: CHART.total },
                  { key: compare.code, label: compare.name, color: CHART.foreign },
                ]}
              />
            </ChartFrame>
          </div>
        ) : null}
      </Section>

      <Section title="Trend-based projection" question="If the recent linear trend continued, where would the line go?">
        <p className="text-sm text-muted">
          Experimental. A linear trend is fit to the last 10 years with reported enrollment and extended
          three winter semesters. The band is ±1.96 residual standard deviations. External policy,
          demographic and economic changes are not modeled. This is not a predicted student count.
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {projections.map((p) => (
            <li key={p.year} className="rounded-xl border border-line bg-card px-4 py-2">
              {p.semester}: {formatNumber(p.value)}{" "}
              <span className="text-muted">
                (interval {formatNumber(p.low)}–{formatNumber(p.high)})
              </span>
            </li>
          ))}
          {projections.length === 0 ? <li>Insufficient history for a projection.</li> : null}
        </ul>
      </Section>

      <p className="text-sm text-muted">
        Year-over-year changes used in volatility:{" "}
        {yoy
          .filter((y) => y.pct != null)
          .slice(-5)
          .map((y) => `${y.semester} ${formatSignedPct(y.pct)}`)
          .join(" · ") || "No data"}
        .
      </p>
    </div>
  );
}

function Bench({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-line bg-card p-4">
      <dt className="text-xs uppercase tracking-[0.14em] text-muted">{label}</dt>
      <dd className="mt-2 font-serif text-2xl">{value}</dd>
    </div>
  );
}

function mergeIndex(
  a: Observation[],
  b: Observation[],
  aKey: string,
  bKey: string,
) {
  const years = [...new Set([...a, ...b].map((o) => o.year))].sort((x, y) => x - y);
  const ia = calculateEnrollmentIndex(a.map((o) => o.total));
  const ib = calculateEnrollmentIndex(b.map((o) => o.total));
  const aByYear = new Map(a.map((o, i) => [o.year, ia[i]]));
  const bByYear = new Map(b.map((o, i) => [o.year, ib[i]]));
  return years.map((year) => {
    const sem = a.find((o) => o.year === year)?.semester ?? b.find((o) => o.year === year)?.semester ?? String(year);
    return { semester: sem, [aKey]: aByYear.get(year) ?? null, [bKey]: bByYear.get(year) ?? null };
  });
}
