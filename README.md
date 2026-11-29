# Above & Below: the two faces of sea level on the Bosphorus

**#30DayMapChallenge 2026 · Day 29 · Raster · Istanbul**
Live: https://barisparlatangiller.github.io/30DMC26-D29-Raster-Istanbul-Above-Below/

One surface from two rasters: land from **Copernicus DEM GLO-30** and the seabed from **GMRT v4.5**, resampled to ~42 m and shown as a 3D block. Lower the water level and the strait turns into the drowned river valley it is. Contours every 10 m below sea level, every 25 m above; layer toggles, water transparency and vertical exaggeration.

* Sea = GMRT below 0 m where GLO-30 is ~0 m (plus flat cells connected to it). GLO-30 is a surface model, so trees and buildings add height on land.
* `python3 pipeline/process.py <folder with the GeoTIFFs>` → `docs/data/` (z.f32, sea.u8, meta.json with contours, surface_42m.tif).
* Data: Copernicus DEM GLO-30 © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the EU and ESA · GMRT: Ryan et al. 2009, CC BY 4.0.

Map by Barış Parlatangiller.
