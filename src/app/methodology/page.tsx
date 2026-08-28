import type { Metadata } from "next";
import { DATASET_MODULES } from "@/lib/forecast";
import { readProcessedJson } from "@/lib/data/load-server";
import type { Metadata as DataMetadata } from "@/lib/types";

export const metadata: Metadata = {
  title: "Methodology",
};

export default function MethodologyPage() {
  const data = readProcessedJson<DataMetadata>("metadata.json");

  return (
    <article className="prose-custom max-w-3xl space-y-8">
      <div>
        <p className="text-xs uppercase tracking-[0.16em] text-muted">Documentation</p>
        <h1 className="mt-2 font-serif text-4xl tracking-tight">Methodology</h1>
        <p className="mt-4 text-lg text-muted">
          Formulas, data rules and limitations for the German Higher Education Explorer.
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Data source</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
          <li>Agency: {data.source.agency}</li>
          <li>Platform: {data.source.platform}</li>
          <li>Statistics: {data.source.statistics}</li>
          <li>Table: {data.source.table}</li>
          <li>Winter semesters: {data.semesters[0]?.semester} through {data.latestSemester}</li>
          <li>Institution identifiers in this extract: {data.institutionCount.toLocaleString("en-US")}</li>
          <li>Source rows processed: {data.rowCount.toLocaleString("en-US")}</li>
        </ul>
        <p className="text-sm text-muted">
          Independent visualization based on publicly available Destatis data. This is not an official
          Destatis product.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">What the dataset contains</h2>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>Winter semester</li>
          <li>Higher-education institution (Destatis code and name)</li>
          <li>Sex (Total, Male, Female)</li>
          <li>Nationality classification (Total, Germans, Foreigners)</li>
          <li>Number of students</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">What it does not contain</h2>
        <p className="text-sm">
          The application only reports what can be derived from table 21311-0002. It does not contain,
          and therefore does not imply conclusions about:
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          <li>subjects or study programs</li>
          <li>Bachelor vs Master or other degree types</li>
          <li>applications, admissions or numerus clausus (NC)</li>
          <li>first-year students</li>
          <li>graduates, examination results or grades</li>
          <li>dropouts or study duration</li>
          <li>individual students, student age, or country of origin</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Nationality terminology</h2>
        <p className="text-sm leading-relaxed">
          Destatis field 2 is a nationality classification (Germans / Foreigners). This explorer uses
          “students with foreign nationality” rather than “international students”. Foreign nationality
          is not the same as incoming international mobility, place of prior education, or citizenship
          obtained after arrival. Country of origin is not in this table.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Totals and double counting</h2>
        <p className="text-sm leading-relaxed">
          The source table contains totals and their component breakdowns. Rows are never summed across
          nationality and sex combinations. Metric mapping:
        </p>
        <div className="overflow-x-auto rounded-2xl border border-line bg-card text-sm">
          <table className="w-full min-w-[32rem] text-left">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Metric</th>
                <th className="px-4 py-2 font-medium">Nationality</th>
                <th className="px-4 py-2 font-medium">Sex</th>
              </tr>
            </thead>
            <tbody>
              {[
                ["Total students", "Total", "Total"],
                ["Female", "Total", "Female"],
                ["Male", "Total", "Male"],
                ["German nationality", "Germans", "Total"],
                ["Foreign nationality", "Foreigners", "Total"],
                ["German women", "Germans", "Female"],
                ["German men", "Germans", "Male"],
                ["Foreign women", "Foreigners", "Female"],
                ["Foreign men", "Foreigners", "Male"],
              ].map((r) => (
                <tr key={r[0]} className="border-b border-line last:border-0">
                  {r.map((c, i) => (
                    <td key={i} className="px-4 py-2">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm">
          National figures are sums of institution values for that metric in the same semester, using
          only non-missing observations. Reporting-institution counts use non-missing totals.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Missing values</h2>
        <p className="text-sm leading-relaxed">
          A source <code>value</code> of <code>-</code> is stored as null (unavailable), never as zero.
          The UI shows “No data”. Percentages, rankings and trends skip missing observations. Charts
          leave gaps instead of drawing a fake zero. In this extract, {data.validation.dashValueCount.toLocaleString("en-US")}{" "}
          source cells were unavailable and {data.validation.numericValueCount.toLocaleString("en-US")} were numeric.
        </p>
        <p className="text-sm leading-relaxed">
          The source quality field <code>value_q</code> is preserved in processing counts. This build
          does not interpret a specific flag. Observed flags:{" "}
          {Object.entries(data.qualityFlags)
            .map(([k, v]) => `${k === "" ? "(empty)" : k}: ${v.toLocaleString("en-US")}`)
            .join("; ")}
          .
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Time conversion</h2>
        <p className="text-sm">
          Destatis time <code>YYYY-10P6M</code> is read as a winter semester starting in October of
          year YYYY: <code>2025-10P6M</code> → start year 2025, label <code>WS 2025/26</code>.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Analytics formulas</h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-relaxed">
          <li>Share: part / total × 100. Null if total is missing or zero.</li>
          <li>Absolute change: current − previous. Null if either value is missing.</li>
          <li>Percent change: (current − previous) / previous × 100. Null if previous is missing or zero.</li>
          <li>
            Percentage-point change: currentShare − previousShare. A move from 10% to 18% is +8
            percentage points, not “+8%”.
          </li>
          <li>
            CAGR: (latest / initial)^(1 / numberOfYears) − 1. Number of years is the calendar-year
            gap. Null if initial ≤ 0 or years ≤ 0. Labeled as an annualized growth rate.
          </li>
          <li>
            Historical peak: maximum non-missing total in the available series (or up to the selected
            semester on ranking snapshots).
          </li>
          <li>Enrollment index: studentsCurrent / studentsBaseline × 100, baseline = first valid positive total.</li>
          <li>
            Trend slope: ordinary least squares of enrollment on year. Relative annual change = slope /
            mean enrollment. Classification: ≥ +2% strong growth; ≥ +0.5% moderate growth; &gt; −0.5%
            stable; &gt; −2% moderate decline; otherwise strong decline. At least three observations.
          </li>
          <li>
            Volatility: sample standard deviation of year-over-year percent changes. Requires at least
            five valid YoY changes.
          </li>
          <li>
            Percentile: share of non-missing peer values that are less than or equal to the institution’s
            value. Rank 1 is the highest value among reporting institutions.
          </li>
          <li>
            Similarity: z-scores of log(latest enrollment), 5-year growth, 10-year growth,
            foreign-nationality share, female share, change from peak, and volatility. Euclidean
            distance; five nearest eligible institutions. Institutions with any missing feature are
            excluded.
          </li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Peak / recovery labels</h2>
        <p className="text-sm leading-relaxed">
          Labels are descriptive, not predictions. Rules applied in order: latest ≥ 98% of peak →
          at/near historical peak; 1-year change &lt; −0.5% → declining from peak; a trough after the
          peak plus recent gains → recovering after decline; 1-year change &gt; +0.5% → growing toward
          peak; otherwise stable below peak.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">COVID-era comparison</h2>
        <p className="text-sm leading-relaxed">
          “Enrollment change during the COVID-era period” is the observed difference between WS 2019/20
          and WS 2023/24. The dataset cannot establish causality.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Trend-based projections</h2>
        <p className="text-sm leading-relaxed">
          Optional university projections fit a linear trend on the last ten reported years and extend
          three winter semesters. The interval is ±1.96 residual standard deviations. They assume the
          recent linear path continues and do not model policy, demographics or the economy.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Institution identifiers</h2>
        <p className="text-sm leading-relaxed">
          Destatis institution codes are the primary identifier. Names can describe reorganizations
          (for example text such as “(ab 2017 …)”). Similarly named codes are not assumed to be the
          same continuous university. If a code disappears and another appears, histories are not
          merged unless an explicit mapping is added later. National totals therefore follow reported
          codes in each semester and may be affected by institutional restructuring.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Processing architecture</h2>
        <p className="text-sm leading-relaxed">
          The raw CSV is parsed once at build time (<code>scripts/process-data.ts</code>) with a
          streaming parser. The browser never sees the 58&nbsp;MB file. Optimized JSON is written to{" "}
          <code>public/data/</code> and deployed with the site. Replacing the CSV and redeploying
          regenerates all derived files. Users do not need to clear caches, upload files, or wait for
          client-side parsing.
        </p>
        <p className="text-sm">
          Validation in this build: male+female vs total mismatches ={" "}
          {data.validation.maleFemaleTotalMismatches.toLocaleString("en-US")}; German+foreign vs total
          mismatches = {data.validation.germanForeignTotalMismatches.toLocaleString("en-US")}.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-serif text-2xl">Dataset modules</h2>
        <p className="text-sm">
          Only modules with real data are shown in the interface. Future Destatis and university-specific
          tables can be added without changing the enrollment model.
        </p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {DATASET_MODULES.map((m) => (
            <li key={m.id}>
              {m.label}
              {m.available ? " — available" : " — future"} ({m.source})
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
