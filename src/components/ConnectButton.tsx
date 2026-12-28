"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FULLSCREEN_OVERLAY_EVENT } from "@/lib/overlay-events";

/** The "Let's Build Something" form page. */
const CONNECT_HREF = "/contact";

/* ── Symbiote tendril tuning ───────────────────────────────────────────────
 * Everything about the "Connect" button's motion keys off these constants —
 * tweak here to change reach, aim strength, spread, or the idle wave without
 * touching the solver below. */
/** Strands projected around the button at once. */
const MAX_TENDRILS = 9;
/** Cursor distance (px) past the button edge at which strands start aiming at
 *  the pointer, easing off to the ambient wave beyond it. Larger = lock-on
 *  starts from farther away. */
const TRIGGER_RADIUS = 780;
/** Absolute ceiling (px) on a single strand so a far bridge can never run away. */
const MAX_REACH = 900;
/** Fraction of the anchor→pointer distance a converging tip closes to. Kept
 *  just under 1 so tips gather near the cursor without collapsing onto it. */
const TIP_CONVERGENCE = 0.94;
/** Peak mid-body bow (px) that keeps converging strands from overlapping. */
const AIM_SPREAD = 58;
/** dt-normalized tip steering rate — higher tracks the cursor more tightly. */
const TIP_EASE = 0.18;
/** Idle (coarse-pointer / no-pointer) strand length (px) and resting extension. */
const IDLE_REACH = 40;
const IDLE_GROWTH = 0.9;
/** Ambient wave speed (rad/s) and sway amplitude (rad, per-tendril scaled). */
const WAVE_SPEED = 1.5;
const WAVE_AMPLITUDE = 0.5;
/** Easing per 60fps frame — strands shoot fast and recoil slowly. */
const SHOOT_EASE = 0.2;
const RETRACT_EASE = 0.08;
/** Bézier subdivisions per strand — raised with reach so long curves stay
 *  smooth instead of turning stair-stepped. */
const SEGMENT_COUNT = 52;
/** Upper bound on devicePixelRatio for the canvas backing store. */
const DPR_CAP = 2;

type Tendril = {
  /** Fixed anchor angle around the button perimeter (radians). */
  anchorAngle: number;
  /** Per-tendril wave phase offset (radians). */
  phase: number;
  /** Per-tendril wave frequency multiplier. */
  frequency: number;
  /** Per-tendril wave amplitude multiplier. */
  amplitude: number;
  /** Mid-body bow (px) for this strand; the sign splits it left or right. */
  spread: number;
  /** Eased 0 → 1 extension amount. */
  growth: number;
  /** Smoothed tip position (px) — lerped so aim never jitters. */
  tipX: number;
  tipY: number;
};

