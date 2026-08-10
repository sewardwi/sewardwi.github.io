"""Render the plane-only perception frame (numpy).

Draws the same arrow polygon the game draws (config.PLANE_POLY / drawPlane) as a
white shape on a black background, at the low perception resolution (VIS_W x
VIS_H). Edges are anti-aliased by supersampling each perception pixel VIS_SS x
VIS_SS and averaging coverage — this mirrors the browser, which renders the plane
and box-downsamples with image smoothing on. Output is float32 in [0, 1].

The plane center is given in full-res pixel coordinates (already wrapped into the
field, as the game wraps it); the triangle is clipped at the canvas edge exactly
like a canvas draw (no wrap-around of the body itself).
"""

import numpy as np

import config as C

_LOCAL = np.array(C.PLANE_POLY, dtype=np.float64)          # (4,2) local px
_TRIS = ((0, 1, 2), (0, 2, 3))                             # arrow = two triangles


def _rot(heading):
    c, s = np.cos(heading), np.sin(heading)
    return np.array([[c, -s], [s, c]])


def _tri_cover(sx, sy, tri):
    """Boolean array: which (sx,sy) sample points fall inside triangle `tri`.

    tri is a (3,2) array of perception-space vertices. Uses the half-plane sign
    test; robust to winding by requiring all cross products to share a sign.
    """
    (ax, ay), (bx, by), (cx, cy) = tri
    d1 = (sx - bx) * (ay - by) - (ax - bx) * (sy - by)
    d2 = (sx - cx) * (by - cy) - (bx - cx) * (sy - cy)
    d3 = (sx - ax) * (cy - ay) - (cx - ax) * (sy - ay)
    has_neg = (d1 < 0) | (d2 < 0) | (d3 < 0)
    has_pos = (d1 > 0) | (d2 > 0) | (d3 > 0)
    return ~(has_neg & has_pos)


def render_frame(cx, cy, heading):
    """Return a (VIS_H, VIS_W) float32 frame in [0,1] with the plane drawn white."""
    frame = np.zeros((C.VIS_H, C.VIS_W), dtype=np.float32)

    # Plane polygon in perception-space coordinates.
    world = _LOCAL @ _rot(heading).T + np.array([cx, cy])   # full-res px
    verts = world / C.VIS_DOWNSCALE                          # perception px

    # Pixel bounding box (with a 1px margin), clipped to the canvas.
    x0 = max(int(np.floor(verts[:, 0].min())) - 1, 0)
    x1 = min(int(np.ceil(verts[:, 0].max())) + 1, C.VIS_W)
    y0 = max(int(np.floor(verts[:, 1].min())) - 1, 0)
    y1 = min(int(np.ceil(verts[:, 1].max())) + 1, C.VIS_H)
    if x0 >= x1 or y0 >= y1:
        return frame                                        # plane fully off-canvas

    # Supersample grid of sub-pixel sample centers over the bbox.
    ss = C.VIS_SS
    off = (np.arange(ss) + 0.5) / ss                        # sub-pixel offsets
    xs = (np.arange(x0, x1)[:, None] + off[None, :]).ravel()  # (bw*ss,)
    ys = (np.arange(y0, y1)[:, None] + off[None, :]).ravel()  # (bh*ss,)
    gx, gy = np.meshgrid(xs, ys)                            # (bh*ss, bw*ss)

    inside = np.zeros_like(gx, dtype=bool)
    for a, b, c in _TRIS:
        inside |= _tri_cover(gx, gy, verts[[a, b, c]])

    # Average each ss x ss block back down to per-pixel coverage.
    bh, bw = y1 - y0, x1 - x0
    cover = inside.reshape(bh, ss, bw, ss).mean(axis=(1, 3))
    frame[y0:y1, x0:x1] = cover.astype(np.float32)
    return frame
