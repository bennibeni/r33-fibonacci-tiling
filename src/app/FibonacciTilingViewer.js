"use client";

import { useMemo, useState } from "react";
import { pointsToSvgString } from "./lib/geometry";
import { buildR33ViewModel } from "./lib/viewModel";

const VIEWPORT_WIDTH = 1400;
const VIEWPORT_HEIGHT = 900;

const BACKGROUND_IMAGE_WIDTH = 2048;
const BACKGROUND_IMAGE_HEIGHT = 1547;
const BACKGROUND_ORIGIN_PIXEL = { x: 814, y: 530 };
const BACKGROUND_HREF = "/images/NautilusCutawayLogarithmicSpiral.png";

function ControlRow({ label, value, children }) {
  return (
    <label
      style={{
        display: "grid",
        gridTemplateColumns: "120px 1fr 64px",
        gap: 8,
        alignItems: "center",
        fontSize: 13,
      }}
    >
      <span>{label}</span>
      {children}
      <span style={{ textAlign: "right", opacity: 0.8 }}>{value}</span>
    </label>
  );
}

function mapImagePointToViewport(
  point,
  imageWidth,
  imageHeight,
  viewportWidth,
  viewportHeight,
) {
  const iw = Number(imageWidth) || 1;
  const ih = Number(imageHeight) || 1;
  const vw = Number(viewportWidth) || 1;
  const vh = Number(viewportHeight) || 1;

  const scale = Math.min(vw / iw, vh / ih);
  const renderWidth = iw * scale;
  const renderHeight = ih * scale;
  const offsetX = (vw - renderWidth) / 2;
  const offsetY = (vh - renderHeight) / 2;

  return {
    x: offsetX + (Number(point?.x) || 0) * scale,
    y: offsetY + (Number(point?.y) || 0) * scale,
  };
}

