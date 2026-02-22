/**
 * Trace point computation for each axis plane intersection.
 */
import * as THREE from 'three';
import config from '../core/config.js';
import { TRACE_POINT_COUNT as N, AXES_SIZE } from '../core/constants.js';
import { implicitVal, marchImplicitCurve } from './implicit.js';
import { MARCHING_RESOLUTION } from '../core/constants.js';

/** Maximum bound for trace curves — matches visible axis range. */
const BOUND = AXES_SIZE;

/**
 * Returns true if a point is within the visible axis bounds.
 */
function inBounds(p) {
    return (
        Math.abs(p.x) <= BOUND + 0.1 &&
        Math.abs(p.y) <= BOUND + 0.1 &&
        Math.abs(p.z) <= BOUND + 0.1
    );
}

/**
 * Clip chains of points to the visible axis bounds.
 * Splits chains at out-of-bounds crossings to avoid drawing lines outside.
 */
function clipChains(chains) {
    const result = [];
    for (const chain of chains) {
        let current = [];
        for (const pt of chain) {
            if (inBounds(pt)) {
                current.push(pt);
            } else {
                if (current.length >= 2) result.push(current);
                current = [];
            }
        }
        if (current.length >= 2) result.push(current);
    }
    return result;
}

/**
 * Compute the trace search range based on surface type + center offset.
 * Uses surface-specific range for tight grid resolution, capped to AXES_SIZE.
 */
export function getTraceRange() {
    const { a, b, c, type, h: ch, k0: ck, l: cl } = config;
    const offset = Math.max(Math.abs(ch), Math.abs(ck), Math.abs(cl));
    let base;
    switch (type) {
        case 'ellipsoid':
            base = Math.max(a, b, c) * 1.3;
            break;
        case 'hyperboloid1':
        case 'hyperboloid2':
        case 'cone':
        case 'paraboloid_e':
        case 'paraboloid_h':
        case 'cylinder_e':
        case 'cylinder_h':
        case 'cylinder_p':
            base = BOUND;
            break;
        default:
            base = Math.max(a, b, c) * 1.3;
    }
    return Math.min(base + offset, BOUND);
}

/**
 * Compute trace points for the x=k plane.
 */
export function traceXPoints(k) {
    const R = getTraceRange();
    const { type, a, b, c, h: ch, k0: ck, l: cl } = config;
    const dk = k - ch;

    if (type === 'paraboloid_e') {
        const zMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const zl = -zMax + (2 * zMax * i) / N;
            const val = ck + (dk * dk) / (a * a) + (zl * zl) / (b * b);
            pts.push(new THREE.Vector3(k, val, cl + zl));
        }
        return clipChains([pts]);
    }
    if (type === 'paraboloid_h') {
        const zMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const zl = -zMax + (2 * zMax * i) / N;
            pts.push(
                new THREE.Vector3(
                    k,
                    ck + (dk * dk) / (a * a) - (zl * zl) / (b * b),
                    cl + zl
                )
            );
        }
        return clipChains([pts]);
    }
    if (type === 'cone') {
        const aa = a * a, bb = b * b, cc = c * c;
        const rhs = (dk * dk) / aa;
        if (Math.abs(dk) < 1e-6) {
            const tMax = BOUND;
            const line1 = [], line2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                const yVal = (c / b) * t;
                line1.push(new THREE.Vector3(k, ck + yVal, cl + t));
                line2.push(new THREE.Vector3(k, ck - yVal, cl + t));
            }
            return clipChains([line1, line2]);
        } else {
            const tMax = BOUND;
            const branch1 = [], branch2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                const inside = rhs + (t * t) / bb;
                if (inside < 0) continue;
                const yVal = c * Math.sqrt(inside);
                branch1.push(new THREE.Vector3(k, ck + yVal, cl + t));
                branch2.push(new THREE.Vector3(k, ck - yVal, cl + t));
            }
            const result = [];
            if (branch1.length >= 2) result.push(branch1);
            if (branch2.length >= 2) result.push(branch2);
            return clipChains(result);
        }
    }
    if (type === 'cylinder_p') {
        const zVal = cl + (dk * dk) / (4 * a);
        const tMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const t = -tMax + (2 * tMax * i) / N;
            pts.push(new THREE.Vector3(k, ck + t, zVal));
        }
        return clipChains([pts]);
    }

    return clipChains(
        marchImplicitCurve(
            (y, z) => implicitVal(k, y, z),
            R,
            R,
            MARCHING_RESOLUTION
        ).map((chain) => chain.map((p) => new THREE.Vector3(k, p.x, p.y)))
    );
}

/**
 * Compute trace points for the y=k plane (Three.js z-axis = math y-axis).
 */
