import test from "node:test";
import { readFileSync } from "node:fs";
import { getPhotoAlignment, PHOTO_WIDTH, PHOTO_HEIGHT } from "../src/app/lib/photoAlignment.js";
import assert from "node:assert/strict";
import { buildR33ViewModel } from "../src/app/lib/viewModel.js";
import { buildBenSequence, DEFAULT_GROWTH } from "../src/app/lib/ben.js";

const anchor = {
  x: (1400 - (2048 * 900) / 1547) / 2 + (814 * 900) / 1547,
  y: (530 * 900) / 1547,
};

test("the curve stays inside the viewport while preserving the Nautilus anchor", () => {
  for (const termCount of [1, 2, 24, 30]) {
    for (const q of [1.2, DEFAULT_GROWTH, 1.45]) {
      for (const pixelsPerUnit of [0.1, 1, 3]) {
        for (let rotationDeg = -180; rotationDeg <= 180; rotationDeg += 15) {
          for (const roundRadii of [false, true]) {
            const options = { termCount, q, pixelsPerUnit, rotationDeg, roundRadii, backgroundAnchor: anchor };
            const initial = buildR33ViewModel(options);
            const vm = buildR33ViewModel({ ...options, pixelsPerUnit: initial.suggestedPixelsPerUnit });
            assert.ok(Math.abs(vm.modelOrigin.x - anchor.x) < 0.001);
            assert.ok(Math.abs(vm.modelOrigin.y - anchor.y) < 0.001);
            for (const point of vm.arcs.flatMap((arc) => arc.points)) {
              assert.ok(point.x >= 47.999 && point.x <= 1352.001);
              assert.ok(point.y >= 47.999 && point.y <= 852.001);
            }
          }
        }
      }
    }
  }
});

test("unrounded radii preserve the geometric ratio and rounding is reversible", () => {
  const q = 1.3234;
  const plain = buildR33ViewModel({ q });
  assert.equal(plain.seriesMode.formula, "Bₙ = qⁿ");
  for (let i = 1; i < plain.sequence.length; i++) {
    assert.ok(Math.abs(plain.sequence[i] / plain.sequence[i - 1] - q) < 1e-12);
  }
  const rounded = buildR33ViewModel({ q, roundRadii: true });
  assert.deepEqual(rounded.sequence, plain.sequence.map(Math.round));
  assert.equal(rounded.seriesMode.formula, "Bₙ = round(qⁿ)");
  assert.notEqual(rounded.arcs[1].d, plain.arcs[1].d);
  assert.deepEqual(buildR33ViewModel({ q, roundRadii: false }).sequence, plain.sequence);
  assert.deepEqual(buildBenSequence(0), []);
});

test("bounds describe the rendered curve and scale matches its radii", () => {
  for (const pixelsPerUnit of [0.1, 1, 3]) {
    const vm = buildR33ViewModel({ pixelsPerUnit, backgroundAnchor: anchor });
    const points = vm.arcs.flatMap((arc) => arc.points);
    assert.equal(vm.bounds.width, Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x)));
    assert.equal(vm.bounds.height, Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y)));
    const arc = vm.arcs.at(-1);
    // Endpoints of a quarter circle have a chord of radius * sqrt(2).
    const chord = Math.hypot(arc.end.x - arc.start.x, arc.end.y - arc.start.y);
    assert.ok(Math.abs(chord / Math.SQRT2 - arc.value * vm.pixelsPerUnit) < 0.001);
  }
});

test("an empty sequence has finite bounds and scale", () => {
  const vm = buildR33ViewModel({ termCount: 0 });
  assert.ok(Number.isFinite(vm.suggestedPixelsPerUnit));
  assert.equal(vm.bounds.width, 0);
  assert.equal(vm.bounds.height, 0);
});

test("adding terms preserves existing arcs and rotating preserves size", () => {
  for (const roundRadii of [false, true]) {
    const preset = { ...getPhotoAlignment(), roundRadii };
    const short = buildR33ViewModel({ ...preset, termCount: 19 });
    const long = buildR33ViewModel({ ...preset, termCount: 25 });
    assert.deepEqual(long.arcs.slice(0, 19), short.arcs);
    const rotated = buildR33ViewModel({ ...preset, termCount: 19, rotationDeg: -80.7 });
    const distance = (p, origin) => Math.hypot(p.x - origin.x, p.y - origin.y);
    short.arcs.forEach((arc, i) => arc.points.forEach((point, j) => {
      assert.ok(Math.abs(distance(point, short.modelOrigin) -
        distance(rotated.arcs[i].points[j], rotated.modelOrigin)) < 0.001);
    }));
    assert.equal(rotated.pixelsPerUnit, short.pixelsPerUnit);
  }
});

test("scale has a visible proportional effect around a fixed origin", () => {
  const preset = getPhotoAlignment();
  const original = buildR33ViewModel(preset);
  const doubled = buildR33ViewModel({ ...preset, pixelsPerUnit: preset.pixelsPerUnit * 2 });
  assert.deepEqual(original.modelOrigin, doubled.modelOrigin);
  original.arcs.forEach((arc, i) => arc.points.forEach((point, j) => {
    const scaled = doubled.arcs[i].points[j];
    assert.ok(Math.abs(scaled.x - (original.modelOrigin.x + 2 * (point.x - original.modelOrigin.x))) < 0.001);
    assert.ok(Math.abs(scaled.y - (original.modelOrigin.y + 2 * (point.y - original.modelOrigin.y))) < 0.001);
  }));
});

test("photo alignment reproduces the measured contour within sampling tolerance", () => {
  const vm = buildR33ViewModel(getPhotoAlignment());
  const imageScale = Math.min(1400 / PHOTO_WIDTH, 900 / PHOTO_HEIGHT);
  const offset = { x: (1400 - PHOTO_WIDTH * imageScale) / 2, y: (900 - PHOTO_HEIGHT * imageScale) / 2 };
  const landmarks = readFileSync(new URL("../analysis/nautilus/landmarks.csv", import.meta.url), "utf8")
    .trim().split(/\r?\n/).slice(1).map(row => {
      const [, x, y] = row.split(",").map(Number);
      return { x: x * imageScale + offset.x, y: y * imageScale + offset.y };
    });
  const segmentDistance = (p, a, b) => {
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
  };
  const errors = landmarks.map(p => Math.min(...vm.arcs.flatMap(arc =>
    arc.points.slice(1).map((b, i) => segmentDistance(p, arc.points[i], b))
  )) / imageScale);
  assert.ok(errors.reduce((a, b) => a + b) / errors.length < 8.2);
  assert.ok(Math.max(...errors) < 25);
});