export default function FibonacciTilingViewer() {
  const [termCount, setTermCount] = useState(24);
  const [q, setQ] = useState(1.3182);
  const [unit, setUnit] = useState(8);
  const [rotationDeg, setRotationDeg] = useState(0);
  const [backgroundOpacity, setBackgroundOpacity] = useState(0.45);
  const [showArcs, setShowArcs] = useState(true);
  const [showBackground, setShowBackground] = useState(true);
  const [showPolyline, setShowPolyline] = useState(false);

  const backgroundAnchor = useMemo(() => {
    return mapImagePointToViewport(
      BACKGROUND_ORIGIN_PIXEL,
      BACKGROUND_IMAGE_WIDTH,
      BACKGROUND_IMAGE_HEIGHT,
      VIEWPORT_WIDTH,
      VIEWPORT_HEIGHT,
    );
  }, []);

  const vm = useMemo(() => {
    return buildR33ViewModel({
      termCount,
      q,
      unit,
      rotationDeg,
      viewportWidth: VIEWPORT_WIDTH,
      viewportHeight: VIEWPORT_HEIGHT,
      backgroundAnchor,
    });
  }, [termCount, q, unit, rotationDeg, backgroundAnchor]);

  const overlayImage = vm.overlayImage;

  return (
    <main>
      <div
        style={{
          minHeight: "100vh",
          background: "#f5f5f5",
          color: "#111",
          padding: 16,
          boxSizing: "border-box",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "420px 1fr",
            gap: 16,
            alignItems: "start",
          }}
        >
          <div
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              borderRadius: 16,
              padding: 14,
              display: "grid",
              gap: 10,
              position: "sticky",
              top: 16,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 18 }}>Controls</div>

            <ControlRow label="Terms (1–30)" value={termCount}>
              <input
                type="range"
                min="1"
                max="30"
                step="1"
                value={termCount}
                onChange={(e) => setTermCount(Number(e.target.value))}
              />
            </ControlRow>

            <ControlRow label="q" value={q.toFixed(4)}>
              <input
                type="range"
                min="1.2000"
                max="1.4500"
                step="0.0001"
                value={q}
                onChange={(e) => setQ(Number(e.target.value))}
              />
            </ControlRow>

            <ControlRow label="Unit" value={unit.toFixed(0)}>
              <input
                type="range"
                min="1"
                max="32"
                step="1"
                value={unit}
                onChange={(e) => setUnit(Number(e.target.value))}
              />
            </ControlRow>

            <ControlRow label="Rotation" value={`${rotationDeg.toFixed(1)}°`}>
              <input
                type="range"
                min="-180"
                max="180"
                step="0.1"
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
              />
            </ControlRow>

            <ControlRow label="Bg opacity" value={backgroundOpacity.toFixed(2)}>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={backgroundOpacity}
                onChange={(e) => setBackgroundOpacity(Number(e.target.value))}
              />
            </ControlRow>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showArcs}
                onChange={(e) => setShowArcs(e.target.checked)}
              />
              <span>Show arcs</span>
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showBackground}
                onChange={(e) => setShowBackground(e.target.checked)}
              />
              <span>Show background</span>
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showPolyline}
                onChange={(e) => setShowPolyline(e.target.checked)}
              />
              <span>Show polyline</span>
            </label>

            <div
              style={{
                borderTop: "1px solid #eee",
                paddingTop: 10,
                display: "grid",
                gap: 4,
                fontSize: 12,
                color: "#444",
              }}
            >
              <div>Mode: Forma canonica</div>
              <div>a = 1</div>
              <div>Formula: Bₙ = round(qⁿ)</div>
              <div>Terms: {vm.sequence.join(", ")}</div>
              <div>
                Giri: {Math.floor(termCount / 4)}
                {termCount % 4 > 0 ? ` + ${termCount % 4}/4` : ""}
              </div>
              <div>
                Scala: 1u = {vm.fitScale.toFixed(2)} px &nbsp;|&nbsp; r_max ={" "}
                {Math.round(
                  vm.sequence[vm.sequence.length - 1] * unit * vm.fitScale,
                )}{" "}
                px
              </div>
              <div>
                Polo: ({vm.modelOrigin.x.toFixed(1)},{" "}
                {vm.modelOrigin.y.toFixed(1)}) px
              </div>
              <div>
                Bounds: {vm.bounds.width.toFixed(1)} ×{" "}
                {vm.bounds.height.toFixed(1)}
              </div>
            </div>
          </div>

          <div
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              borderRadius: 16,
              padding: 8,
            }}
          >
            <svg
              viewBox={`0 0 ${VIEWPORT_WIDTH} ${VIEWPORT_HEIGHT}`}
              width="100%"
              style={{ display: "block", background: "transparent" }}
            >
              {showBackground ? (
                <image
                  href={BACKGROUND_HREF}
                  x={overlayImage.x}
                  y={overlayImage.y}
                  width={overlayImage.width}
                  height={overlayImage.height}
                  opacity={backgroundOpacity}
                  preserveAspectRatio="xMidYMid meet"
                />
              ) : null}

              {showArcs
                ? vm.arcs.map((arc) => (
                    <path
                      key={arc.index}
                      d={arc.d}
                      fill="none"
                      stroke="#111"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  ))
                : null}

              {showPolyline && vm.polyline.length > 1 ? (
                <polyline
                  points={pointsToSvgString(vm.polyline)}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="3"
                  strokeDasharray="6 4"
                />
              ) : null}

              <circle
                cx={vm.modelOrigin.x}
                cy={vm.modelOrigin.y}
                r="4"
                fill="#e11d48"
              />

              {(() => {
                const TARGET_PX = 80;
                const rawPerPx = 1 / vm.fitScale;
                const niceUnits = Math.pow(
                  10,
                  Math.ceil(Math.log10(TARGET_PX * rawPerPx)),
                );
                const barPx = niceUnits * vm.fitScale;
                const x0 = 130;
                const y0 = VIEWPORT_HEIGHT - 32;
                return (
                  <g>
                    <line
                      x1={x0}
                      y1={y0}
                      x2={x0 + barPx}
                      y2={y0}
                      stroke="#e11d48"
                      strokeWidth="2"
                    />
                    <line
                      x1={x0}
                      y1={y0 - 6}
                      x2={x0}
                      y2={y0 + 6}
                      stroke="#e11d48"
                      strokeWidth="2"
                    />
                    <line
                      x1={x0 + barPx}
                      y1={y0 - 6}
                      x2={x0 + barPx}
                      y2={y0 + 6}
                      stroke="#e11d48"
                      strokeWidth="2"
                    />
                    <text
                      x={x0 + barPx / 2}
                      y={y0 - 10}
                      textAnchor="middle"
                      fontSize="24"
                      fontWeight="bold"
                      fill="#e11d48"
                      fontFamily="monospace"
                    >
                      {niceUnits} u
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      </div>
      <footer className="projects-footer">
        <a href="https://links-page-bennibeni.vercel.app/">← All projects</a>
      </footer>
    </main>
  );
}
