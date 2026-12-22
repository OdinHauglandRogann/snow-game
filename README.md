# Nordic winter-maintenance truck

A standalone Three.js studio viewer for a Norwegian-inspired 6×6 heavy winter-maintenance truck with a detailed cab, chassis, six wheels, drivetrain, and hydraulic V-plough.

## Truck views

| Three-quarter | Side | Rear |
|---|---|---|
| ![Truck from the front three-quarter angle](public/images/truck-three-quarter.png) | ![Truck side profile](public/images/truck-side.png) | ![Truck rear view](public/images/truck-rear.png) |

## Run locally

```sh
npm install
npm run dev
```

Drag to orbit, scroll to zoom, or use the camera presets. Create a production build with `npm run build`.

The vehicle is assembled from modular procedural BufferGeometry and Three.js meshes. No game systems, terrain, or driving simulation are included.