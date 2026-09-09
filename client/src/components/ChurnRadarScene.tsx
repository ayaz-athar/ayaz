import React, { useEffect, useRef } from "react";

export function ChurnRadarScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let width = 0;
    let height = 0;

    const handleResize = () => {
      const rect = container.getBoundingClientRect();
      width = rect.width || 320;
      height = rect.height || 220;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;

      ctx.resetTransform();
      ctx.scale(dpr, dpr);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);
    handleResize();

    // Customer Cohort radar blips
    const targets = [
      { id: "CR-1042", dist: 0.72, angle: 0.85, risk: 0.84, label: "HIGH RISK" },
      { id: "CR-2088", dist: 0.44, angle: 2.35, risk: 0.41, label: "MED RISK" },
      { id: "CR-0419", dist: 0.85, angle: 4.15, risk: 0.16, label: "RETAINED" },
      { id: "CR-5892", dist: 0.58, angle: 5.40, risk: 0.78, label: "HIGH RISK" },
    ];

    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      // Subtle background grid
      ctx.fillStyle = "rgba(245, 245, 245, 0.03)";
      for (let x = 16; x < width; x += 24) {
        for (let y = 16; y < height; y += 24) {
          ctx.fillRect(x, y, 1, 1);
        }
      }

      const centerX = width * 0.5;
      const centerY = height * 0.46;
      const radarRadius = Math.min(width * 0.38, height * 0.36, 85);

      // Radar Range Rings
      [0.33, 0.66, 1.0].forEach((ratio) => {
        ctx.strokeStyle = "rgba(147, 170, 130, 0.18)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, radarRadius * ratio, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Crosshairs
      ctx.strokeStyle = "rgba(147, 170, 130, 0.12)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(centerX - radarRadius, centerY);
      ctx.lineTo(centerX + radarRadius, centerY);
      ctx.moveTo(centerX, centerY - radarRadius);
      ctx.lineTo(centerX, centerY + radarRadius);
      ctx.stroke();

      // Rotating Radar Beam
      const sweepAngle = (now * 0.0014) % (Math.PI * 2);

      // Sweep Sector Gradient
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.arc(centerX, centerY, radarRadius, sweepAngle - 0.45, sweepAngle);
      ctx.closePath();

      const sweepGrad = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, radarRadius);
      sweepGrad.addColorStop(0, "rgba(147, 170, 130, 0.25)");
      sweepGrad.addColorStop(1, "rgba(147, 170, 130, 0.02)");
      ctx.fillStyle = sweepGrad;
      ctx.fill();
      ctx.restore();

      // Sweep leading edge line
      ctx.strokeStyle = "rgba(184, 209, 164, 0.85)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(
        centerX + Math.cos(sweepAngle) * radarRadius,
        centerY + Math.sin(sweepAngle) * radarRadius
      );
      ctx.stroke();

      // Radar Center Core
      ctx.fillStyle = "#0c0c0c";
      ctx.strokeStyle = "#93AA82";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(centerX, centerY, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Target Blips
      targets.forEach((target) => {
        const tx = centerX + Math.cos(target.angle) * (radarRadius * target.dist);
        const ty = centerY + Math.sin(target.angle) * (radarRadius * target.dist);

        // Distance from current sweep beam
        let angleDiff = (sweepAngle - target.angle) % (Math.PI * 2);
        if (angleDiff < 0) angleDiff += Math.PI * 2;
        const illuminated = angleDiff < 0.6;
        const opacity = illuminated ? 1 : Math.max(0.2, 1 - angleDiff / 2.5);

        // Blip point
        const isHigh = target.risk > 0.65;
        ctx.fillStyle = isHigh
          ? `rgba(255, 80, 100, ${opacity})`
          : `rgba(147, 170, 130, ${opacity})`;
        ctx.beginPath();
        ctx.arc(tx, ty, isHigh ? 3 : 2.5, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing ring for high-risk targets
        if (isHigh && illuminated) {
          const pRing = ((now * 0.003) % 1) * 9;
          ctx.strokeStyle = `rgba(255, 80, 100, ${Math.max(0, 0.8 - pRing / 9)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(tx, ty, 3 + pRing, 0, Math.PI * 2);
          ctx.stroke();
        }
      });

      // Bottom SHAP & Drift Live Telemetry Card
      const streamY = height - 42;
      const streamW = Math.min(width * 0.88, 310);
      const streamX = (width - streamW) / 2;

      ctx.fillStyle = "rgba(12, 12, 12, 0.9)";
      ctx.strokeStyle = "rgba(147, 170, 130, 0.25)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(streamX, streamY, streamW, 28, 4);
      ctx.fill();
      ctx.stroke();

      // Dynamic SHAP factor cycle
      const shapIdx = Math.floor((now * 0.0008) % 3);
      const shapTexts = [
        "SHAP: CONTRACT M2M (+0.32 RISK)",
        "SHAP: SUPPORT TICKETS 4 (+0.28 RISK)",
        "SHAP: TENURE 24 MO (-0.18 ANCHOR)",
      ];

      ctx.fillStyle = "#93AA82";
      ctx.font = "bold 6.5px ui-monospace, monospace";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText("📡 " + shapTexts[shapIdx], streamX + 10, streamY + 14);

      // Drift PSI Badge
      ctx.fillStyle = "rgba(147, 170, 130, 0.14)";
      ctx.strokeStyle = "rgba(147, 170, 130, 0.4)";
      ctx.beginPath();
      ctx.roundRect(streamX + streamW - 84, streamY + 6, 76, 16, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#dff0d0";
      ctx.font = "bold 6px ui-monospace, monospace";
      ctx.textAlign = "center";
      ctx.fillText("PSI: 0.042 · STABLE", streamX + streamW - 46, streamY + 14.5);

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="churnradar-scene"
      aria-label="Churn Radar Explainable AI Prediction Scene"
    >
      <canvas ref={canvasRef} className="churnradar-canvas" />

      {/* Telemetry HUD Overlays */}
      <div className="churnradar-telemetry" aria-hidden="true">
        <div className="telemetry-top">
          <span className="telemetry-badge">
            <span className="telemetry-dot" />
            CHURN RADAR [EXPLAINABLE AI]
          </span>
          <span className="telemetry-coord">XGBOOST · SHAP · ROC 0.866</span>
        </div>
        <div className="telemetry-bottom">
          <span>KS-TEST DRIFT MONITOR</span>
          <span>RETENTION COPILOT · DUAL-AUDIT</span>
        </div>
      </div>
    </div>
  );
}
