"""Exploratory manual digitisation and reproducible curve fitting.

Run: python analysis/nautilus/measure.py
Requires numpy, scipy, matplotlib and Pillow. No application files are changed.
"""
from pathlib import Path
import csv
import json

import numpy as np
from PIL import Image
from scipy.optimize import least_squares, OptimizeResult
from scipy.spatial import cKDTree
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

OUT = Path(__file__).resolve().parent
PHOTO = OUT.parents[1] / "public/images/NautilusCutawayLogarithmicSpiral.png"
photo = Image.open(PHOTO)
# Manually digitised against the 1820 x 1376 tool preview, outer to inner.
# These are reference landmarks, not an automatic extraction of the whole edge.
preview_points = np.array([
    [1738, 215], [1715, 445], [1650, 705], [1485, 950],
    [1280, 1140], [1020, 1230], [760, 1240], [520, 1170],
    [342, 1027], [210, 855], [160, 655],
    [222, 319], [331, 187], [450, 93], [610, 51],
    [768, 74], [883, 134], [995, 230], [1045, 360],
    [1035, 500], [969, 625], [875, 710], [750, 733],
    [635, 700], [555, 625], [521, 530], [530, 435],
    [582, 376], [645, 340], [710, 333], [775, 356],
    [815, 408], [827, 465], [811, 515], [770, 550],
    [725, 560], [685, 538], [665, 505],
    [672, 453], [695, 445],
], dtype=float)
points = preview_points * np.array([photo.width / 1820, photo.height / 1376])


def quarter_curve(sequence, segments=120):
    """Same connected quarter-circle construction as buildBenArcs.js.

    Mirror/vertical flip in the app together amount to a rotation, fitted here.
    """
    start = np.zeros(2)
    parts = []
    for i, radius in enumerate(sequence):
        direction = i % 4
        offsets = [[0, -radius], [-radius, 0], [0, radius], [radius, 0]]
        center = start + offsets[direction]
        angle = np.linspace(np.pi / 2 - i * np.pi / 2,
                            -i * np.pi / 2, segments + 1)
        part = center + radius * np.column_stack([np.cos(angle), np.sin(angle)])
        parts.append(part)
        start = part[-1]
    curve = np.concatenate(parts)
    return (curve - curve[-1]) / max(sequence)


def transform(curve, parameters):
    x, y, logscale, angle = parameters
    rotation = np.array([[np.cos(angle), -np.sin(angle)],
                         [np.sin(angle), np.cos(angle)]])
    return curve @ rotation.T * np.exp(logscale) + [x, y]


def fit_quarters(sequence, observed=points, initial=None, segments=120):
    canonical = quarter_curve(sequence, segments)
    tree = cKDTree(canonical)

    starts = [initial] if initial is not None else [
        [points[0, 0], points[0, 1], np.log(1100), angle]
        for angle in np.linspace(-np.pi, np.pi, 12, endpoint=False)
    ]
    best = None
    for initial_parameters in starts:
        parameters = np.array(initial_parameters, dtype=float)
        previous = np.inf
        cost = np.inf
        for _ in range(350):
            x, y, logscale, angle = parameters
            scale = np.exp(logscale)
            rot = np.array([[np.cos(angle), -np.sin(angle)],
                            [np.sin(angle), np.cos(angle)]])
            local = (observed - [x, y]) @ rot / scale
            _, index = tree.query(local)
            selected = canonical[index]
            source_mean, target_mean = selected.mean(axis=0), observed.mean(axis=0)
            source, target = selected - source_mean, observed - target_mean
            if np.sum(source**2) < 1e-15:
                cost = np.inf
                break
            u, singular, vt = np.linalg.svd(source.T @ target)
            correction = np.diag([1, np.linalg.det(u @ vt)])
            rotation = u @ correction @ vt
            fitted_scale = np.sum(singular * np.diag(correction)) / np.sum(source**2)
            if fitted_scale < 1 or fitted_scale > 10000:
                cost = np.inf
                break
            translation = target_mean - source_mean @ rotation * fitted_scale
            nearest = selected @ rotation * fitted_scale + translation
            cost = np.sum((nearest - observed)**2) / 2
            parameters = np.r_[translation, np.log(fitted_scale),
                               np.arctan2(rotation[0, 1], rotation[0, 0])]
            if abs(previous - cost) < 0.00001:
                break
            previous = cost
        result = OptimizeResult(cost=cost, x=parameters)
        if best is None or result.cost < best.cost:
            best = result
    return best, transform(canonical, best.x)


