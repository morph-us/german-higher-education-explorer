import { INDEPENDENT_NOTE, SOURCE_LINE } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-line">
      <div className="mx-auto max-w-6xl px-4 py-8 text-sm text-muted">
        <p>{SOURCE_LINE}</p>
        <p className="mt-2">{INDEPENDENT_NOTE}</p>
      </div>
    </footer>
  );
}