export function traceYPoints(k) {
    const R = getTraceRange();
    const { type, a, b, c, h: ch, k0: ck, l: cl } = config;
    const dk = k - cl;

    if (type === 'paraboloid_e') {
        const xMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const xl = -xMax + (2 * xMax * i) / N;
            const val = ck + (xl * xl) / (a * a) + (dk * dk) / (b * b);
            pts.push(new THREE.Vector3(ch + xl, val, k));
        }
        return clipChains([pts]);
    }
    if (type === 'paraboloid_h') {
        const xMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const xl = -xMax + (2 * xMax * i) / N;
            pts.push(
                new THREE.Vector3(
                    ch + xl,
                    ck + (xl * xl) / (a * a) - (dk * dk) / (b * b),
                    k
                )
            );
        }
        return clipChains([pts]);
    }
    if (type === 'cone') {
        const aa = a * a, bb = b * b, cc = c * c;
        const rhs = (dk * dk) / bb;
        if (Math.abs(dk) < 1e-6) {
            const tMax = BOUND;
            const line1 = [], line2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                const yVal = (c / a) * t;
                line1.push(new THREE.Vector3(ch + t, ck + yVal, k));
                line2.push(new THREE.Vector3(ch + t, ck - yVal, k));
            }
            return clipChains([line1, line2]);
        } else {
            const tMax = BOUND;
            const branch1 = [], branch2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                const inside = rhs + (t * t) / aa;
                if (inside < 0) continue;
                const yVal = c * Math.sqrt(inside);
                branch1.push(new THREE.Vector3(ch + t, ck + yVal, k));
                branch2.push(new THREE.Vector3(ch + t, ck - yVal, k));
            }
            const result = [];
            if (branch1.length >= 2) result.push(branch1);
            if (branch2.length >= 2) result.push(branch2);
            return clipChains(result);
        }
    }
    if (type === 'cylinder_p') {
        const val = k - cl;
        if (val < 0) return [];
        const xOffset = Math.sqrt(4 * a * val);
        const tMax = BOUND;
        const line1 = [], line2 = [];
        for (let i = 0; i <= N; i++) {
            const t = -tMax + (2 * tMax * i) / N;
            line1.push(new THREE.Vector3(ch + xOffset, ck + t, k));
            line2.push(new THREE.Vector3(ch - xOffset, ck + t, k));
        }
        const result = [];
        if (Math.abs(xOffset) < 1e-6) {
            result.push(line1);
        } else {
            result.push(line1);
            result.push(line2);
        }
        return clipChains(result);
    }

    return clipChains(
        marchImplicitCurve(
            (y, x) => implicitVal(x, y, k),
            R,
            R,
            MARCHING_RESOLUTION
        ).map((chain) => chain.map((p) => new THREE.Vector3(p.y, p.x, k)))
    );
}

/**
 * Compute trace points for the z=k plane (Three.js y-axis = math z-axis).
 */
export function traceZPoints(k) {
    const R = getTraceRange();
    const { type, a, b, c, h: ch, k0: ck, l: cl } = config;
    const dk = k - ck;

    if (type === 'paraboloid_e') {
        if (dk < 0) return [];
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const theta = (2 * Math.PI * i) / N;
            const rx = a * Math.sqrt(Math.max(0, dk));
            const rz = b * Math.sqrt(Math.max(0, dk));
            pts.push(
                new THREE.Vector3(
                    ch + rx * Math.cos(theta),
                    k,
                    cl + rz * Math.sin(theta)
                )
            );
        }
        return clipChains([pts]);
    }
    if (type === 'paraboloid_h') {
        return clipChains(
            marchImplicitCurve(
                (x, z) => implicitVal(x, k, z),
                R,
                R,
                MARCHING_RESOLUTION
            ).map((chain) => chain.map((p) => new THREE.Vector3(p.x, k, p.y)))
        );
    }
    if (type === 'cone') {
        if (Math.abs(dk) < 1e-6) return [];
        const rx = a * Math.abs(dk) / c;
        const rz = b * Math.abs(dk) / c;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const theta = (2 * Math.PI * i) / N;
            pts.push(
                new THREE.Vector3(
                    ch + rx * Math.cos(theta),
                    k,
                    cl + rz * Math.sin(theta)
                )
            );
        }
        return clipChains([pts]);
    }
    if (type === 'cylinder_p') {
        const tMax = BOUND;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const Z = (tMax * i) / N;
            const xVal = Math.sqrt(4 * a * Z);
            pts.push(new THREE.Vector3(ch + xVal, k, cl + Z));
        }
        const pts2 = [];
        for (let i = N; i >= 0; i--) {
            const Z = (tMax * i) / N;
            const xVal = Math.sqrt(4 * a * Z);
            pts2.push(new THREE.Vector3(ch - xVal, k, cl + Z));
        }
        return clipChains([pts2.concat(pts)]);
    }

    return clipChains(
        marchImplicitCurve(
            (x, z) => implicitVal(x, k, z),
            R,
            R,
            MARCHING_RESOLUTION
        ).map((chain) => chain.map((p) => new THREE.Vector3(p.x, k, p.y)))
    );
}

