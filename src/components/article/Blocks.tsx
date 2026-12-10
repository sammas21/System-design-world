import type { Block } from "@/content/types";
import { Rich } from "@/components/ui/primitives";

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => (
        <BlockView key={i} b={b} />
      ))}
    </>
  );
}

function BlockView({ b }: { b: Block }) {
  switch (b.type) {
    case "p":
      return <p><Rich text={b.text} /></p>;
    case "list": {
      const Tag = b.ordered ? "ol" : "ul";
      return (
        <Tag className={`my-3 space-y-2 pl-5 ${b.ordered ? "list-decimal" : "list-disc"} marker:text-primary`}>
          {b.items.map((it, i) => (
            <li key={i} className="leading-relaxed"><Rich text={it} /></li>
          ))}
        </Tag>
      );
    }
    case "code":
      return (
        <figure className="my-4">
          <pre className="overflow-x-auto rounded-2xl border border-line bg-surface-2 p-4 text-[13px] leading-relaxed"><code className="!bg-transparent !p-0">{b.code}</code></pre>
          {b.caption && <figcaption className="mt-1.5 text-xs text-faint">{b.caption}</figcaption>}
        </figure>
      );
    case "table":
      // Mobile-friendly: each row becomes a card on small screens, a table on wider ones.
      return (
        <figure className="my-4">
          {b.caption && <figcaption className="mb-2 text-xs font-bold uppercase tracking-wide text-faint">{b.caption}</figcaption>}
          <div className="space-y-2 sm:hidden">
            {b.rows.map((r, i) => (
              <div key={i} className="rounded-xl border border-line bg-surface-2 p-3 text-sm">
                <p className="font-bold">{r[0]}</p>
                {r.slice(1).map((c, j) => (
                  <p key={j} className="mt-1 text-muted"><span className="text-faint">{b.headers[j + 1]}: </span><Rich text={c} /></p>
                ))}
              </div>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-2xl border border-line sm:block">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-2">
                <tr>{b.headers.map((h) => <th key={h} className="px-3 py-2 font-bold">{h}</th>)}</tr>
              </thead>
              <tbody>
                {b.rows.map((r, i) => (
                  <tr key={i} className="border-t border-line">{r.map((c, j) => <td key={j} className="px-3 py-2 text-muted"><Rich text={c} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      );
    case "flow":
      return (
        <figure className="my-4 rounded-2xl border border-line bg-surface-2 p-4">
          {b.title && <figcaption className="mb-3 text-xs font-bold uppercase tracking-wide text-faint">{b.title}</figcaption>}
          <ol className="flex flex-col items-stretch gap-1.5">
            {b.steps.map((s, i) => (
              <li key={i} className="flex flex-col items-center">
                <span className="w-full rounded-xl border border-primary/30 bg-surface px-3 py-2 text-center text-sm font-semibold">{s}</span>
                {i < b.steps.length - 1 && <span className="text-primary" aria-hidden="true">↓</span>}
              </li>
            ))}
          </ol>
          {b.caption && <p className="mt-2 text-xs text-faint">{b.caption}</p>}
        </figure>
      );
    case "callout": {
      const tone = { info: "border-accent/40 bg-accent/10", tip: "border-success/40 bg-success-soft", warn: "border-warning/40 bg-warning/10" }[b.tone];
      const icon = { info: "💡", tip: "✅", warn: "⚠️" }[b.tone];
      return <div className={`my-4 flex gap-3 rounded-2xl border p-3.5 text-sm ${tone}`}><span>{icon}</span><p className="!m-0"><Rich text={b.text} /></p></div>;
    }
    case "qa":
      return (
        <details className="my-2 rounded-2xl border border-line bg-surface-2 p-3.5">
          <summary className="cursor-pointer list-none text-sm font-bold"><span className="text-primary">Q.</span> <Rich text={b.q} /></summary>
          <p className="!mb-0 text-sm text-muted"><span className="font-bold text-success">A.</span> <Rich text={b.a} /></p>
        </details>
      );
  }
}
