/**
 * Application-wide constants: colors, defaults, ranges.
 */

/* ---- Axis / Trace Colors (match CSS tokens) ---- */
export const TRACE_COLORS = {
    x: 0xF43F5E,   // --axis-x  (red)
    y: 0x3B82F6,   // --axis-y  (blue)
    z: 0x22C55E,   // --axis-z  (green)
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

/* ---- Grid ---- */
export const GRID_SIZE = 20;
export const GRID_DIVISIONS = 20;
export const GRID_COLOR_PRIMARY = 0x1E2A44;     // --border-subtle
export const GRID_COLOR_SECONDARY = 0x0B1020;   // --bg-sidebar (very dark)
export const AXES_SIZE = 6;

/* ---- Geometry Resolutions ---- */
export const PARAMETRIC_RESOLUTION = 100;
export const MARCHING_RESOLUTION = 500;
export const TRACE_POINT_COUNT = 600;
export const TUBE_RADIUS = 0.03;
export const GLOW_RADIUS = 0.015;
