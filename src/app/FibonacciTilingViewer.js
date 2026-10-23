"use client";

import { useMemo, useState } from "react";
import { pointsToSvgString } from "./lib/geometry";
import { buildR33ViewModel } from "./lib/viewModel";
import { DEFAULT_GROWTH } from "./lib/ben.js";
import { getPhotoAlignment } from "./lib/photoAlignment.js";

const VIEWPORT_WIDTH = 1400;
const VIEWPORT_HEIGHT = 900;

const PHOTO_ALIGNMENT = getPhotoAlignment(VIEWPORT_WIDTH, VIEWPORT_HEIGHT);
const BACKGROUND_HREF = "/images/NautilusCutawayLogarithmicSpiral.png";

function ControlRow({ label, value, children }) {
  return (
    <label className="control-row">
      <span>{label}</span>
      {children}
      <span style={{ textAlign: "right", opacity: 0.8 }}>{value}</span>
    </label>
  );
}

export default function FibonacciTilingViewer() {
  const [termCount, setTermCount] = useState(24);
  const [q, setQ] = useState(DEFAULT_GROWTH);
  const [roundRadii, setRoundRadii] = useState(true);
  const [scalePercent, setScalePercent] = useState(100);
  const [rotationDeg, setRotationDeg] = useState(PHOTO_ALIGNMENT.rotationDeg);
  const [backgroundAnchor, setBackgroundAnchor] = useState(PHOTO_ALIGNMENT.backgroundAnchor);
  const [backgroundOpacity, setBackgroundOpacity] = useState(0.45);
  const [showArcs, setShowArcs] = useState(true);
  const [showBackground, setShowBackground] = useState(true);
  const [showPolyline, setShowPolyline] = useState(false);

  const vm = useMemo(() => {
    return buildR33ViewModel({
      termCount,
      q,
      roundRadii,
      pixelsPerUnit: PHOTO_ALIGNMENT.pixelsPerUnit * scalePercent / 100,
      rotationDeg,
      viewportWidth: VIEWPORT_WIDTH,
      viewportHeight: VIEWPORT_HEIGHT,
      backgroundAnchor,
    });
  }, [termCount, q, roundRadii, scalePercent, rotationDeg, backgroundAnchor]);

  const overlayImage = vm.overlayImage;

  function alignToPhoto() {
    setTermCount(PHOTO_ALIGNMENT.termCount);
    setQ(PHOTO_ALIGNMENT.q);
    setRotationDeg(PHOTO_ALIGNMENT.rotationDeg);
    setBackgroundAnchor(PHOTO_ALIGNMENT.backgroundAnchor);
    setScalePercent(100);
    setShowArcs(true);
    setShowBackground(true);
  }

  return (
    <>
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
        <header className="viewer-intro">
          <p className="viewer-eyebrow">Esplorazioni matematiche</p>
          <h1>Spirali e Nautilus</h1>
          <p className="viewer-description">
            Esplora una spirale costruita con archi di un quarto di cerchio:
            i raggi seguono una progressione geometrica arrotondata,
            Bₙ = round(qⁿ), con n a partire da 0 e q iniziale ≈ 1,32.
            Puoi disattivare l’arrotondamento dei raggi per confrontare le due costruzioni.
            Varia la crescita e la rotazione e confronta la curva con
            la sezione di una conchiglia Nautilus.
          </p>
          <details className="viewer-guide">
            <summary>Guida all’uso</summary>
            <p><strong>Perché q ≈ 1,32?</strong> Il valore iniziale {DEFAULT_GROWTH.toFixed(4).replace(".", ",")} è
              stato ricalcolato per i raggi senza arrotondamento, adattando gli archi a 40 punti tracciati manualmente
              sul bordo di questa foto. È un valore indicativo per questa
              conchiglia, che puoi modificare con il cursore q. “Allinea alla foto”
              ripristina anche la posizione, la scala e l’orientamento stimati,
              con 24 termini, conservando la tua scelta di arrotondamento.</p>
            <ol>
              <li><strong>Scegli il numero di termini.</strong> Ogni termine aggiunge
                un arco di 90°; quattro archi completano un giro.
                Gli archi già presenti restano nella stessa posizione e scala.</li>
              <li><strong>Regola q.</strong> È il fattore di crescita dei raggi
                successivi: valori più alti fanno crescere
                più rapidamente gli archi successivi.</li>
              <li><strong>Confronta l’arrotondamento.</strong> Inizialmente i raggi
                sono arrotondati all’intero più vicino. Disattiva “Arrotonda i raggi”
                per usare i valori di qⁿ, mantenendo lo stesso q. I valori elencati
                nel pannello sono mostrati con un massimo di tre decimali;
                il disegno usa i valori numerici completi.</li>
              <li><strong>Regola scala e rotazione.</strong> “Scala” ingrandisce
                o riduce la curva intorno al punto rosso; “Rotazione” cambia
                soltanto l’orientamento. Il riferimento del 100% è la scala
                stimata per la foto.</li>
              <li><strong>Confronta le forme.</strong> Regola l’opacità della foto
                oppure nascondi lo sfondo. Attiva la polilinea per collegare
                i punti finali degli archi; puoi anche nascondere gli archi.</li>
            </ol>
            <p><strong>Unità e misure.</strong> La scala numerica e la barra rossa
              esprimono le unità della sequenza rispetto alle coordinate SVG;
              l’ingombro indica larghezza e altezza effettive della curva.
              Il punto rosso indica l’origine della costruzione ad archi.
              La parte della curva oltre l’apertura della conchiglia è
              un prolungamento del modello.</p>
            <p>La sovrapposizione è un confronto visivo: questa costruzione ad archi
              circolari non è una misura della crescita biologica del Nautilus.
              Anche senza arrotondamento, gli archi circolari restano distinti
              da una spirale logaritmica continua.</p>
          </details>
        </header>
        <div className="viewer-layout">
          <div
            className="viewer-controls"
            style={{
              background: "#fff",
              border: "1px solid #ddd",
              borderRadius: 16,
              padding: 14,
              display: "grid",
              gap: 10,
            }}
          >
            <div style={{ fontWeight: 700, fontSize: 18 }}>Controlli</div>

            <ControlRow label="Termini (1–30)" value={termCount}>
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

            <ControlRow label="Scala" value={`${scalePercent.toFixed(1)}%`}>
              <input
                type="range"
                min="0.1"
                max={Math.max(400, Math.ceil(scalePercent))}
                step="0.1"
                value={scalePercent}
                onChange={(e) => setScalePercent(Number(e.target.value))}
              />
            </ControlRow>

            <ControlRow label="Rotazione" value={`${rotationDeg.toFixed(1)}°`}>
              <input
                type="range"
                min="-180"
                max="180"
                step="0.1"
                value={rotationDeg}
                onChange={(e) => setRotationDeg(Number(e.target.value))}
              />
            </ControlRow>

            <div className="viewer-actions">
              <button type="button" onClick={alignToPhoto}>Allinea alla foto</button>
            </div>
            <p className="control-hint">“Allinea alla foto” ripristina
              la sovrapposizione alla conchiglia.</p>

            <ControlRow label="Opacità foto" value={backgroundOpacity.toFixed(2)}>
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
                checked={roundRadii}
                onChange={(e) => setRoundRadii(e.target.checked)}
              />
              <span>Arrotonda i raggi</span>
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showArcs}
                onChange={(e) => setShowArcs(e.target.checked)}
              />
              <span>Mostra archi</span>
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showBackground}
                onChange={(e) => setShowBackground(e.target.checked)}
              />
              <span>Mostra sfondo</span>
            </label>

            <label style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <input
                type="checkbox"
                checked={showPolyline}
                onChange={(e) => setShowPolyline(e.target.checked)}
              />
              <span>Mostra polilinea</span>
            </label>

            <div
              style={{
                borderTop: "1px solid #eee",
                paddingTop: 10,
                display: "grid",
                gap: 4,
                fontSize: 12,
                color: "#444",
                minWidth: 0,
                overflowWrap: "anywhere",
              }}
            >
              <div>Modalità: {vm.seriesMode.label}</div>
              <div>a = 1</div>
              <div>Formula: {vm.seriesMode.formula}, n ≥ 0</div>
              <div>
                Termini{roundRadii ? "" : " (max 3 decimali)"}: {vm.sequence.map((value) =>
                  Number(value.toFixed(3)).toString().replace(".", ",")
                ).join("; ")}
              </div>
              <div>
                Giri: {Math.floor(termCount / 4)}
                {termCount % 4 > 0 ? ` + ${termCount % 4}/4` : ""}
              </div>
              <div>
                Scala: 1u = {vm.pixelsPerUnit.toPrecision(3)} unità SVG &nbsp;|&nbsp; r_max ={" "}
                {Math.round(
                  vm.sequence[vm.sequence.length - 1] * vm.pixelsPerUnit,
                )}{" "}
                unità SVG
              </div>
              <div>
                Origine: ({vm.modelOrigin.x.toFixed(1)},{" "}
                {vm.modelOrigin.y.toFixed(1)}) SVG
              </div>
              <div>
                Ingombro: {vm.bounds.width.toFixed(1)} ×{" "}
                {vm.bounds.height.toFixed(1)} unità SVG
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
                const rawPerPx = 1 / vm.pixelsPerUnit;
                const niceUnits = Math.pow(
                  10,
                  Math.ceil(Math.log10(TARGET_PX * rawPerPx)),
                );
                const barPx = niceUnits * vm.pixelsPerUnit;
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
    </main>
      <footer className="projects-footer">
        <a href="https://links-page-bennibeni.vercel.app/">
          <span aria-hidden="true">← </span>All projects
        </a>
      </footer>
    </>
  );
}
