/**
 * Offline El Salvador Topographic Vector Map Projection & Landmarks
 * Geographic bounding box:
 *   lng: -90.22 (West) -> -87.62 (East)
 *   lat:  14.52 (North) ->  13.06 (South)
 * Projected into SVG viewBox 0 0 600 360
 */

export const MAP_WIDTH = 600;
export const MAP_HEIGHT = 360;

const MIN_LNG = -90.22;
const MAX_LNG = -87.62;
const MAX_LAT = 14.52;
const MIN_LAT = 13.06;

export function projectCoord(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MIN_LNG) / (MAX_LNG - MIN_LNG)) * MAP_WIDTH;
  const y = ((MAX_LAT - lat) / (MAX_LAT - MIN_LAT)) * MAP_HEIGHT;
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10,
  };
}

function ringToPath(coords: [number, number][]): string {
  return (
    coords
      .map(([lat, lng], i) => {
        const { x, y } = projectCoord(lat, lng);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ') + ' Z'
  );
}

const COUNTRY_COORDS: [number, number][] = [
  [13.74, -90.13],
  [13.87, -90.06],
  [14.02, -89.96],
  [14.16, -89.84],
  [14.34, -89.64],
  [14.42, -89.36],
  [14.36, -89.14],
  [14.22, -88.90],
  [14.08, -88.74],
  [13.97, -88.50],
  [13.98, -88.18],
  [13.86, -87.88],
  [13.70, -87.72],
  [13.45, -87.77],
  [13.18, -87.90],
  [13.17, -88.16],
  [13.25, -88.48],
  [13.28, -88.80],
  [13.42, -89.06],
  [13.48, -89.32],
  [13.50, -89.48],
  [13.53, -89.70],
  [13.59, -89.84],
  [13.68, -90.00],
];

export const EL_SALVADOR_OUTLINE_PATH = ringToPath(COUNTRY_COORDS);

const HIGHLAND_CONTOUR_1: [number, number][] = [
  [13.88, -89.90],
  [14.06, -89.62],
  [14.02, -89.26],
  [13.86, -88.88],
  [13.74, -88.45],
  [13.52, -88.52],
  [13.62, -89.08],
  [13.64, -89.56],
  [13.74, -89.86],
];

export const HIGHLAND_CONTOUR_PATH = ringToPath(HIGHLAND_CONTOUR_1);

export const MAP_LAKES = [
  {
    id: 'coatepeque',
    name: 'Lake Coatepeque',
    path: ringToPath([
      [13.895, -89.565],
      [13.898, -89.525],
      [13.858, -89.514],
      [13.831, -89.546],
      [13.848, -89.580],
    ]),
    labelCoord: projectCoord(13.863, -89.548),
  },
  {
    id: 'ilopango',
    name: 'Lake Ilopango',
    path: ringToPath([
      [13.715, -89.095],
      [13.720, -89.015],
      [13.675, -88.995],
      [13.635, -89.042],
      [13.655, -89.105],
    ]),
    labelCoord: projectCoord(13.672, -89.054),
  },
  {
    id: 'suchitlan',
    name: 'Lake Suchitlán',
    path: ringToPath([
      [14.035, -89.145],
      [14.045, -89.035],
      [13.975, -88.965],
      [13.935, -89.035],
      [13.972, -89.120],
    ]),
    labelCoord: projectCoord(13.988, -89.055),
  },
];

export const MAP_VOLCANOES = [
  { id: 'santa-ana', name: 'Santa Ana Volcano', ...projectCoord(13.853, -89.630) },
  { id: 'izalco', name: 'Izalco', ...projectCoord(13.813, -89.633) },
  { id: 'san-salvador', name: 'El Boquerón', ...projectCoord(13.734, -89.294) },
  { id: 'san-vicente', name: 'Chinchontepec', ...projectCoord(13.595, -88.838) },
  { id: 'san-miguel', name: 'Chaparrastique', ...projectCoord(13.434, -88.269) },
];

export const MAP_WATERMARKS = [
  { label: 'Ruta de las Flores', ...projectCoord(13.94, -89.84), size: 7.5 },
  { label: 'San Salvador', ...projectCoord(13.76, -89.20), size: 8.5 },
  { label: 'Surf City · Pacific', ...projectCoord(13.28, -89.45), size: 8 },
  { label: 'Eastern El Salvador', ...projectCoord(13.58, -88.22), size: 7.5 },
];
