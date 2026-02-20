/**
 * Global application configuration (reactive state).
 * All modules import this shared object.
 */
const config = {
  type: 'ellipsoid',
  showSurface: true,
  a: 2,
  b: 2,
  c: 3,
  h: 0,
  k0: 0,
  l: 0,
  wireframe: false,
  transparent: false,
  traces: {
    x: { on: false, k: 0 },
    y: { on: false, k: 0 },
    z: { on: false, k: 0 },
  },
};

export default config;
