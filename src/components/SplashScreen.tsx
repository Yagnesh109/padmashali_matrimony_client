import React, { useEffect, useRef, useState } from 'react';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const HEARTS: { fx: number; fy: number; size: number; phase: number }[] = [
  { fx: 0.12, fy: 0.12, size: 11, phase: 0.0 },
  { fx: 0.84, fy: 0.14, size: 10, phase: 1.2 },
  { fx: 0.28, fy: 0.22, size: 12, phase: 2.4 },
  { fx: 0.72, fy: 0.25, size: 11, phase: 0.7 },
  { fx: 0.10, fy: 0.40, size: 10, phase: 3.1 },
  { fx: 0.90, fy: 0.44, size: 12, phase: 1.9 },
  { fx: 0.18, fy: 0.62, size: 11, phase: 2.8 },
  { fx: 0.82, fy: 0.64, size: 10, phase: 0.5 },
  { fx: 0.34, fy: 0.74, size: 12, phase: 1.5 },
  { fx: 0.68, fy: 0.76, size: 11, phase: 3.8 },
  { fx: 0.14, fy: 0.85, size: 10, phase: 2.1 },
  { fx: 0.86, fy: 0.87, size: 12, phase: 0.9 },
];

function lerpHex(hexA: string, hexB: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * clamped);
  const g = Math.round(ag + (bg - ag) * clamped);
  const bl = Math.round(ab + (bb - ab) * clamped);
  return `rgb(${r}, ${g}, ${bl})`;
}

