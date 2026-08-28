import { SOURCE_LINE } from "@/lib/constants";
import { cn } from "@/lib/cn";

export function SourceNote({ compact = false }: { compact?: boolean }) {
  return (
    <p className={cn("text-muted", compact ? "mt-3 text-xs" : "mt-4 text-sm")}>
      {SOURCE_LINE} {compact ? "" : "Independent visualization based on publicly available Destatis data."}
    </p>
  );
}

export function Section({
  id,
  question,
  title,
  children,
}: {
  id?: string;
  question?: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-24">
      {question ? (
        <p className="text-xs uppercase tracking-[0.16em] text-muted">{question}</p>
      ) : null}
      <h2 className="mt-1 font-serif text-2xl tracking-tight">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function KpiCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <article className="rounded-2xl border border-line bg-card p-4">
      <p className="text-xs uppercase tracking-[0.14em] text-muted">{label}</p>
      <p className="mt-2 font-serif text-3xl leading-none tracking-tight">{value}</p>
      {hint ? <p className="mt-2 text-sm text-muted">{hint}</p> : null}
    </article>
  );
}

export function Delta({
  value,
  asPoints = false,
}: {
  value: number | null | undefined;
  asPoints?: boolean;
}) {
  if (value == null) return <span className="text-muted">No data</span>;
  const formatted = asPoints
    ? `${value > 0 ? "+" : ""}${value.toFixed(1)} pp`
    : `${value > 0 ? "+" : ""}${value.toFixed(1)}%`;
  const cls = value > 0.05 ? "text-up" : value < -0.05 ? "text-down" : "text-muted";
  return <span className={cls}>{formatted}</span>;
}

export function InsightList({ items }: { items: string[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="space-y-3">
      {items.map((item) => (
        <li
          key={item}
          className="rounded-2xl border border-line bg-card px-4 py-3 text-sm leading-relaxed"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

export function ChartFrame({
  title,
  description,
  children,
  heightClass = "h-80",
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
  heightClass?: string;
}) {
  return (
    <figure className="rounded-2xl border border-line bg-card p-4 sm:p-5">
      <figcaption>
        <h3 className="font-serif text-lg">{title}</h3>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </figcaption>
      <div className={`mt-4 w-full ${heightClass}`} aria-label={title}>
        {children}
      </div>
      <SourceNote compact />
    </figure>
  );
}

export function OverlayToggles({
  value,
  onChange,
}: {
  value: Record<"female" | "male" | "german" | "foreign", boolean>;
  onChange: (next: Record<"female" | "male" | "german" | "foreign", boolean>) => void;
}) {
  const items = [
    { key: "female" as const, label: "Female", className: "accent-female" },
    { key: "male" as const, label: "Male", className: "accent-male" },
    { key: "german" as const, label: "German nationality", className: "accent-german" },
    { key: "foreign" as const, label: "Foreign nationality", className: "accent-foreign" },
  ];
  return (
    <fieldset className="flex flex-wrap gap-3 text-sm">
      <legend className="sr-only">Optional comparison lines</legend>
      {items.map((item) => (
        <label key={item.key} className="inline-flex items-center gap-2">
          <input
            type="checkbox"
            checked={value[item.key]}
            onChange={(e) => onChange({ ...value, [item.key]: e.target.checked })}
          />
          {item.label}
        </label>
      ))}
    </fieldset>
  );
}

export function selectClassName() {
  return "rounded-full border border-line bg-card px-3 py-2 text-sm";
}
