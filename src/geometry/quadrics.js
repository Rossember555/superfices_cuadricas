/**
 * Parametric generators for all 9 quadric surface types.
 * Returns arrays of THREE.BufferGeometry.
 */
import * as THREE from 'three';
import config from '../core/config.js';
import { PARAMETRIC_RESOLUTION as res, AXES_SIZE } from '../core/constants.js';

/** Maximum extent for parametric surfaces — matches visible axis range. */
const BOUND = AXES_SIZE;

/**
 * Generic parametric mesh builder.
 * @param {Function} fn - (u, v) => [x, y, z]
 * @param {number} uSegs
 * @param {number} vSegs
 * @returns {THREE.BufferGeometry}
 */
export function makeParametricMesh(fn, uSegs, vSegs) {
    const positions = [];
    const indices = [];
    for (let i = 0; i <= uSegs; i++) {
        for (let j = 0; j <= vSegs; j++) {
            const p = fn(i / uSegs, j / vSegs);
            if (!p.every(isFinite)) {
                positions.push(0, 0, 0);
            } else {
                positions.push(p[0], p[1], p[2]);
            }
        }
    }
    for (let i = 0; i < uSegs; i++) {
        for (let j = 0; j < vSegs; j++) {
            const a = i * (vSegs + 1) + j;
            const b = a + 1;
            const c = (i + 1) * (vSegs + 1) + j + 1;
            const d = (i + 1) * (vSegs + 1) + j;
            indices.push(a, b, d);
            indices.push(b, c, d);
        }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    return geo;
}

/**
 * Generate BufferGeometry array for the current quadric type.
 * @returns {THREE.BufferGeometry[]}
 */
export function generateQuadricGeometries() {
    const { a, b, c, type, h: ch, k0: ck, l: cl } = config;
    const meshes = [];

    if (type === 'ellipsoid') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const phi = v * Math.PI;
                return [
                    ch + a * Math.sin(phi) * Math.cos(theta),
                    ck + c * Math.cos(phi),
                    cl + b * Math.sin(phi) * Math.sin(theta),
                ];
            }, res, res)
        );
    } else if (type === 'hyperboloid1') {
        // Limit t so that c*sinh(t) ≤ BOUND
        const tMax = Math.asinh(BOUND / c);
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const t = (v - 0.5) * 2 * tMax;
                return [
                    ch + a * Math.cosh(t) * Math.cos(theta),
                    ck + c * Math.sinh(t),
                    cl + b * Math.cosh(t) * Math.sin(theta),
                ];
            }, res, res)
        );
    } else if (type === 'hyperboloid2') {
        // Limit t so that c*cosh(t) ≤ BOUND
        const tMax = Math.acosh(BOUND / c);
        for (const sign of [1, -1]) {
            meshes.push(
                makeParametricMesh((u, v) => {
                    const theta = u * Math.PI * 2;
                    const t = v * tMax;
                    return [
                        ch + a * Math.sinh(t) * Math.cos(theta),
                        ck + sign * c * Math.cosh(t),
                        cl + b * Math.sinh(t) * Math.sin(theta),
                    ];
                }, res, res / 2)
            );
        }
    } else if (type === 'cone') {
        // Limit t so that c*t ≤ BOUND
        const tMax = BOUND / c;
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const t = v * tMax;
                return [
                    ch + a * t * Math.cos(theta),
                    ck + c * t,
                    cl + b * t * Math.sin(theta),
                ];
            }, res, res / 2)
        );
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const t = v * tMax;
                return [
                    ch + a * t * Math.cos(theta),
                    ck - c * t,
                    cl + b * t * Math.sin(theta),
                ];
            }, res, res / 2)
        );
    } else if (type === 'paraboloid_e') {
        // Limit r so that z = r^2 ≤ BOUND
        const rMax = Math.sqrt(BOUND);
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const r = v * rMax;
                const x = a * r * Math.cos(theta);
                const y = b * r * Math.sin(theta);
                return [ch + x, ck + (x * x) / (a * a) + (y * y) / (b * b), cl + y];
            }, res, res / 2)
        );
    } else if (type === 'paraboloid_h') {
        // Limit x, y range to ±BOUND
        const range = BOUND;
        meshes.push(
            makeParametricMesh((u, v) => {
                const x = (u - 0.5) * 2 * range;
                const y = (v - 0.5) * 2 * range;
                return [ch + x, ck + (x * x) / (a * a) - (y * y) / (b * b), cl + y];
            }, res, res)
        );
    } else if (type === 'cylinder_e') {
        // Cylinder height bounded by ±BOUND
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const hh = (v - 0.5) * 2 * BOUND;
                return [ch + a * Math.cos(theta), ck + hh, cl + b * Math.sin(theta)];
            }, res, res / 2)
        );
    } else if (type === 'cylinder_h') {
        // Limit t so that a*cosh(t) ≤ BOUND, height ±BOUND
        const tMax = Math.acosh(BOUND / a);
        for (const sign of [1, -1]) {
            meshes.push(
                makeParametricMesh((u, v) => {
                    const t = (u - 0.5) * 2 * tMax;
                    const hh = (v - 0.5) * 2 * BOUND;
                    return [
                        ch + sign * a * Math.cosh(t),
                        ck + hh,
                        cl + b * Math.sinh(t),
                    ];
                }, res / 2, res / 2)
            );
        }
    } else if (type === 'cylinder_p') {
        // Limit x range to ±BOUND, height ±BOUND
        meshes.push(
            makeParametricMesh((u, v) => {
                const x = (u - 0.5) * 2 * BOUND;
                const hh = (v - 0.5) * 2 * BOUND;
                return [ch + x, ck + hh, cl + (x * x) / (4 * a)];
            }, res, res / 2)
        );
    }

    return meshes;
}
