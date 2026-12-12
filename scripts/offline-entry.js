/* Vendor bundle for the OFFLINE map (native app only).
   Bundled by scripts/sync-web.js (esbuild) into www/assets/vendor/offline.js
   and loaded only in the native bundle. Exposes the PMTiles protocol/PMTiles
   classes and the Protomaps basemaps style builder on window.CNRL_OFFLINE;
   index.html uses them only when present, so the GitHub Pages web version
   (which never loads this file) is completely unaffected. */
import { Protocol, PMTiles } from 'pmtiles';
import { layers, namedFlavor } from '@protomaps/basemaps';

window.CNRL_OFFLINE = { Protocol, PMTiles, basemapsLayers: layers, namedFlavor };
