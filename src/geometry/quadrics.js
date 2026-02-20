/**
 * Parametric generators for all 9 quadric surface types.
 * Returns arrays of THREE.BufferGeometry.
 */
import * as THREE from 'three';
import config from '../core/config.js';
import { PARAMETRIC_RESOLUTION as res } from '../core/constants.js';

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
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const t = (v - 0.5) * 6;
                return [
                    ch + a * Math.cosh(t) * Math.cos(theta),
                    ck + c * Math.sinh(t),
                    cl + b * Math.cosh(t) * Math.sin(theta),
                ];
            }, res, res)
        );
    } else if (type === 'hyperboloid2') {
        for (const sign of [1, -1]) {
            meshes.push(
                makeParametricMesh((u, v) => {
                    const theta = u * Math.PI * 2;
                    const t = v * 3;
                    return [
                        ch + a * Math.sinh(t) * Math.cos(theta),
                        ck + sign * c * Math.cosh(t),
                        cl + b * Math.sinh(t) * Math.sin(theta),
                    ];
                }, res, res / 2)
            );
        }
    } else if (type === 'cone') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const t = v * 4;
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
                const t = v * 4;
                return [
                    ch + a * t * Math.cos(theta),
                    ck - c * t,
                    cl + b * t * Math.sin(theta),
                ];
            }, res, res / 2)
        );
    } else if (type === 'paraboloid_e') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const r = v * 4;
                const x = a * r * Math.cos(theta);
                const y = b * r * Math.sin(theta);
                return [ch + x, ck + (x * x) / (a * a) + (y * y) / (b * b), cl + y];
            }, res, res / 2)
        );
    } else if (type === 'paraboloid_h') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const x = (u - 0.5) * 8;
                const y = (v - 0.5) * 8;
                return [ch + x, ck + (x * x) / (a * a) - (y * y) / (b * b), cl + y];
            }, res, res)
        );
    } else if (type === 'cylinder_e') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const theta = u * Math.PI * 2;
                const hh = (v - 0.5) * 10;
                return [ch + a * Math.cos(theta), ck + hh, cl + b * Math.sin(theta)];
            }, res, res / 2)
        );
    } else if (type === 'cylinder_h') {
        for (const sign of [1, -1]) {
            meshes.push(
                makeParametricMesh((u, v) => {
                    const t = (u - 0.5) * 6;
                    const hh = (v - 0.5) * 10;
                    return [
                        ch + sign * a * Math.cosh(t),
                        ck + hh,
                        cl + b * Math.sinh(t),
                    ];
                }, res / 2, res / 2)
            );
        }
    } else if (type === 'cylinder_p') {
        meshes.push(
            makeParametricMesh((u, v) => {
                const x = (u - 0.5) * 8;
                const hh = (v - 0.5) * 10;
                return [ch + x, ck + hh, cl + (x * x) / (4 * a)];
            }, res, res / 2)
        );
    }

    return meshes;
}
