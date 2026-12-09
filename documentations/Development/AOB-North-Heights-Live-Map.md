# North Heights live map preview

The gameplay view keeps action buttons, the mini-map and pause. Open the map to see location, movement speed, the camera's estimated view, nearby pedestrians and moving vehicles. Vehicle, clock and development controls are available from the expanded map. Lift or camera status appears there instead of as an overlaid status banner.

- The white marker follows the physical player, including a boarded car. The view sector follows the current camera; moving the detached Machine camera does not relocate the player.
- The dashed ring marks the 96 m map range. A sampled sector uses the current camera direction and viewport width, stopping at static building bounds. A marker in the estimate passes field-of-view and building bounds checks. This is not rendered-pixel visibility: terrain, trees, moving blockers, interior walls, weather and loading of individual meshes can differ.
- Markers follow the existing ambient simulators. Pedestrians indoors and the car currently occupied by the player have no separate marker. District totals count simulated agents; they are not the number of models on screen.
- The live-map route restores ambient cars and pedestrians only. Optional story flags are unchanged. The renderer and simulator use their existing populations and update logic. Map telemetry reuses the district location update cadence; it does not create another render loop or simulation.

## Verification

Open `/north-heights-preview` in the preview. Pan and turn while standing still, walk, board a car, and open the full map. Check that the two camera/player indicators separate in Machine mode, that objects behind nearby buildings are not shown as in the estimated view, and that the readouts are not drawn outside the map. Check portrait, narrow landscape, and desktop layouts; verify that pinch, pan, zoom, Escape and the close control work. Compare performance only with builds using the same ambient population.
