import { useGoalPacing } from "./tasks";
import { usePlanner } from "./planner-store";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import { BarChart3, Home, SlidersHorizontal } from "lucide-react";
import { useMeridian } from "@/lib/meridian/store";
import { syncMcqPool } from "@/lib/meridian/native-mcq";
import { syncMeridianWidget } from "@/lib/meridian/native-widget";
import { syncMeridianDashboardNotification } from "@/lib/meridian/native-dashboard-notification";
import { Lines } from "./lines";
import { Plan } from "./plan";
import { Today } from "./today";
import { Diagrams } from "./diagrams";
import { Progress } from "./progress";
import { cn } from "./ui";

type View = "today" | "progress" | "diagrams" | "lines" | "plan";

const NAV: { id: View; label: string; icon: typeof Home }[] = [
  { id: "today", label: "Today", icon: Home },
  { id: "progress", label: "Progress", icon: BarChart3 },
  { id: "plan", label: "Settings", icon: SlidersHorizontal },
];

function useBoot() {
  useGoalPacing();
  useEffect(() => {
    let timer = 0;
    let started = false;

    const applyTheme = () => {
      const theme = useMeridian.getState().theme;
      document.documentElement.dataset.theme = theme;
      try {
        localStorage.setItem("meridian-theme", theme);
      } catch {
        /* storage may be blocked */
      }
    };

    const boot = () => {
      if (started) return;
      started = true;
      applyTheme();
      void syncMcqPool();
      void syncMeridianWidget();
      void syncMeridianDashboardNotification();
      void import("@/lib/meridian/native-notifications").then((mod) => {
        mod.startNativeNotifications();
        useMeridian.getState().sync(new Date());
      });
      timer = window.setInterval(() => {
        useMeridian.getState().sync(new Date());
        void syncMeridianWidget();
      }, 20000);
    };

    const unsubWidget = useMeridian.subscribe((state) => { void syncMeridianWidget(state); });
    const unsubDashboard = useMeridian.subscribe((state) => { void syncMeridianDashboardNotification(state); });
    // Rest and mock days live in the planner and change today's tasks.
    const unsubPlanner = usePlanner.subscribe(() => { void syncMcqPool(); void syncMeridianWidget(); void syncMeridianDashboardNotification(); });
    const unsubStore = useMeridian.subscribe((state, previous) => {
      if (state.theme !== previous.theme) applyTheme();
      const active = state.active;
      if (!active || active.manual || active.key === previous.active?.key) return;
      if (Date.now() - Date.parse(active.at) > 20000) return;
      void import("@capacitor/core")
        .then(({ Capacitor }) => {
          if (Capacitor.isNativePlatform()) return;
          if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
          try {
            new Notification("Meridian", { body: active.text, tag: active.key });
          } catch {
            /* the card on screen is the fallback */
          }
        })
        .catch(() => undefined);
    });

    const unsubHydrate = useMeridian.persist.onFinishHydration(boot);
    if (useMeridian.persist.hasHydrated()) boot();
    void useMeridian.persist.rehydrate();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        useMeridian.getState().sync(new Date());
        void syncMcqPool();
        void syncMeridianWidget();
        void syncMeridianDashboardNotification();
      }
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      unsubHydrate();
      unsubStore();
      unsubWidget();
      unsubDashboard();
      unsubPlanner();
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
}

export function MeridianApp() {
  const [view, setView] = useState<View>("today");
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  useBoot();

  function onTouchStart(event: TouchEvent<HTMLElement>) {
    const target = event.target as HTMLElement;
    if (target.closest("input, textarea, select, button, [role=slider]")) { touchStart.current = null; return; }
    const touch = event.touches[0];
    touchStart.current = { x: touch.clientX, y: touch.clientY };
  }

  function onTouchEnd(event: TouchEvent<HTMLElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 70 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
    setView((current) => {
      const index = NAV.findIndex((item) => item.id === current);
      if (index < 0) return dx > 0 ? "progress" : current;
      const next = index + (dx < 0 ? 1 : -1);
      return NAV[Math.max(0, Math.min(NAV.length - 1, next))]?.id ?? current;
    });
  }

  useEffect(() => {
    let remove = () => {};
    void import("@capacitor/core").then(async ({ Capacitor }) => {
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");
      const handle = await App.addListener("backButton", () => {
        setView((current) => {
          if (current !== "today") return "today";
          void App.exitApp();
          return current;
        });
      });
      remove = () => {
        void handle.remove();
      };
    });
    return () => remove();
  }, []);

  // Widget and notification taps open straight at today's tasks.
  useEffect(() => {
    let remove = () => {};
    void import("@capacitor/core").then(async ({ Capacitor }) => {
      if (!Capacitor.isNativePlatform()) return;
      const { App } = await import("@capacitor/app");
      const open = (url?: string) => {
        if (!url?.startsWith("meridian://log")) return;
        setView("today");
        window.setTimeout(() => document.getElementById("tasks")?.scrollIntoView({ behavior: "smooth" }), 350);
      };
      const handle = await App.addListener("appUrlOpen", (event) => open(event.url));
      remove = () => { void handle.remove(); };
      open((await App.getLaunchUrl())?.url);
    });
    return () => remove();
  }, []);

  return (
    <div className="safe-top mx-auto flex h-dvh w-full max-w-lg flex-col overflow-hidden px-5">
      <header className="mb-3 shrink-0">
        <p className="flex items-center gap-2 text-lg font-semibold tracking-tight"><span aria-hidden="true" className="size-2.5 rounded-full bg-accent shadow-[0_0_12px_var(--accent)]" />Meridian</p>
      </header>
      <main onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} className={view === "today" ? "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-24" : "min-h-0 flex-1 overflow-y-auto overscroll-contain pb-32"}>
        {view === "today" ? <Today /> : null}
        {view === "progress" ? <Progress open={setView} /> : null}
        {view === "diagrams" ? <Diagrams /> : null}
        {view === "lines" ? <Lines /> : null}
        {view === "plan" ? <Plan /> : null}
      </main>
      <nav className="nav-safe fixed inset-x-0 bottom-0 bg-linear-to-t from-bg from-60% to-transparent px-4 pt-3" aria-label="Primary">
        <div className="mx-auto mb-3 grid max-w-md grid-cols-3 gap-1 rounded-full border border-line bg-elev/90 p-1.5 shadow-2xl backdrop-blur-xl">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = view === item.id || (item.id === "progress" && (view === "diagrams" || view === "lines"));
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => setView(item.id)}
                className={cn(
                  "press flex min-h-14 flex-col items-center justify-center gap-1 rounded-full text-xs font-medium",
                  active ? "bg-accent/15 text-accent-ink" : "text-muted",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={active ? 2.25 : 1.75} />
                {item.label}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
