import { ServerOff } from "lucide-react";
import { formatClock } from "../lib/format";

export default function DisconnectedState({ apiUrl, lastSync, paused }) {
  return (
    <section className="flex min-h-[360px] flex-1 flex-col rounded-[2px] border border-line bg-panel">
      <header className="flex h-9 shrink-0 items-center gap-2 border-b border-line px-3">
        <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-zinc-300">
          Connection
        </span>
        <span className="ml-auto inline-flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-danger">
          <span
            className={`h-1.5 w-1.5 rounded-full bg-danger ${
              paused
                ? ""
                : "animate-[pulse-dot_1.8s_ease-in-out_infinite]"
            }`}
          />
          offline{paused ? " · paused" : ""}
        </span>
      </header>

      <div className="flex flex-1 flex-col items-center justify-center px-6 py-12 text-center">
        <div className="grid h-10 w-10 place-items-center rounded-[2px] border border-line bg-bg">
          <ServerOff size={17} className="text-danger" />
        </div>
        <h2 className="mt-4 text-[12px] font-semibold uppercase tracking-[0.16em] text-zinc-200">
          Telemetry stream disconnected
        </h2>
        <p className="mt-2 max-w-md text-[11px] leading-relaxed text-muted">
          {paused
            ? "The last poll could not reach the NIDS API and polling is paused. Resume polling to retry — start the FastAPI backend and capture engine to restore the stream."
            : "The console cannot reach the NIDS API. Polling will resume automatically — start the FastAPI backend and capture engine to restore the stream."}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <span className="rounded-[2px] border border-line bg-bg px-2 py-1 font-mono text-[9px] text-zinc-400">
            {apiUrl}
          </span>
          <span className="rounded-[2px] border border-line bg-bg px-2 py-1 font-mono text-[9px] text-faint">
            {paused ? "polling paused" : "retry · 2s"}
          </span>
        </div>

        <div className="mt-4 font-mono text-[9px] text-faint">
          {lastSync
            ? `last successful poll ${formatClock(lastSync)}`
            : "awaiting first successful poll"}
        </div>
      </div>
    </section>
  );
}
