# CNRL Navigation

An online vehicle navigation prototype for the area covered by the CNRL MAP database.

## Current prototype

- MapLibre GL JS map interface.
- 487 locations from the CNRL MAP database (names and coordinates).
- Location search and destination selection.
- Browser GPS positioning.
- Online driving routes powered by OSRM.
- GitHub Pages hosting.

## Current limitations

This is an early online prototype, not a complete navigation system. OpenStreetMap road data may not include private roads, winter roads, or access roads to CNRL locations. If a route cannot be generated, that does not mean the physical road does not exist. A verified road network is required.

Full offline functionality has not been implemented yet. Planned next steps include offline map data, road data, offline search and routing, PWA caching, and testing on mobile devices.

## Deployment

Website: https://maksjoy.github.io/imagefinder/

GitHub Actions publishes the contents of the `main` branch to GitHub Pages.
