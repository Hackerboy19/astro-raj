"use client";
import { useState } from "react";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";

export function Quiz({ quiz, best }: { quiz: { id: number; title: string; passPercent: number; questions: { q: string; options: string[] }[] }; best: { score: number; passed: boolean } | null }) {
  const [ans, setAns] = useState<number[]>(quiz.questions.map(() => -1));
  const [res, setRes] = useState<{ score: number; passed: boolean; correct: boolean[] } | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form className="space-y-4" onSubmit={async (e) => {
      e.preventDefault(); setErr("");
      if (ans.some((a) => a < 0)) { setErr("Please answer every question."); return; }
      setBusy(true);
      const r = await fetch("/api/account/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ quizId: quiz.id, answers: ans }) });
      const d = await r.json().catch(() => ({})); setBusy(false);
      if (r.ok) setRes(d); else setErr(d.error ?? "Could not submit");
    }}>
      <p className="text-xs text-lavender">Pass mark {quiz.passPercent}%{best ? ` · your best: ${best.score}%${best.passed ? " (passed)" : ""}` : ""}</p>
      {quiz.questions.map((q, i) => (
        <fieldset key={i} className="rounded-xl border border-line p-4">
          <legend className="px-1 text-sm font-semibold">{i + 1}. {q.q}</legend>
          <div className="mt-2 space-y-1.5">{q.options.map((o, j) => (
            <label key={j} className="flex items-center gap-2.5 text-sm">
              <input type="radio" name={`q${quiz.id}-${i}`} checked={ans[i] === j} onChange={() => { const n = [...ans]; n[i] = j; setAns(n); setRes(null); }} className="accent-[#a95732]" />{o}
              {res && ans[i] === j && (res.correct[i] ? <CheckCircle2 className="h-4 w-4 text-success" /> : <XCircle className="h-4 w-4 text-danger" />)}
            </label>
          ))}</div>
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        <button disabled={busy} className="btn-gold px-5 py-2 text-sm">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Submit answers</button>
        {res && <span role="status" className={`text-sm ${res.passed ? "text-success" : "text-danger"}`}>{res.score}% — {res.passed ? "passed" : "not yet passed, review the lesson and try again"}</span>}
        {err && <span role="alert" className="text-sm text-danger">{err}</span>}
      </div>
    </form>
  );
}

export function Assignment({ a, last }: { a: { id: number; title: string; brief: string }; last: { status: string; feedback: string | null } | null }) {
  const [f, setF] = useState({ body: "", link: "" });
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div>
      <p className="whitespace-pre-line text-sm text-lavender">{a.brief}</p>
      {last && <p className="mt-2 text-xs">Last submission: <strong>{last.status.replace("_", " ")}</strong>{last.feedback ? ` — “${last.feedback}”` : ""}</p>}
      {last?.status !== "approved" && (
        <form className="mt-3 space-y-2" onSubmit={async (e) => {
          e.preventDefault(); setBusy(true); setMsg(null);
          const r = await fetch("/api/account/assignment", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ assignmentId: a.id, ...f }) });
          const d = await r.json().catch(() => ({})); setBusy(false);
          if (r.ok) { setMsg({ ok: true, t: "Submitted — the Academy team will review it." }); setF({ body: "", link: "" }); } else setMsg({ ok: false, t: d.error ?? "Could not submit" });
        }}>
          <textarea required minLength={20} rows={4} className="input" placeholder="Your answer" value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} />
          <input type="url" className="input" placeholder="Link to a file (optional, e.g. Google Drive)" value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
          <div className="flex items-center gap-3"><button disabled={busy} className="btn-gold px-5 py-2 text-sm">Submit</button>{msg && <span role="status" className={`text-xs ${msg.ok ? "text-success" : "text-danger"}`}>{msg.t}</span>}</div>
        </form>
      )}
    </div>
  );
}