export function ConnectButton() {
  const pathname = usePathname();
  const [overlayOpen, setOverlayOpen] = useState(false);
  const buttonRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const isHidden = pathname === CONNECT_HREF || overlayOpen;

  // Step aside while a full-screen overlay (e.g. the mobile drawer) is open.
  useEffect(() => {
    const handleOverlayChange = (event: Event) => {
      const detail = (event as CustomEvent<{ open?: boolean }>).detail;
      setOverlayOpen(Boolean(detail?.open));
    };

    window.addEventListener(FULLSCREEN_OVERLAY_EVENT, handleOverlayChange);
    return () => window.removeEventListener(FULLSCREEN_OVERLAY_EVENT, handleOverlayChange);
  }, []);

  // Symbiote tendril stage. Only runs on the client, and is torn down whenever
  // the control is hidden so no animation loop survives behind a drawer.
  useEffect(() => {
    const canvas = canvasRef.current;
    const button = buttonRef.current;
    if (!canvas || !button || isHidden) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    // Users who prefer reduced motion get a clean, static button — no waving
    // and no tracking.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    // Coarse pointers cannot hover, so tendrils idle in the ambient wave and
    // only reach for a finger while it is actually down. Feature-detected via
    // matchMedia — no brittle user-agent sniffing.
    const coarsePointer =
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches;

    let rafId = 0;
    let previousTime = 0;
    let viewportWidth = 0;
    let viewportHeight = 0;

    const box = { cx: 0, cy: 0, rx: 0, ry: 0 };
    const pointer = { x: -1000, y: -1000, visible: false };

    // Each tendril keeps a fixed anchor spot around the pill's perimeter — only
    // its tip moves. Seeded once (never per-frame) for a stable, wave-driven
    // pseudo-random feel.
    const tendrils: Tendril[] = Array.from({ length: MAX_TENDRILS }, (_, index) => {
      const anchorAngle = (index / MAX_TENDRILS) * Math.PI * 2;
      return {
        anchorAngle,
        phase: Math.random() * Math.PI * 2,
        frequency: 0.8 + Math.random() * 0.8,
        amplitude: 0.6 + Math.random() * 0.8,
        spread: (Math.random() * 2 - 1) * AIM_SPREAD,
        growth: 0,
        tipX: box.cx + Math.cos(anchorAngle) * box.rx,
        tipY: box.cy + Math.sin(anchorAngle) * box.ry,
      };
    });

    // Reused every frame so the render loop allocates nothing per tick.
    const pointBuffer = new Float32Array((SEGMENT_COUNT + 1) * 2);

    const measure = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, DPR_CAP);
      viewportWidth = document.documentElement.clientWidth;
      viewportHeight = document.documentElement.clientHeight;

      canvas.width = Math.round(viewportWidth * ratio);
      canvas.height = Math.round(viewportHeight * ratio);
      canvas.style.width = `${viewportWidth}px`;
      canvas.style.height = `${viewportHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);

      const rect = button.getBoundingClientRect();
      box.cx = rect.left + rect.width / 2;
      box.cy = rect.top + rect.height / 2;
      box.rx = rect.width / 2;
      box.ry = rect.height / 2;
    };

    // Fills pointBuffer with a cubic Bézier from the tendril's fixed perimeter
    // anchor to its (already smoothed) tip. Writes into the shared buffer so the
    // hot loop allocates nothing per tick.
    const fillTendril = (tendril: Tendril, time: number) => {
      const anchorX = box.cx + Math.cos(tendril.anchorAngle) * box.rx;
      const anchorY = box.cy + Math.sin(tendril.anchorAngle) * box.ry;

      const tipX = tendril.tipX;
      const tipY = tendril.tipY;
      const tdx = tipX - anchorX;
      const tdy = tipY - anchorY;
      const tlen = Math.hypot(tdx, tdy) || 1;
      const tx = tdx / tlen;
      const ty = tdy / tlen;
      const nx = -ty;
      const ny = tx;

      // Per-tendril bow plus a slow breathing curl keeps strands distinct.
      const bow = tendril.spread + Math.sin(time * 2.1 * tendril.frequency + tendril.phase) * 6;
      const c1x = anchorX + tx * tlen * 0.33 + nx * bow;
      const c1y = anchorY + ty * tlen * 0.33 + ny * bow;
      const c2x = anchorX + tx * tlen * 0.72 + nx * bow * 0.45;
      const c2y = anchorY + ty * tlen * 0.72 + ny * bow * 0.45;

      let offset = 0;
      for (let i = 0; i <= SEGMENT_COUNT; i += 1) {
        const t = i / SEGMENT_COUNT;
        const mt = 1 - t;
        const a = mt * mt * mt;
        const b = 3 * mt * mt * t;
        const c = 3 * mt * t * t;
        const d = t * t * t;
        pointBuffer[offset] = a * anchorX + b * c1x + c * c2x + d * tipX;
        pointBuffer[offset + 1] = a * anchorY + b * c1y + c * c2y + d * tipY;
        offset += 2;
      }
    };

    // Thick at the base, needle-thin at the tip. Reads the shared buffer.
    const strokeTapered = (baseWidth: number, tipWidth: number) => {
      context.lineCap = "round";
      context.lineJoin = "round";

      for (let i = 0; i < SEGMENT_COUNT; i += 1) {
        const ratio = i / SEGMENT_COUNT;
        context.lineWidth = baseWidth + (tipWidth - baseWidth) * ratio;
        const offset = i * 2;
        context.beginPath();
        context.moveTo(pointBuffer[offset], pointBuffer[offset + 1]);
        context.lineTo(pointBuffer[offset + 2], pointBuffer[offset + 3]);
        context.stroke();
      }
    };

    const drawTendril = (tendril: Tendril, time: number) => {
      const growth = tendril.growth;
      fillTendril(tendril, time);

      // Glossy charcoal body — lighter than the #050505 canvas so it still reads.
      context.strokeStyle = "rgba(26, 26, 26, 0.95)";
      strokeTapered(7.5 * growth, 0.8);

      // Offset specular rim, the "wet" highlight of the symbiote surface.
      context.save();
      context.translate(1.1, -1.1);
      context.strokeStyle = "rgba(168, 168, 168, 0.22)";
      strokeTapered(2.6 * growth, 0.5);
      context.restore();

      // Branching offshoot partway down the tendril, ramped in with growth so it
      // grows organically over the longer reach rather than snapping on.
      const branchRamp = Math.max(0, (growth - 0.25) / 0.75);
      if (branchRamp > 0.02) {
        const anchorX = box.cx + Math.cos(tendril.anchorAngle) * box.rx;
        const anchorY = box.cy + Math.sin(tendril.anchorAngle) * box.ry;
        const branchAngle =
          Math.atan2(tendril.tipY - anchorY, tendril.tipX - anchorX) +
          (tendril.spread >= 0 ? 0.7 : -0.7);
        const branchLength = 26 * growth;
        const midIndex = Math.floor((SEGMENT_COUNT + 1) * 0.62);
        const midX = pointBuffer[midIndex * 2];
        const midY = pointBuffer[midIndex * 2 + 1];

        const previousAlpha = context.globalAlpha;
        context.globalAlpha = previousAlpha * Math.min(1, branchRamp);
        context.strokeStyle = "rgba(26, 26, 26, 0.85)";
        context.lineWidth = 2 * growth;
        context.beginPath();
        context.moveTo(midX, midY);
        context.quadraticCurveTo(
          midX + Math.cos(branchAngle) * branchLength * 0.5,
          midY + Math.sin(branchAngle) * branchLength * 0.5 + Math.sin(time * 3 + tendril.phase) * 4,
          midX + Math.cos(branchAngle) * branchLength,
          midY + Math.sin(branchAngle) * branchLength
        );
        context.stroke();
        context.globalAlpha = previousAlpha;
      }
    };

    // Advances one tendril's tip toward its target (the cursor, or the ambient
    // wave) and eases its extension. Every step is dt-normalized so the feel is
    // steady regardless of frame rate.
    const update = (tendril: Tendril, time: number, dtFrames: number, aim: number) => {
      const anchorX = box.cx + Math.cos(tendril.anchorAngle) * box.rx;
      const anchorY = box.cy + Math.sin(tendril.anchorAngle) * box.ry;

      // Ambient wave target — layered harmonics, deterministic per tendril.
      const wave = time * WAVE_SPEED * tendril.frequency;
      const waveA = Math.sin(wave + tendril.phase);
      const waveB = Math.sin(wave * 1.7 + tendril.phase * 1.3 + 0.7);
      const waveAngle =
        tendril.anchorAngle + (WAVE_AMPLITUDE * waveA + 0.18 * waveB) * tendril.amplitude;
      const waveLength = IDLE_REACH * (1 + 0.3 * waveB);
      let targetX = anchorX + Math.cos(waveAngle) * waveLength;
      let targetY = anchorY + Math.sin(waveAngle) * waveLength;

      // Cursor-directed target — the strand aims straight from its anchor at the
      // pointer; a small lateral offset keeps the converging tips distinct.
      if (aim > 0) {
        const dx = pointer.x - anchorX;
        const dy = pointer.y - anchorY;
        const dist = Math.hypot(dx, dy) || 1;
        const reach = Math.min(dist * TIP_CONVERGENCE, MAX_REACH);
        const aimX = anchorX + (dx / dist) * reach + (-dy / dist) * tendril.spread * 0.18;
        const aimY = anchorY + (dy / dist) * reach + (dx / dist) * tendril.spread * 0.18;
        targetX = targetX * (1 - aim) + aimX * aim;
        targetY = targetY * (1 - aim) + aimY * aim;
      }

      // Keep tips inside the viewport so strands never clip or force overflow.
      targetX = Math.max(1, Math.min(viewportWidth - 1, targetX));
      targetY = Math.max(1, Math.min(viewportHeight - 1, targetY));

      // Damped steering so direction never jitters when the cursor stops/reverses.
      const tipStep = 1 - Math.pow(1 - TIP_EASE, dtFrames);
      tendril.tipX += (targetX - tendril.tipX) * tipStep;
      tendril.tipY += (targetY - tendril.tipY) * tipStep;

      // Extension: shoots fast toward the cursor, eases back into the idle wave.
      const targetGrowth = IDLE_GROWTH + (1 - IDLE_GROWTH) * aim;
      const easing = targetGrowth > tendril.growth ? SHOOT_EASE : RETRACT_EASE;
      const growthStep = 1 - Math.pow(1 - easing, dtFrames);
      tendril.growth += (targetGrowth - tendril.growth) * growthStep;
    };

    // Tip positions are seeded from the measured pill once, so strands don't
    // sweep in from the top-left corner on first paint.
    let seeded = false;

    const render = (now: number) => {
      rafId = 0;
      // Clamp dt so dropped frames or a backgrounded tab can't explode the springs.
      const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.05) : 1 / 60;
      previousTime = now;
      const dtFrames = dt * 60;
      const time = now / 1000;

      if (!seeded) {
        for (const tendril of tendrils) {
          tendril.tipX = box.cx + Math.cos(tendril.anchorAngle) * box.rx;
          tendril.tipY = box.cy + Math.sin(tendril.anchorAngle) * box.ry;
        }
        seeded = true;
      }

      context.clearRect(0, 0, viewportWidth, viewportHeight);

      const dx = pointer.x - box.cx;
      const dy = pointer.y - box.cy;
      const distance = Math.hypot(dx, dy);
      const ring = Math.max(box.rx, box.ry);
      const rawProximity = pointer.visible
        ? Math.max(0, Math.min(1, 1 - (distance - ring) / TRIGGER_RADIUS))
        : 0;
      // Smoothstep falloff so convergence eases in rather than snapping on.
      const aim = rawProximity * rawProximity * (3 - 2 * rawProximity);

      for (const tendril of tendrils) {
        update(tendril, time, dtFrames, aim);
        if (tendril.growth <= 0.02) continue;
        context.globalAlpha = Math.min(1, tendril.growth * 1.15);
        drawTendril(tendril, time);
        context.globalAlpha = 1;
      }

      // The ambient wave is always alive, so keep the loop running until hidden.
      rafId = requestAnimationFrame(render);
    };

    const start = () => {
      if (rafId) return;
      previousTime = 0;
      rafId = requestAnimationFrame(render);
    };

    const stop = () => {
      if (!rafId) return;
      cancelAnimationFrame(rafId);
      rafId = 0;
    };

    const handlePointerMove = (event: PointerEvent) => {
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.visible = true;
      start();
    };

    const handlePointerLeave = () => {
      pointer.visible = false;
    };

    // A touch "pointer" is only real while the finger is down; once it lifts we
    // drop back into the ambient wave.
    const handlePointerUp = () => {
      if (coarsePointer) pointer.visible = false;
    };

    const handleVisibilityChange = () => {
      if (document.hidden) stop();
      else start();
    };

    // Passive so touch scrolling is never blocked.
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp, { passive: true });
    window.addEventListener("pointercancel", handlePointerUp, { passive: true });
    window.addEventListener("blur", handlePointerLeave);
    document.documentElement.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("resize", measure);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    measure();
    start();

    return () => {
      stop();
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      window.removeEventListener("blur", handlePointerLeave);
      document.documentElement.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("resize", measure);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      pointer.visible = false;
      context.clearRect(0, 0, viewportWidth, viewportHeight);
    };
  }, [isHidden]);

  return (
    <>
      {/* Symbiote tendril stage: full-viewport, never captures pointer input. */}
      <canvas
        id="stage"
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[41] block h-screen w-screen"
      />

      <Link
        ref={buttonRef}
        href={CONNECT_HREF}
        aria-label="Connect"
        aria-hidden={isHidden}
        tabIndex={isHidden ? -1 : 0}
        style={{
          bottom: "calc(1.25rem + env(safe-area-inset-bottom, 0px))",
          right: "calc(1.25rem + env(safe-area-inset-right, 0px))",
        }}
        onKeyDown={(event) => {
          // Anchors activate on Enter natively; mirror that for Space.
          if (event.key === " ") {
            event.preventDefault();
            event.currentTarget.click();
          }
        }}
        className={`group fixed z-[44] inline-flex items-center gap-3 overflow-hidden rounded-full border border-white/10 bg-[linear-gradient(180deg,#242424_0%,#0d0d0d_58%,#050505_100%)] px-7 py-3.5 font-syne text-[11px] font-bold uppercase tracking-[0.22em] text-white shadow-[0_18px_40px_-12px_rgba(0,0,0,0.95)] transition-all duration-300 hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-12px_rgba(0,0,0,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 focus-visible:ring-offset-[#050505] motion-reduce:transition-none ${
          isHidden ? "pointer-events-none translate-y-2 opacity-0" : "opacity-100"
        }`}
      >
        {/* Top-edge specular reflection */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-1 top-[1px] h-1/2 rounded-full bg-gradient-to-b from-white/25 via-white/5 to-transparent"
        />
        <span className="relative z-10">Connect</span>
        <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-white/80 transition-transform duration-300 group-hover:scale-150" />
      </Link>
    </>
  );
}
