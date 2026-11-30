import { parseTextBlocks } from "@/lib/format";

/** Renders the original page copy (exported from the live site as #/## /- markup) with on-brand typography. */
export default function RichText({ text, skipH1 = true }: { text: string; skipH1?: boolean }) {
  const blocks = parseTextBlocks(text);
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = (k: number) => { if (list.length) { out.push(<ul key={`ul${k}`}>{list.map((li, i) => <li key={i}>{li}</li>)}</ul>); list = []; } };
  blocks.forEach((b, i) => {
    if (b.type !== "li") flush(i);
    if (b.type === "h1") { if (!skipH1) out.push(<h2 key={i}>{b.text}</h2>); return; }
    if (b.type === "h2") out.push(<h2 key={i}>{b.text}</h2>);
    else if (b.type === "h3" || b.type === "h4") out.push(<h3 key={i}>{b.text}</h3>);
    else if (b.type === "li") list.push(b.text);
    else if (b.text) out.push(<p key={i}>{b.text}</p>);
  });
  flush(blocks.length);
  return <div className="prose-cosmic">{out}</div>;
}