export const SplashScreen: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const draw = (now: number) => {
      const elapsed = (now - start) / 1000;
      const cycleProgress = (elapsed % 3) / 3;
      const angle = (elapsed / 3) * 2 * Math.PI;
      setProgress(cycleProgress);

      const dpr = window.devicePixelRatio || 1;
      const width = 190;
      const height = 200;
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // --- 1. Stationary 3D metallic ring + V-prong setting (170x180 centered in 190x200) ---
      const cx = width / 2;
      const cy = height / 2 + 20; // 120
      const r = 170 / 2 - 20; // 65

      // Soft sky-blue outer ambient glow
      ctx.save();
      ctx.filter = 'blur(12px)';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.45)';
      ctx.lineWidth = 22;
      ctx.stroke();
      ctx.restore();

      // Subtle slate-silver 3D depth rim shifted slightly down
      ctx.beginPath();
      ctx.arc(cx, cy + 3, r, 0, Math.PI * 2);
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 14;
      ctx.stroke();

      // Crisp outer silver border
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
      ctx.lineWidth = 15;
      ctx.stroke();

      // Main metallic silver + sky-blue band
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      if (typeof ctx.createConicGradient === 'function') {
        const sweep = ctx.createConicGradient(0, cx, cy);
        sweep.addColorStop(0.0, '#FFFFFF');
        sweep.addColorStop(0.2, '#E2E8F0');
        sweep.addColorStop(0.4, '#93C5FD');
        sweep.addColorStop(0.6, '#CBD5E1');
        sweep.addColorStop(0.8, '#7DD3FC');
        sweep.addColorStop(1.0, '#FFFFFF');
        ctx.strokeStyle = sweep;
      } else {
        const lin = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
        lin.addColorStop(0.0, '#FFFFFF');
        lin.addColorStop(0.35, '#CBD5E1');
        lin.addColorStop(0.7, '#93C5FD');
        lin.addColorStop(1.0, '#FFFFFF');
        ctx.strokeStyle = lin;
      }
      ctx.lineWidth = 13.5;
      ctx.stroke();

      // Crisp white curved specular highlight arc along the top of the band
      ctx.beginPath();
      ctx.arc(cx, cy, r - 1.5, -2.55, -2.55 + 1.95);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineCap = 'round';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // V-shaped prongs extending upward from the top collar
      const topY = cy - r;
      ctx.beginPath();
      ctx.strokeStyle = '#E2E8F0';
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.2;
      ctx.moveTo(cx - 5, topY - 2);
      ctx.lineTo(cx - 12, topY - 15);
      ctx.moveTo(cx + 5, topY - 2);
      ctx.lineTo(cx + 12, topY - 15);
      ctx.stroke();

      // Rounded metallic collar at the top of the ring
      const collarW = 22;
      const collarH = 11;
      const collarX = cx - collarW / 2;
      const collarY = topY - collarH / 2;
      const collarGrad = ctx.createLinearGradient(collarX, topY, collarX + collarW, topY);
      collarGrad.addColorStop(0, '#7DD3FC');
      collarGrad.addColorStop(0.5, '#FFFFFF');
      collarGrad.addColorStop(1, '#CBD5E1');
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(collarX, collarY, collarW, collarH, 4);
      } else {
        ctx.rect(collarX, collarY, collarW, collarH);
      }
      ctx.fillStyle = collarGrad;
      ctx.fill();

      // --- 2. Instant 60fps 3D faceted blue diamond between the V-prongs (42x42 at top: 6) ---
      const dSize = 42;
      const dLeft = (width - dSize) / 2;
      const dTop = 6;
      const dCx = dLeft + dSize / 2;
      const dCy = dTop + dSize / 2;

      const sides = 8;
      const tableRadius = 0.56;
      const girdleRadius = 0.96;
      const dTopY = -0.58;
      const dGirdleY = -0.14;
      const dBottomY = 0.88;

      const tableVerts: Vec3[] = [];
      const girdleVerts: Vec3[] = [];
      for (let i = 0; i < sides; i++) {
        const a = angle + (i * 2 * Math.PI) / sides;
        tableVerts.push({
          x: tableRadius * Math.cos(a),
          y: dTopY,
          z: tableRadius * Math.sin(a),
        });
        girdleVerts.push({
          x: girdleRadius * Math.cos(a + Math.PI / sides),
          y: dGirdleY,
          z: girdleRadius * Math.sin(a + Math.PI / sides),
        });
      }
      const apex: Vec3 = { x: 0, y: dBottomY, z: 0 };

      const project = (v: Vec3) => {
        const scale = (dSize * 0.44) / (1.0 - v.z * 0.18);
        return {
          x: dCx + v.x * scale,
          y: dCy + v.y * scale,
        };
      };

      const isFront = (pts: Vec3[]) => {
        const p0 = project(pts[0]);
        const p1 = project(pts[1]);
        const p2 = project(pts[2]);
        return (p1.x - p0.x) * (p2.y - p0.y) - (p1.y - p0.y) * (p2.x - p0.x) > 0;
      };

      const lx = -0.4;
      const ly = -0.7;
      const lz = 0.6;

      const shadeFace = (pts: Vec3[], baseHex: string) => {
        const a = pts[0];
        const b = pts[1];
        const c = pts[2];
        const ux = b.x - a.x;
        const uy = b.y - a.y;
        const uz = b.z - a.z;
        const vx = c.x - a.x;
        const vy = c.y - a.y;
        const vz = c.z - a.z;
        let nx = uy * vz - uz * vy;
        let ny = uz * vx - ux * vz;
        let nz = ux * vy - uy * vx;
        const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (len > 0) {
          nx /= len;
          ny /= len;
          nz /= len;
        }
        if (nz < 0) return baseHex;
        const dotVal = Math.max(-1, Math.min(1, nx * lx + ny * ly + nz * lz));
        const t = Math.max(0, Math.min(1, (dotVal + 1.0) * 0.5));
        return lerpHex('#0369A1', '#FFFFFF', t * 0.88);
      };

      const faces: { pts: Vec3[]; depth: number; color: string }[] = [];
      faces.push({
        pts: tableVerts,
        depth: tableVerts.reduce((s, v) => s + v.z, 0) / sides,
        color: '#E0F2FE',
      });

      for (let i = 0; i < sides; i++) {
        const next = (i + 1) % sides;
        const crown1 = [tableVerts[i], tableVerts[next], girdleVerts[i]];
        if (isFront(crown1)) {
          faces.push({
            pts: crown1,
            depth: (crown1[0].z + crown1[1].z + crown1[2].z) / 3,
            color: shadeFace(crown1, '#38BDF8'),
          });
        }
        const crown2 = [tableVerts[next], girdleVerts[next], girdleVerts[i]];
        if (isFront(crown2)) {
          faces.push({
            pts: crown2,
            depth: (crown2[0].z + crown2[1].z + crown2[2].z) / 3,
            color: shadeFace(crown2, '#7DD3FC'),
          });
        }
        const pav = [girdleVerts[i], girdleVerts[next], apex];
        if (isFront(pav)) {
          faces.push({
            pts: pav,
            depth: (pav[0].z + pav[1].z + pav[2].z) / 3,
            color: shadeFace(pav, '#0EA5E9'),
          });
        }
      }

      faces.sort((a, b) => a.depth - b.depth);

      // Soft glow behind diamond
      ctx.save();
      ctx.filter = 'blur(12px)';
      ctx.beginPath();
      ctx.arc(dCx, dCy, dSize * 0.34, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.fill();
      ctx.restore();

      ctx.strokeStyle = 'rgba(3, 105, 161, 0.35)';
      ctx.lineWidth = 0.8;

      for (const f of faces) {
        ctx.beginPath();
        const first = project(f.pts[0]);
        ctx.moveTo(first.x, first.y);
        for (let i = 1; i < f.pts.length; i++) {
          const p = project(f.pts[i]);
          ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '40px 24px 32px',
        background:
          'radial-gradient(circle at 50% 45%, #FFFFFF 0%, #F0F9FF 45%, #E0F2FE 80%, #BAE6FD 100%)',
      }}
    >
      {/* Very tiny faded blinking hearts matching admin splash */}
      {HEARTS.map((h, i) => {
        const blink = 0.5 + 0.5 * Math.sin(progress * 4 * Math.PI + h.phase);
        const opacity = 0.05 + 0.14 * blink;
        return (
          <span
            key={i}
            aria-hidden="true"
            style={{
              position: 'absolute',
              top: `${h.fy * 100}%`,
              left: `${h.fx * 100}%`,
              fontSize: h.size,
              color: '#EC4899',
              opacity,
              pointerEvents: 'none',
              userSelect: 'none',
            }}
          >
            ♥
          </span>
        );
      })}

      <div />

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <canvas
          ref={canvasRef}
          style={{
            width: 190,
            height: 200,
          }}
        />
      </div>

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            fontWeight: 700,
            color: '#0F172A',
            fontSize: 22,
            letterSpacing: 0.3,
            textAlign: 'center',
          }}
        >
          Namo Matrimony
        </div>
        <div
          style={{
            fontSize: 13,
            fontWeight: 500,
            color: '#475569',
          }}
        >
          Made with
        </div>
        <img
          src="/images/bitnology_logo.png"
          alt="Bitnology Solutions"
          style={{ height: 36, objectFit: 'contain' }}
        />
      </div>
    </div>
  );
};
