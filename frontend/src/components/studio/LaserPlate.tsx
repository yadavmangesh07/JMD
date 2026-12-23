import { useEffect, useId, useRef } from "react";

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
}

const CUT_PATH = "M44 20H476L500 44V356L476 380H44L20 356V44Z";

export function LaserPlate() {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const restartRef = useRef<(() => void) | null>(null);
  const maskId = `plate-d-mask-${useId().replace(/:/g, "")}`;

  useEffect(() => {
    const wrap = wrapRef.current;
    const cut = pathRef.current;
    const cv = canvasRef.current;
    if (!wrap || !cut || !cv) return;

    const totalLen = cut.getTotalLength();
    cut.style.strokeDasharray = `${totalLen} ${totalLen}`;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ctx = cv.getContext("2d");
    if (reduced || !ctx) {
      cut.style.strokeDashoffset = "0";
      return;
    }

    cut.style.strokeDashoffset = String(totalLen);
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    let width = 1;
    let t0 = 0;
    let prev = 0;
    let rafId = 0;
    const sparks: Spark[] = [];

    const resize = () => {
      const r = wrap.getBoundingClientRect();
      width = Math.max(1, r.width);
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(Math.max(1, r.height) * dpr);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(wrap);

    const step = (now: number) => {
      if (!t0) {
        t0 = now;
        prev = now;
      }
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;

      const elapsed = (now - t0) / 1000 - 0.35;
      const intro = Math.min(1, Math.max(0, elapsed / 2.2));
      const eased = 1 - Math.pow(1 - intro, 3);
      cut.style.strokeDashoffset = String(totalLen * (1 - eased));

      const frac = intro < 1 ? eased : ((elapsed - 2.2) / 7.2) % 1;
      const pt = cut.getPointAtLength(frac * totalLen);
      const scale = width / 520;
      const x = pt.x * scale * dpr;
      const y = pt.y * scale * dpr;

      ctx.clearRect(0, 0, cv.width, cv.height);

      if (elapsed > 0) {
        for (let i = 0; i < 3; i++) {
          const angle = -Math.PI / 2 + (Math.random() - 0.5) * 2.5;
          const speed = (55 + Math.random() * 145) * dpr;
          sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 0, maxLife: 0.32 + Math.random() * 0.48 });
        }
      }

      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life > s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const px = s.x;
        const py = s.y;
        s.vy += 450 * dpr * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        const alpha = 1 - s.life / s.maxLife;
        ctx.strokeStyle = `rgba(255,${128 + Math.floor(96 * alpha)},${56 + Math.floor(72 * alpha)},${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.4 * dpr;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(s.x, s.y);
        ctx.stroke();
      }

      if (elapsed > 0) {
        const glow = ctx.createRadialGradient(x, y, 0, x, y, 26 * dpr);
        glow.addColorStop(0, "rgba(255,255,255,0.96)");
        glow.addColorStop(0.24, "rgba(255,118,86,0.72)");
        glow.addColorStop(1, "rgba(255,36,48,0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(x, y, 26 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      rafId = requestAnimationFrame(step);
    };

    restartRef.current = () => {
      t0 = performance.now();
      prev = t0;
      sparks.length = 0;
      cut.style.strokeDashoffset = String(totalLen);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      onClick={() => restartRef.current?.()}
      role="button"
      tabIndex={0}
      title="Click to replay laser cut"
      className="brk relative aspect-[520/400] w-full cursor-pointer overflow-visible bg-[var(--plate)] text-[var(--plate-fg)] shadow-[0_32px_90px_-34px_rgba(0,0,0,0.55)]"
      style={{ "--bl": "22px" } as React.CSSProperties}
    >
      <svg viewBox="0 0 520 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <pattern id="plate-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M20 0H0V20" fill="none" stroke="rgba(245,238,238,0.065)" />
          </pattern>
        </defs>
        <rect width="520" height="400" fill="url(#plate-grid)" />
        <path d={CUT_PATH} fill="none" stroke="rgba(245,238,238,0.18)" strokeWidth="1" strokeDasharray="3 5" />
        <path
          ref={pathRef}
          d={CUT_PATH}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.6"
          strokeLinejoin="round"
          style={{ filter: "drop-shadow(0 0 6px var(--glow))" }}
        />
        <circle cx="48" cy="48" r="3" fill="rgba(245,238,238,0.28)" />
        <circle cx="472" cy="48" r="3" fill="rgba(245,238,238,0.28)" />
        <circle cx="48" cy="352" r="3" fill="rgba(245,238,238,0.28)" />
        <circle cx="472" cy="352" r="3" fill="rgba(245,238,238,0.28)" />

        <g transform="translate(130 149) scale(0.69705)">
          <defs>
            <mask id={maskId}>
              <rect x="238.3" y="0" width="90.7" height="143" fill="#fff" />
              <rect x="329" y="96" width="44" height="47" fill="#fff" />
              <ellipse cx="305.5" cy="81.2" rx="68.5" ry="63.4" fill="#000" />
              <rect x="320.5" y="0" width="8.5" height="82" fill="#fff" />
              <ellipse cx="304.6" cy="81.2" rx="24.4" ry="22.5" fill="#fff" />
            </mask>
          </defs>
          <path fill="#ff313c" d="M16.7 0H50.4V94.5C50.4 123.5 36.2 143 13 143C8.1 143 3.7 142.3 0 140.9V108.5C2.1 109.2 4.1 109.6 6.2 109.6C12.7 109.6 16.7 103.8 16.7 95V0Z" />
          <path fill="#ff313c" d="M68.4 143V53C68.4 22.4 89.2 0 116.5 0C127.8 0 137.4 3.4 144 9.4C150.6 3.4 160.2 0 171.5 0C198.8 0 219.6 22.4 219.6 53V143H186.5V50.6A13 13 0 0 0 160.6 50.6V143H127.5V50.6A13 13 0 0 0 101.6 50.6V143H68.4Z" />
          <rect x="238.3" y="0" width="134.7" height="143" fill="#c93c43" mask={`url(#${maskId})`} />
        </g>

        <path d="M40 370V362M480 370V362M40 366H480" stroke="rgba(245,238,238,0.42)" strokeWidth="1" />
        <text x="260" y="360" textAnchor="middle" fill="rgba(245,238,238,0.72)" fontFamily="IBM Plex Mono, monospace" fontSize="9" letterSpacing="0.16em">
          STUDIO BILLING OS · V2
        </text>
      </svg>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true" />
      <span className="font-mono-tech pointer-events-none absolute left-[12%] top-[11.5%] text-[0.6rem] uppercase tracking-[0.16em] text-[rgba(245,238,238,0.7)]">
        ACP Plate · Mumbai
      </span>
      <span className="font-mono-tech pointer-events-none absolute right-[12%] top-[11.5%] flex items-center gap-1.5 text-[0.6rem] uppercase tracking-[0.16em] text-[rgba(245,238,238,0.7)]">
        <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--accent)]" />
        Laser Cut · Replay
      </span>
    </div>
  );
}
