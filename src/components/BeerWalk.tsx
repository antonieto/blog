import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import barsData from "../data/beerwalk-bars.json";

// [name, lat, lng, inManhattan]
type Bar = [string, number, number, number];
const BARS = barsData as unknown as Bar[];
const MANHATTAN_BARS = BARS.filter((b) => b[3] === 1);

const BOUNDS = { minLat: 40.68, maxLat: 40.88, minLng: -74.03, maxLng: -73.9 };
const COS_LAT = Math.cos((40.78 * Math.PI) / 180);
const M_PER_DEG_LAT = 111_320;
const M_PER_DEG_LNG = 111_320 * COS_LAT;

const DEFAULT_START: [number, number] = [40.705, -74.012];
const DEFAULT_END: [number, number] = [40.78, -73.96];
const DEFAULT_DENSITY = 650;
const ANIM_MS = 6500;

type LatLng = [number, number];

interface Stop {
  name: string;
  lat: number;
  lng: number;
}

function distMeters(a: LatLng, b: LatLng): number {
  const dy = (a[0] - b[0]) * M_PER_DEG_LAT;
  const dx = (a[1] - b[1]) * M_PER_DEG_LNG;
  return Math.hypot(dx, dy);
}

/** EuclideanOptimizer.solve(): interpolate waypoints along start->end,
 *  snap each to the nearest licensed bar in Manhattan, dedupe. */
function solve(start: LatLng, end: LatLng, density: number) {
  const total = distMeters(start, end);
  const segments = Math.max(2, Math.round(total / density));
  const waypoints: LatLng[] = [];
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    waypoints.push([
      start[0] + (end[0] - start[0]) * t,
      start[1] + (end[1] - start[1]) * t,
    ]);
  }
  const stops: Stop[] = [];
  for (const wp of waypoints) {
    let best: Bar | null = null;
    let bestD = Infinity;
    for (const bar of MANHATTAN_BARS) {
      const dy = (bar[1] - wp[0]) * M_PER_DEG_LAT;
      const dx = (bar[2] - wp[1]) * M_PER_DEG_LNG;
      const d = dx * dx + dy * dy;
      if (d < bestD) {
        bestD = d;
        best = bar;
      }
    }
    if (!best) continue;
    const stop: Stop = { name: best[0], lat: best[1], lng: best[2] };
    const prev = stops[stops.length - 1];
    if (!prev || prev.name !== stop.name || prev.lat !== stop.lat || prev.lng !== stop.lng) {
      stops.push(stop);
    }
  }
  return { waypoints, stops };
}

const THEMES = {
  light: {
    bg: "#E8EEF3",
    panel: "#F7F8F7",
    text: "#1A2A33",
    muted: "#5C6B73",
    border: "#D8DEDD",
    dot: "rgba(201,138,18,0.55)",
    amber: "#C98A12",
    amberBright: "#D99A16",
    teal: "#0F7D8C",
    green: "#1E9E5A",
    red: "#D64541",
    pinLabelBg: "#FFFFFF",
    tooltipBg: "#1A2A33",
    tooltipText: "#F7F8F7",
    badgeBg: "#E4E9E8",
  },
  dark: {
    bg: "#070D14",
    panel: "#0D1620",
    text: "#E8EEF3",
    muted: "#8A99A5",
    border: "#1E2C38",
    dot: "rgba(217,154,22,0.75)",
    amber: "#D99A16",
    amberBright: "#F0B429",
    teal: "#2BB3C6",
    green: "#2ECC71",
    red: "#FF6B61",
    pinLabelBg: "#13202C",
    tooltipBg: "#E8EEF3",
    tooltipText: "#1A2A33",
    badgeBg: "#16242F",
  },
} as const;
type ThemeName = keyof typeof THEMES;

const MONO = "'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";
const SANS = "'Segoe UI', system-ui, -apple-system, 'Helvetica Neue', Arial, sans-serif";

