"""Fit unrounded geometric quarter-circle radii to the same 40 landmarks."""
import json
import numpy as np
from scipy.optimize import minimize_scalar
from measure import OUT, points, fit_quarters, metrics

best = None
for q in np.arange(1.2, 1.45001, 0.005):
    result, curve = fit_quarters(q ** np.arange(24))
    if best is None or result.cost < best[1].cost:
        best = (q, result, curve)

initial = best[1].x

def objective(q):
    return fit_quarters(q ** np.arange(24), initial=initial, segments=1200)[0].cost

optimum = minimize_scalar(objective, bounds=(best[0] - 0.008, best[0] + 0.008),
                          method="bounded", options={"xatol": 1e-7})
q = float(optimum.x)
result, curve = fit_quarters(q ** np.arange(24), initial=initial, segments=1200)
statistics, errors = metrics(curve)
output = {"q": q, "q_slider": round(q, 4), "landmark_count": len(points),
          "image_size": [2240, 1693], "statistics": statistics,
          "similarity_parameters": result.x.tolist(),
          "note": "Exploratory manual tracing; these parameters are not the app's auto-fit."}
(OUT / "unrounded-results.json").write_text(json.dumps(output, indent=2), encoding="utf-8")
print(json.dumps(output, indent=2), flush=True)
