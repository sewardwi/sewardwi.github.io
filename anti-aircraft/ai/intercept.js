// Closed-form constant-velocity intercept solver.
//
// This is the analytic baseline turret: given the target's CURRENT state
// (position + velocity) and the projectile speed, solve for where to aim so a
// bullet fired now collides with the target. It is exact when the target flies
// straight, and degrades when the target maneuvers — which is exactly the gap a
// learned trajectory predictor will later try to close.
//
// Exposed as a global (window.Intercept) to match the site's no-build,
// plain-<script> convention.

(function () {
  // Solve a*t^2 + b*t + c = 0 for the smallest strictly-positive root.
  // Returns null if there is no positive real solution.
  function smallestPositiveRoot(a, b, c) {
    // Degenerate to linear when the quadratic term vanishes (target speed == projectile speed).
    if (Math.abs(a) < 1e-9) {
      if (Math.abs(b) < 1e-9) return null;
      const t = -c / b;
      return t > 0 ? t : null;
    }
    const disc = b * b - 4 * a * c;
    if (disc < 0) return null;
    const sq = Math.sqrt(disc);
    const t1 = (-b - sq) / (2 * a);
    const t2 = (-b + sq) / (2 * a);
    let best = Infinity;
    if (t1 > 1e-6 && t1 < best) best = t1;
    if (t2 > 1e-6 && t2 < best) best = t2;
    return best === Infinity ? null : best;
  }

  // p0: {x,y} target position, v: {x,y} target velocity,
  // q: {x,y} turret position, s: projectile speed.
  // Returns { t, point:{x,y}, angle } or null if no intercept exists.
  function solve(p0, v, q, s) {
    const dx = p0.x - q.x;
    const dy = p0.y - q.y;
    const a = v.x * v.x + v.y * v.y - s * s;
    const b = 2 * (dx * v.x + dy * v.y);
    const c = dx * dx + dy * dy;

    const t = smallestPositiveRoot(a, b, c);
    if (t === null) return null;

    const point = { x: p0.x + v.x * t, y: p0.y + v.y * t };
    const angle = Math.atan2(point.y - q.y, point.x - q.x);
    return { t, point, angle };
  }

  window.Intercept = { solve };
})();