export default function BeerWalk() {
  const [theme, setTheme] = useState<ThemeName>("light");
  const [start, setStart] = useState<LatLng>(DEFAULT_START);
  const [end, setEnd] = useState<LatLng>(DEFAULT_END);
  const [density, setDensity] = useState(DEFAULT_DENSITY);
  const [showIdeal, setShowIdeal] = useState(true);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [hover, setHover] = useState<{ bar: Bar; x: number; y: number } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<"start" | "end" | null>(null);
  const rafRef = useRef<number>(0);
  const lastTsRef = useRef<number>(0);

  const T = THEMES[theme];
  const { waypoints, stops } = useMemo(() => solve(start, end, density), [start, end, density]);

  const stage = progress < 0.22 ? 1 : progress < 0.45 ? 2 : progress < 0.72 ? 3 : 4;

  // --- animation clock ---
  useEffect(() => {
    if (!playing) return;
    lastTsRef.current = performance.now();
    const tick = (ts: number) => {
      const dt = ts - lastTsRef.current;
      lastTsRef.current = ts;
      setProgress((p) => {
        const next = p + dt / ANIM_MS;
        if (next >= 1) {
          setPlaying(false);
          return 1;
        }
        return next;
      });
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [playing]);

  const replay = useCallback(() => {
    setProgress(0);
    setPlaying(true);
  }, []);

  // --- projection ---
  const project = useCallback((lat: number, lng: number, w: number, h: number) => {
    const xRange = (BOUNDS.maxLng - BOUNDS.minLng) * COS_LAT;
    const yRange = BOUNDS.maxLat - BOUNDS.minLat;
    const scale = Math.min(w / xRange, h / yRange) * 0.98;
    const ox = (w - xRange * scale) / 2;
    const oy = (h - yRange * scale) / 2;
    return {
      x: ox + (lng - BOUNDS.minLng) * COS_LAT * scale,
      y: oy + (BOUNDS.maxLat - lat) * scale,
    };
  }, []);

  const unproject = useCallback((x: number, y: number, w: number, h: number): LatLng => {
    const xRange = (BOUNDS.maxLng - BOUNDS.minLng) * COS_LAT;
    const yRange = BOUNDS.maxLat - BOUNDS.minLat;
    const scale = Math.min(w / xRange, h / yRange) * 0.98;
    const ox = (w - xRange * scale) / 2;
    const oy = (h - yRange * scale) / 2;
    return [
      BOUNDS.maxLat - (y - oy) / scale,
      BOUNDS.minLng + (x - ox) / (COS_LAT * scale),
    ];
  }, []);

  // --- canvas render ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;

    const draw = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      const dpr = window.devicePixelRatio || 1;
      if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
        canvas.width = w * dpr;
        canvas.height = h * dpr;
        canvas.style.width = `${w}px`;
        canvas.style.height = `${h}px`;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = T.bg;
      ctx.fillRect(0, 0, w, h);

      const fadeIn = Math.min(1, progress / 0.22);

      // bar dots
      ctx.globalAlpha = fadeIn;
      ctx.fillStyle = T.dot;
      if (theme === "dark") {
        ctx.shadowColor = "rgba(217,154,22,0.8)";
        ctx.shadowBlur = 3;
      }
      ctx.beginPath();
      for (const bar of BARS) {
        const p = project(bar[1], bar[2], w, h);
        ctx.moveTo(p.x + 1.4, p.y);
        ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.globalAlpha = 1;

      const s = project(start[0], start[1], w, h);
      const e = project(end[0], end[1], w, h);

      // ideal line
      if (showIdeal && progress > 0.1) {
        ctx.strokeStyle = T.teal;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([6, 5]);
        ctx.beginPath();
        ctx.moveTo(s.x, s.y);
        ctx.lineTo(e.x, e.y);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // waypoints (stages 2-3)
      if (progress >= 0.22 && progress < 0.78) {
        const wpFade =
          progress < 0.45
            ? (progress - 0.22) / 0.23
            : 1 - Math.max(0, (progress - 0.62) / 0.16);
        ctx.globalAlpha = Math.max(0, Math.min(1, wpFade));
        ctx.fillStyle = T.teal;
        for (const wp of waypoints) {
          const p = project(wp[0], wp[1], w, h);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // route line (stage 4, draws progressively)
      if (progress >= 0.72 && stops.length > 1) {
        const frac = Math.min(1, (progress - 0.72) / 0.28);
        const pts = stops.map((st) => project(st.lat, st.lng, w, h));
        let totalLen = 0;
        const segLens: number[] = [];
        for (let i = 1; i < pts.length; i++) {
          const l = Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          segLens.push(l);
          totalLen += l;
        }
        let remaining = totalLen * frac;
        ctx.strokeStyle = T.amberBright;
        ctx.lineWidth = 2.6;
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length && remaining > 0; i++) {
          const l = segLens[i - 1];
          if (remaining >= l) {
            ctx.lineTo(pts[i].x, pts[i].y);
            remaining -= l;
          } else {
            const t = l === 0 ? 0 : remaining / l;
            ctx.lineTo(
              pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t,
              pts[i - 1].y + (pts[i].y - pts[i - 1].y) * t,
            );
            remaining = 0;
          }
        }
        ctx.stroke();
      }

      // numbered stop pins (stage 3+, pop sequentially)
      if (progress >= 0.45) {
        const pinFrac = Math.min(1, (progress - 0.45) / 0.27);
        const visible = Math.floor(pinFrac * stops.length + 0.0001);
        stops.forEach((st, i) => {
          if (i >= visible && progress < 0.72) return;
          const p = project(st.lat, st.lng, w, h);
          ctx.fillStyle = T.amberBright;
          ctx.strokeStyle = theme === "dark" ? "#070D14" : "#FFFFFF";
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#FFFFFF";
          ctx.font = `bold 10px ${MONO}`;
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(String(i + 1), p.x, p.y + 0.5);
        });
      }

      // start / end pins + labels
      const drawEndpoint = (p: { x: number; y: number }, color: string, label: string) => {
        ctx.globalAlpha = fadeIn;
        ctx.fillStyle = color;
        ctx.strokeStyle = theme === "dark" ? "#070D14" : "#FFFFFF";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.font = `bold 10px ${MONO}`;
        const tw = ctx.measureText(label).width + 14;
        const lx = p.x + 12;
        const ly = p.y - 10;
        ctx.fillStyle = T.pinLabelBg;
        ctx.beginPath();
        ctx.roundRect(lx, ly, tw, 20, 10);
        ctx.fill();
        ctx.fillStyle = T.text;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, lx + tw / 2, ly + 10.5);
        ctx.globalAlpha = 1;
      };
      drawEndpoint(s, T.green, "START");
      drawEndpoint(e, T.red, "END");
    };

    draw();
    const ro = new ResizeObserver(draw);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [T, theme, progress, start, end, stops, waypoints, showIdeal, project]);

  // --- pointer interaction ---
  const pointerPos = (ev: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top, w: rect.width, h: rect.height };
  };

  const onPointerDown = (ev: React.PointerEvent) => {
    const { x, y, w, h } = pointerPos(ev);
    const s = project(start[0], start[1], w, h);
    const e = project(end[0], end[1], w, h);
    if (Math.hypot(x - s.x, y - s.y) < 18) dragRef.current = "start";
    else if (Math.hypot(x - e.x, y - e.y) < 18) dragRef.current = "end";
    if (dragRef.current) {
      (ev.target as HTMLElement).setPointerCapture(ev.pointerId);
      setPlaying(false);
      setProgress(1);
      setHover(null);
    }
  };

  const onPointerMove = (ev: React.PointerEvent) => {
    const { x, y, w, h } = pointerPos(ev);
    if (dragRef.current) {
      const [lat, lng] = unproject(x, y, w, h);
      const clamped: LatLng = [
        Math.min(BOUNDS.maxLat, Math.max(BOUNDS.minLat, lat)),
        Math.min(BOUNDS.maxLng, Math.max(BOUNDS.minLng, lng)),
      ];
      if (dragRef.current === "start") setStart(clamped);
      else setEnd(clamped);
      return;
    }
    // hover: nearest bar dot within 7px
    let best: Bar | null = null;
    let bestD = 49;
    for (const bar of BARS) {
      const p = project(bar[1], bar[2], w, h);
      const d = (p.x - x) ** 2 + (p.y - y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = bar;
      }
    }
    setHover(best ? { bar: best, x, y } : null);
  };

  const onPointerUp = () => {
    dragRef.current = null;
  };

  const steps = [
    { n: 1, title: "Anchor", body: "Place the start and end of your walk." },
    { n: 2, title: "Interpolate", body: `Drop waypoints every ${density} m along the ideal line.` },
    { n: 3, title: "Snap", body: "Move each waypoint to the nearest licensed bar." },
    { n: 4, title: "Walk", body: "Connect the bars into your crawl." },
  ];

  const legend: Array<[string, React.ReactNode]> = [
    ["bars", <span key="b" style={{ background: T.amberBright }} className="inline-block h-2 w-2 rounded-full" />],
    ["start", <span key="s" style={{ background: T.green }} className="inline-block h-2.5 w-2.5 rounded-full" />],
    ["your crawl", <span key="c" style={{ background: T.amberBright }} className="inline-block h-[3px] w-5 rounded" />],
    ["ideal line", <span key="i" style={{ borderTop: `2px dashed ${T.teal}` }} className="inline-block w-5" />],
    ["end", <span key="e" style={{ background: T.red }} className="inline-block h-2.5 w-2.5 rounded-full" />],
    ["waypoint", <span key="w" style={{ background: T.teal }} className="inline-block h-2 w-2 rounded-full" />],
  ];

  const pillStyle = (active: boolean): React.CSSProperties => ({
    fontFamily: MONO,
    fontSize: 12,
    padding: "5px 12px",
    borderRadius: 999,
    border: `1px solid ${active ? T.teal : T.border}`,
    color: active ? T.teal : T.muted,
    background: active ? (theme === "dark" ? "rgba(43,179,198,0.12)" : "rgba(15,125,140,0.08)") : "transparent",
    cursor: "pointer",
  });

  return (
    <div
      ref={wrapRef}
      className="relative h-[100dvh] w-full overflow-hidden"
      style={{ background: T.bg, color: T.text, fontFamily: SANS }}
    >
      <canvas
        ref={canvasRef}
        className="absolute inset-0 touch-none"
        style={{ cursor: hover ? "pointer" : "default" }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => setHover(null)}
      />

      {/* hover tooltip */}
      {hover && (
        <div
          className="pointer-events-none absolute z-20 rounded-md px-2.5 py-1.5 shadow-lg"
          style={{
            left: hover.x + 14,
            top: hover.y + 14,
            background: T.tooltipBg,
            color: T.tooltipText,
            maxWidth: 260,
          }}
        >
          <div className="text-[13px] font-semibold leading-tight">{hover.bar[0]}</div>
          <div style={{ fontFamily: MONO }} className="text-[11px] opacity-75">
            {hover.bar[1].toFixed(5)}, {hover.bar[2].toFixed(5)}
          </div>
        </div>
      )}

      {/* top-right: hint + theme toggle */}
      <div className="absolute right-4 top-4 z-20 flex items-center gap-2">
        <span
          className="hidden rounded-full px-3 py-1.5 text-[12px] shadow sm:inline-block"
          style={{ background: T.panel, color: T.muted, fontFamily: MONO }}
        >
          drag <span style={{ color: T.green }}>●</span> start ·{" "}
          <span style={{ color: T.red }}>●</span> end
        </span>
        <button
          aria-label="Toggle theme"
          onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          className="flex h-9 w-9 items-center justify-center rounded-full shadow"
          style={{ background: T.panel, color: T.amber, fontSize: 17 }}
        >
          {theme === "light" ? "☀" : "☾"}
        </button>
      </div>

      {/* control panel */}
      <aside
        className="absolute z-10 overflow-y-auto shadow-xl max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[52dvh] max-md:rounded-t-2xl md:left-5 md:top-5 md:max-h-[calc(100dvh-40px)] md:w-[340px] md:rounded-2xl"
        style={{ background: T.panel }}
      >
        <div className="p-5">
          <p
            className="text-[11px] font-bold uppercase"
            style={{ fontFamily: MONO, letterSpacing: "0.14em", color: T.muted }}
          >
            NYSLAD dataset ·{" "}
            <span style={{ color: T.amber }}>{BARS.length.toLocaleString("en-US")}</span>{" "}
            licensed bars
          </p>
          <h1 className="mt-1 text-4xl font-bold" style={{ fontFamily: MONO }}>
            Beer Walk
          </h1>
          <p className="mt-2 text-[14px] leading-relaxed" style={{ color: T.muted }}>
            A straight line across Manhattan seldom passes a bar. This planner spaces
            waypoints evenly along the ideal line, then snaps each one to the nearest
            licensed bar — turning geometry into a crawl.
          </p>

          {/* steps */}
          <ol className="mt-4 space-y-2">
            {steps.map((st) => {
              const active = stage === st.n && progress < 1;
              return (
                <li key={st.n} className="flex items-start gap-2.5">
                  <span
                    className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                    style={{
                      fontFamily: MONO,
                      background: active ? T.teal : T.badgeBg,
                      color: active ? "#FFFFFF" : T.muted,
                    }}
                  >
                    {st.n}
                  </span>
                  <p className="text-[13px] leading-snug">
                    <strong style={{ fontFamily: MONO, color: active ? T.teal : T.text }}>
                      {st.title}
                    </strong>{" "}
                    <span style={{ color: T.muted }}>{st.body}</span>
                  </p>
                </li>
              );
            })}
          </ol>

          {/* density */}
          <div className="mt-5">
            <div className="flex items-baseline justify-between">
              <label
                htmlFor="density"
                className="text-[11px] font-bold uppercase"
                style={{ fontFamily: MONO, letterSpacing: "0.12em", color: T.muted }}
              >
                Density — beers per… distance
              </label>
              <span className="text-[14px] font-bold" style={{ fontFamily: MONO, color: T.amber }}>
                {density} m
              </span>
            </div>
            <input
              id="density"
              type="range"
              min={250}
              max={2000}
              step={50}
              value={density}
              onChange={(ev) => {
                setDensity(Number(ev.target.value));
                setProgress(0);
                setPlaying(true);
              }}
              className="w-full"
              style={{ accentColor: T.amberBright }}
            />
          </div>

          {/* transport */}
          <div className="mt-2 flex items-center gap-3">
            <button
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => {
                if (!playing && progress >= 1) setProgress(0);
                setPlaying(!playing);
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow"
              style={{ background: T.amberBright, fontSize: 14 }}
            >
              {playing ? "❚❚" : "▶"}
            </button>
            <input
              aria-label="Timeline"
              type="range"
              min={0}
              max={1000}
              value={Math.round(progress * 1000)}
              onChange={(ev) => {
                setPlaying(false);
                setProgress(Number(ev.target.value) / 1000);
              }}
              className="w-full"
              style={{ accentColor: T.teal }}
            />
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button style={pillStyle(showIdeal)} onClick={() => setShowIdeal(!showIdeal)}>
              ideal line
            </button>
            <button style={pillStyle(false)} onClick={replay}>
              ↺ replay
            </button>
            <button
              style={pillStyle(false)}
              onClick={() => {
                setStart(DEFAULT_START);
                setEnd(DEFAULT_END);
                replay();
              }}
            >
              reset points
            </button>
          </div>

          {/* legend */}
          <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-1.5">
            {legend.map(([label, swatch]) => (
              <div key={label} className="flex items-center gap-2 text-[12px]" style={{ color: T.muted }}>
                <span className="flex w-5 items-center justify-center">{swatch}</span>
                {label}
              </div>
            ))}
          </div>

          {/* crawl list */}
          <div className="mt-5">
            <p
              className="text-[11px] font-bold uppercase"
              style={{ fontFamily: MONO, letterSpacing: "0.14em", color: T.muted }}
            >
              Your crawl ·{" "}
              <span style={{ color: T.amber }}>{stops.length} stops</span>
            </p>
            <ol className="mt-2">
              {stops.map((st, i) => {
                const pinFrac = Math.min(1, Math.max(0, (progress - 0.45) / 0.27));
                const shown = progress >= 0.72 || i < pinFrac * stops.length;
                return (
                  <li
                    key={`${st.name}-${i}`}
                    className="flex items-start gap-3 py-1.5 transition-opacity duration-500"
                    style={{
                      opacity: shown ? 1 : 0.15,
                      borderBottom: `1px solid ${T.border}`,
                    }}
                  >
                    <span
                      className="text-[13px] font-bold"
                      style={{ fontFamily: MONO, color: T.amber }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span>
                      <span className="block text-[13.5px] font-medium leading-tight">{st.name}</span>
                      <span className="block text-[11px]" style={{ fontFamily: MONO, color: T.muted }}>
                        {st.lat.toFixed(4)}, {st.lng.toFixed(4)}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <p className="mt-4 text-[11.5px] leading-relaxed" style={{ color: T.muted }}>
            The real algorithm runs live: dragging the endpoints or the density slider
            recomputes exactly as <span style={{ fontFamily: MONO }}>EuclideanOptimizer.solve()</span>{" "}
            would. Bar locations from the NY State Liquor Authority list of active
            licenses (on-premises, Manhattan area).
          </p>
        </div>
      </aside>
    </div>
  );
}
