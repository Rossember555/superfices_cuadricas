/**
 * Application-wide constants: colors, defaults, ranges.
 */

export const TRACE_COLORS = {
    x: 0xff4466,
    y: 0x44aaff,
    z: 0x44ffaa,
};

export const SURFACE_TYPES = [
    { value: 'ellipsoid', label: 'Elipsoide' },
    { value: 'hyperboloid1', label: 'Hiperboloide de 1 hoja' },
    { value: 'hyperboloid2', label: 'Hiperboloide de 2 hojas' },
    { value: 'cone', label: 'Cono elíptico' },
    { value: 'paraboloid_e', label: 'Paraboloide elíptico' },
    { value: 'paraboloid_h', label: 'Paraboloide hiperbólico' },
    { value: 'cylinder_e', label: 'Cilindro elíptico' },
    { value: 'cylinder_h', label: 'Cilindro hiperbólico' },
    { value: 'cylinder_p', label: 'Cilindro parabólico' },
];

export const GRID_SIZE = 20;
export const GRID_DIVISIONS = 20;
export const GRID_COLOR_PRIMARY = 0x1e1b4b;
export const GRID_COLOR_SECONDARY = 0x0d0d18;
export const AXES_SIZE = 6;
export const PARAMETRIC_RESOLUTION = 100;
export const MARCHING_RESOLUTION = 500;
export const TRACE_POINT_COUNT = 600;
export const TUBE_RADIUS = 0.03;
export const GLOW_RADIUS = 0.015;
