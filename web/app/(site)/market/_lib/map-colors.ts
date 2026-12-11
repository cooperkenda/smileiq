/**
 * Every literal colour on the market map lives in this file.
 *
 * These are DATA colours, not UI chrome: the choropleth ramps encode a value,
 * and the marks are painted on Leaflet's canvas, which takes colour strings
 * and cannot read CSS variables. They are fixed rather than themed because
 * the basemap under them is always light. Chrome around the map (legend
 * panel, pins, tooltips, tables) uses the design tokens as everywhere else.
 */

/**
 * Supply relative to the market average has a meaningful midpoint, so it is
 * a diverging ramp: warm for fewer clinics than average, cool for more, and
 * a neutral gray at "about average" so the middle recedes into the basemap.
 */
export const DIVERGING_RAMP = [
  '#c9373a',
  '#f0a3a0',
  '#dcdcdc',
  '#84b9f3',
  '#1b64be',
] as const;

/** Magnitudes get one hue, light to dark. */
export const SEQUENTIAL_RAMP = [
  '#cce3fd',
  '#9dc8f7',
  '#519ced',
  '#2370cd',
  '#0e3d7e',
] as const;

/** Clinic dots, practice rings and the hovered area's outline. */
export const MARK_INK = '#191919';

/** The ring that separates a mark from the fill under it. */
export const MARK_SURFACE = '#ffffff';

/** Outline of an area drawn without a fill. */
export const AREA_OUTLINE = '#c2c2c2';