def log_curve(parameters, theta):
    cx, cy, loga, growth = parameters
    radius = np.exp(loga + growth * theta)
    return np.column_stack([cx + radius * np.cos(theta), cy + radius * np.sin(theta)])


def fit_log(observed=points):
    # Landmark winding is fixed in order; independent nearest-angle variables
    # give orthogonal Euclidean distances, rather than radial residuals.
    initial_center = np.array([890, 580])
    theta = np.unwrap(np.arctan2(observed[:, 1] - initial_center[1],
                                observed[:, 0] - initial_center[0]))
    radius = np.linalg.norm(observed - initial_center, axis=1)
    slope, intercept = np.polyfit(theta, np.log(radius), 1)
    initial = np.r_[initial_center, intercept, slope, theta]

    def residual(parameters):
        return (log_curve(parameters[:4], parameters[4:]) - observed).ravel()

    result = least_squares(residual, initial, max_nfev=2000,
        bounds=(np.r_[[500, 250, 3, -0.5], theta - 0.65],
                np.r_[[1200, 950, 9, -0.05], theta + 0.65]))
    curve = log_curve(result.x[:4], np.linspace(result.x[4:].min(),
                                               result.x[4:].max(), 12000))
    return result, curve


def metrics(curve):
    # Point-to-segment distance, not just distance to sampled curve vertices.
    start, vector = curve[:-1], np.diff(curve, axis=0)
    square = np.sum(vector * vector, axis=1)
    errors = []
    for point in points:
        t = np.clip(np.sum((point - start) * vector, axis=1) /
                    np.maximum(square, 1e-30), 0, 1)
        nearest = start + t[:, None] * vector
        errors.append(np.linalg.norm(nearest - point, axis=1).min())
    errors = np.array(errors)
    return dict(mean_px=float(errors.mean()), rmse_px=float(np.sqrt(np.mean(errors**2))),
                max_px=float(errors.max()), median_px=float(np.median(errors))), errors


