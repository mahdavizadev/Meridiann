import { PlannerCard } from "./planner-card";
import { useEffect, useState } from "react";
import { Bell, BellOff, Star } from "lucide-react";
import { daysUntil } from "@/lib/meridian/dates";
import { CATEGORY_LABEL, PHASE_META, effectivePhase, examLabel } from "@/lib/meridian/engine";
import { useMeridian } from "@/lib/meridian/store";
import { Button, cn } from "./ui";
import { Study } from "./study";

function useNow() {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 20000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function Today() {
  const now = useNow();
  const notify = useMeridian((s) => s.dashboardNotificationEnabled !== false);
  const patch = useMeridian((s) => s.patch);
  const exam = useMeridian((s) => s.exam);
  const examCustom = useMeridian((s) => s.examCustom);
  const examDate = useMeridian((s) => s.examDate);
  const examWeek = useMeridian((s) => s.examWeek);
  const active = useMeridian((s) => s.active);
  const favorites = useMeridian((s) => s.favorites);
  const toggleFavorite = useMeridian((s) => s.toggleFavorite);
  const showOne = useMeridian((s) => s.showOne);
  const followUp = useMeridian((s) => s.followUp);
  const dismissFollowUp = useMeridian((s) => s.dismissFollowUp);
  const shrinkTask = useMeridian((s) => s.shrinkTask);
  const block25 = useMeridian((s) => s.block25);
  const pauseToday = useMeridian((s) => s.pauseToday);
  const pausedUntil = useMeridian((s) => s.pausedUntil);
  const snoozeUntil = useMeridian((s) => s.snoozeUntil);
  const resume = useMeridian((s) => s.resume);
  const days = now ? daysUntil(examDate, now) : null;
  const phase = days == null ? null : effectivePhase(days, examWeek);
  const name = examLabel(exam, examCustom);
  const paused = Boolean((pausedUntil && now && Date.parse(pausedUntil) > now.getTime()) || (snoozeUntil && now && Date.parse(snoozeUntil) > now.getTime()));


  return (
    <div className="flex flex-col gap-3 py-1">
      <PlannerCard />
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium tracking-wide">{name}</p>
          <p className="mt-0.5 text-xs text-muted">{phase ? PHASE_META[phase].label : "Your preparation"}</p>
        </div>
        <button type="button" aria-pressed={notify} onClick={() => patch({ dashboardNotificationEnabled: !notify })} className="ml-auto flex h-10 shrink-0 items-center gap-1.5 rounded-full border border-line px-3 text-xs text-muted">
          {notify ? <Bell className="size-4 text-accent" /> : <BellOff className="size-4" />}{notify ? "Notif on" : "Notif off"}
        </button>
        <div className="shrink-0 text-right">
          <p className="font-serif text-2xl leading-none tabular-nums">{days == null ? "—" : days > 0 ? days : days === 0 ? "0" : "—"}</p>
          <p className="mt-1 text-[11px] text-muted">{days === 0 ? "exam day" : days != null && days > 0 ? "days remaining" : "exam date passed"}</p>
        </div>
      </header>
      <section className="shrink-0">
        <div className="rise rounded-card bg-elev px-5 py-4 shadow-lg">
          <div className="mb-2 flex items-center justify-between gap-3">
            <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted">{active ? CATEGORY_LABEL[active.category] : "A note for today"}</p>
            {active ? <button type="button" aria-label={favorites.includes(active.messageId) ? "Unsave line" : "Save line"} onClick={() => toggleFavorite(active.messageId)} className="press grid size-10 shrink-0 place-items-center"><Star className={cn("size-5", favorites.includes(active.messageId) ? "fill-accent text-accent" : "text-muted")} strokeWidth={1.5} /></button> : null}
          </div>
          <p className="font-serif text-xl leading-snug tracking-tight">{active?.text ?? "Your next message will appear here. Take the next step."}</p>
          {paused ? <Button className="mt-6 w-full" variant="outline" onClick={resume}>Resume</Button> : !active ? <Button className="mt-6 w-full" variant="outline" onClick={showOne}>Show a line now</Button> : null}
          {followUp ? <div className="mt-5 border-t border-line pt-4"><p className="text-sm leading-relaxed text-muted">{followUp.text}</p><div className="mt-3 grid grid-cols-3 gap-2"><Button variant="outline" onClick={shrinkTask}>Make smaller</Button><Button variant="outline" onClick={block25}>25-min block</Button><Button variant="ghost" onClick={dismissFollowUp}>Dismiss</Button></div><Button className="mt-2 w-full" variant="ghost" onClick={pauseToday}>Stop for tonight</Button></div> : null}
        </div>
      </section>
      <Study />
    </div>
  );
}
