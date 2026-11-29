"""Day 29: Copernicus GLO-30 (land) + GMRT (seabed) -> one surface, contours, web data."""
import rasterio, numpy as np, json, glob, sys
from rasterio.merge import merge
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_bounds
SRC = sys.argv[1]
W, S, E, N = 28.93, 40.975, 29.17, 41.245
NX, NY = 480, 720   # ~42 m x 42 m
T = from_bounds(W, S, E, N, NX, NY)
def warp(path_or_ds, rs=Resampling.bilinear):
    out = np.full((NY, NX), np.nan, np.float32)
    with rasterio.open(path_or_ds) as r:
        reproject(rasterio.band(r, 1), out, src_transform=r.transform, src_crs=r.crs, dst_transform=T, dst_crs="EPSG:4326", resampling=rs, dst_nodata=np.nan)
    return out
cop = np.full((NY, NX), np.nan, np.float32)
for f in sorted(glob.glob(SRC + "/Copernicus_*DEM.tif")):
    a = warp(f); m = ~np.isnan(a); cop[m] = a[m]
gm = warp(glob.glob(SRC + "/GMRT*.tif")[0])
sea = (gm < -0.5) & (cop < 1.5)
# grow sea through flat ~0 m Copernicus cells connected to sea (narrow channel)
from scipy import ndimage
flat = (cop < 0.8)
lab, n = ndimage.label(flat | sea)
keep = np.unique(lab[sea]); keep = keep[keep > 0]
seaall = np.isin(lab, keep) & flat | sea
z = np.where(seaall, np.minimum(np.nan_to_num(gm, nan=-5), -1.0), np.maximum(np.nan_to_num(cop, nan=0), 0.5)).astype(np.float32)
# cells marked sea but GMRT positive (coarse): set shallow -3
z[seaall & (z > -1)] = -3
lat = (N + S) / 2; dx = (E - W) / NX * 111320 * np.cos(np.radians(lat)); dy = (N - S) / NY * 110540
st = {"zmin": float(z.min()), "zmax": float(z.max()), "sea_pct": float(seaall.mean() * 100), "dx": dx, "dy": dy, "nx": NX, "ny": NY, "bbox": [W, S, E, N]}
iy, ix = np.unravel_index(np.argmin(z), z.shape); st["deep"] = [W + (ix + .5) * (E - W) / NX, N - (iy + .5) * (N - S) / NY, float(z.min())]
iy, ix = np.unravel_index(np.argmax(z), z.shape); st["high"] = [W + (ix + .5) * (E - W) / NX, N - (iy + .5) * (N - S) / NY, float(z.max())]
# bosphorus channel: deepest per row in strait part
z.astype("<f4").tofile("docs/data/z.f32"); seaall.astype(np.uint8).tofile("docs/data/sea.u8")
# contours
import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
xs = np.arange(NX) + .5; ys = np.arange(NY) + .5
lv = sorted(set(list(range(-100, 0, 10)) + list(range(25, int(z.max()) + 1, 25))))
cs = plt.contour(xs, ys, ndimage.gaussian_filter(z, 1.0), levels=lv)
C = []
for lvl, segs in zip(cs.levels, cs.allsegs):
    for s in segs:
        if len(s) < 6: continue
        C.append({"v": int(lvl), "p": np.round(s, 1).tolist()})
json.dump({"stats": st, "contours": C}, open("docs/data/meta.json", "w"), separators=(",", ":"))
with rasterio.open("docs/data/surface_42m.tif", "w", driver="GTiff", height=NY, width=NX, count=1, dtype="float32", crs="EPSG:4326", transform=T, compress="deflate") as d: d.write(z, 1)
print(json.dumps(st)); print("contours", len(C))