def main():
    fib = [1, 1]
    while len(fib) < 24:
        fib.append(fib[-1] + fib[-2])
    fib_result, fib_curve = fit_quarters(fib)
    fib_result, fib_curve = fit_quarters(fib, initial=fib_result.x, segments=1200)
    print("Fibonacci fitted", flush=True)

    # Rounding makes q non-differentiable. Search q explicitly, refitting location,
    # rotation and uniform scale at every step. Multiple starts reduce local minima.
    best_q = None
    best_geo = None
    for q in np.arange(1.20, 1.45001, 0.005):
        sequence = np.floor(q ** np.arange(24) + 0.5)
        result, curve = fit_quarters(sequence)
        if best_geo is None or result.cost < best_geo[0].cost:
            best_q, best_geo = q, (result, curve)
    print("Geometric coarse q", best_q, flush=True)
    for q in np.arange(max(1.2, best_q - 0.005), min(1.45, best_q + 0.005) + 0.00001, 0.0001):
        result, curve = fit_quarters(np.floor(q ** np.arange(24) + 0.5), initial=best_geo[0].x)
        if result.cost < best_geo[0].cost:
            best_q, best_geo = q, (result, curve)

    # Refine with much denser circle samples to keep projection discretisation
    # well below the precision of manual tracing.
    best_geo = fit_quarters(np.floor(best_q ** np.arange(24) + 0.5),
                            initial=best_geo[0].x, segments=1200)
    for q in np.arange(max(1.2, best_q - 0.001), min(1.45, best_q + 0.001) + 0.00001, 0.0001):
        result, curve = fit_quarters(np.floor(q ** np.arange(24) + 0.5),
                                     initial=best_geo[0].x, segments=1200)
        if result.cost < best_geo[0].cost:
            best_q, best_geo = q, (result, curve)

    log_result, logarithmic = fit_log()
    assert np.all(np.diff(log_result.x[4:]) > 0), "Landmark winding must be preserved"
    models = {"Fibonacci": fib_curve,
              "Geometrica arrotondata": best_geo[1],
              "Logaritmica": logarithmic}
    summary = {name: metrics(curve)[0] for name, curve in models.items()}
    summary["Geometrica arrotondata"]["q"] = float(best_q)
    summary["Logaritmica"]["q_per_quarter_turn"] = float(np.exp(-log_result.x[3] * np.pi / 2))
    summary["Logaritmica"]["center_px"] = log_result.x[:2].tolist()
    summary["Logaritmica"]["b_outward"] = float(-log_result.x[3])
    summary["Logaritmica"]["a_at_image_angle_zero"] = float(np.exp(log_result.x[2]))

    # Check that numerical curve sampling does not materially affect distances.
    dense_geo = transform(quarter_curve(np.floor(best_q ** np.arange(24) + 0.5),
                                      segments=2400), best_geo[0].x)
    dense_fib = transform(quarter_curve(fib, segments=2400), fib_result.x)
    for sparse, dense in [(best_geo[1], dense_geo), (fib_curve, dense_fib)]:
        assert np.max(np.abs(metrics(sparse)[1] - metrics(dense)[1])) < 0.05

    with (OUT / "landmarks.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["id", "x_original_px", "y_original_px"])
        writer.writerows((i + 1, *point) for i, point in enumerate(points))
    with (OUT / "residuals.csv").open("w", newline="", encoding="utf-8") as handle:
        writer = csv.writer(handle)
        writer.writerow(["id", *models])
        distances = [metrics(curve)[1] for curve in models.values()]
        writer.writerows((i + 1, *(error[i] for error in distances)) for i in range(len(points)))
    (OUT / "results.json").write_text(json.dumps({"image_size": photo.size,
        "landmark_count": len(points), "models": summary}, indent=2), encoding="utf-8")

    colors = {"Fibonacci": "#d95f02", "Geometrica arrotondata": "#2166ac", "Logaritmica": "#008250"}
    fig, axes = plt.subplots(2, 2, figsize=(15, 12), constrained_layout=True)
    for ax, name in zip(axes.flat, [None, *models]):
        ax.imshow(photo)
        ax.scatter(*points.T, s=16, c="#ffe600", edgecolors="#111", linewidths=0.6, zorder=4)
        if name is None:
            for i, point in enumerate(points):
                ax.annotate(str(i + 1), point, xytext=(4, 4), textcoords="offset points",
                            fontsize=7, color="white", bbox=dict(facecolor="black", alpha=.6, pad=.6))
            ax.set_title(f"{len(points)} punti tracciati manualmente", fontsize=13)
        else:
            ax.plot(*models[name].T, color=colors[name], linewidth=1.8)
            m = summary[name]
            ax.set_title(f"{name}: medio {m['mean_px']:.1f} px; massimo {m['max_px']:.1f} px", fontsize=13)
        ax.set_xlim(0, photo.width)
        ax.set_ylim(photo.height, 0)
        ax.set_axis_off()
    fig.suptitle("Nautilus · confronto esplorativo su punti manuali\nDistanze in pixel della foto originale (2240 × 1693)", fontsize=17)
    fig.savefig(OUT / "comparison.png", dpi=150)
    plt.close(fig)
    print(json.dumps(summary, indent=2), flush=True)


if __name__ == "__main__":
    main()
