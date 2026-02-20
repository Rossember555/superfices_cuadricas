/**
 * Trace point computation for each axis plane intersection.
 */
import * as THREE from 'three';
import config from '../core/config.js';
import { TRACE_POINT_COUNT as N } from '../core/constants.js';
import { implicitVal, marchImplicitCurve } from './implicit.js';
import { MARCHING_RESOLUTION } from '../core/constants.js';

/**
 * Compute the trace search range based on surface type + center offset.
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
            base =
                Math.max(a * Math.cosh(3), b * Math.cosh(3), c * Math.sinh(3)) * 1.1;
            break;
        case 'hyperboloid2':
            base =
                Math.max(a * Math.sinh(3), b * Math.sinh(3), c * Math.cosh(3)) * 1.1;
            break;
        case 'cone':
            base = Math.max(a * 4, b * 4, c * 4) * 1.1;
            break;
        case 'paraboloid_e':
            base = Math.max(a * 4, b * 4, 16) * 1.1;
            break;
        case 'paraboloid_h':
            base = Math.max(4, a, b) * 5;
            break;
        case 'cylinder_e':
            base = Math.max(a, b, 5) * 1.5;
            break;
        case 'cylinder_h':
            base = Math.max(a * Math.cosh(3), b * Math.sinh(3), 5) * 1.1;
            break;
        case 'cylinder_p':
            base = Math.max(a * 4, 4, 5) * 1.5;
            break;
        default:
            base = Math.max(a, b, c) * 5;
    }
    return base + offset;
}

/**
 * Compute trace points for the x=k plane.
 * Cone: (dk²/a²) + z²/b² - y²/c² = 0 (math coords), with dk = k - h
 *   → z²/b² - y²/c² = -dk²/a²
 *   If dk=0: two lines y = ±(c/b)z
 *   If dk≠0: hyperbola
 */
export function traceXPoints(k) {
    const R = getTraceRange();
    const { type, a, b, c, h: ch, k0: ck, l: cl } = config;
    const dk = k - ch;

    if (type === 'paraboloid_e') {
        const zMax = b * 4;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const zl = -zMax + (2 * zMax * i) / N;
            const val = ck + (dk * dk) / (a * a) + (zl * zl) / (b * b);
            pts.push(new THREE.Vector3(k, val, cl + zl));
        }
        return [pts];
    }
    if (type === 'paraboloid_h') {
        const zMax = b * 4;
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
        return [pts];
    }
    // Cone: x=k → z²/b² - y²/c² = -dk²/a²
    // In Three.js: math-y → THREE.y (up), math-z → THREE.z
    // implicitVal maps: Three(x,y,z) → math X=x-h, Z=z-l, Y=y-k (THREE.y=math-z, THREE.z=math-y)
    // So trace x=k in the YZ plane (Three.js y and z axes):
    // We need F(k, threeY, threeZ) = 0
    if (type === 'cone') {
        const aa = a * a, bb = b * b, cc = c * c;
        const rhs = (dk * dk) / aa; // dk²/a²
        if (Math.abs(dk) < 1e-6) {
            // Two lines through origin: Y²/cc = Z²/bb → Y = ±(c/b)Z
            // In Three.js: threeY(=math-z)=±(c/b)*threeZ(=math-y)
            const tMax = R;
            const line1 = [], line2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                // t is threeZ (math-y), compute threeY (math-z)
                const yVal = (c / b) * t;
                line1.push(new THREE.Vector3(k, ck + yVal, cl + t));
                line2.push(new THREE.Vector3(k, ck - yVal, cl + t));
            }
            return [line1, line2];
        } else {
            // Hyperbola: Y²/cc - Z²/bb = rhs (when rhs > 0)
            // or Z²/bb - Y²/cc = -rhs (when rhs > 0, always)
            // rhs is always positive, so: Y²/cc = rhs + Z²/bb
            // Y = ±c*sqrt(rhs + Z²/bb) → ±c*sqrt(dk²/a² + Z²/bb)
            const tMax = R;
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
            return result;
        }
    }
    // Parabolic cylinder: x=k → dk² = 4a*(threeZ - cl)
    // → threeZ = cl + dk²/(4a), a horizontal line at constant z for all threeY
    if (type === 'cylinder_p') {
        const zVal = cl + (dk * dk) / (4 * a);
        const tMax = R;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const t = -tMax + (2 * tMax * i) / N;
            pts.push(new THREE.Vector3(k, ck + t, zVal));
        }
        return [pts];
    }

    return marchImplicitCurve(
        (y, z) => implicitVal(k, y, z),
        R,
        R,
        MARCHING_RESOLUTION
    ).map((chain) => chain.map((p) => new THREE.Vector3(k, p.x, p.y)));
}

/**
 * Compute trace points for the y=k plane (Three.js z-axis = math y-axis).
 * Cone: x²/a² + dk²/b² - Y²/c² = 0 (with dk = k - l)
 *   → x²/a² - Y²/c² = -dk²/b²
 *   If dk=0: two lines Y = ±(c/a)x
 *   If dk≠0: hyperbola
 */
export function traceYPoints(k) {
    const R = getTraceRange();
    const { type, a, b, c, h: ch, k0: ck, l: cl } = config;
    const dk = k - cl;

    if (type === 'paraboloid_e') {
        const xMax = a * 4;
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const xl = -xMax + (2 * xMax * i) / N;
            const val = ck + (xl * xl) / (a * a) + (dk * dk) / (b * b);
            pts.push(new THREE.Vector3(ch + xl, val, k));
        }
        return [pts];
    }
    if (type === 'paraboloid_h') {
        const xMax = a * 4;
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
        return [pts];
    }
    // Cone: y=k (Three.js z=k)
    // F: X²/a² + Z²/b² - Y²/c² = 0, with Z = threeZ - l = k - l = dk
    // → X²/a² - Y²/c² = -dk²/b²
    // X = threeX - h, Y = threeY - ck
    if (type === 'cone') {
        const aa = a * a, bb = b * b, cc = c * c;
        const rhs = (dk * dk) / bb;
        if (Math.abs(dk) < 1e-6) {
            // Two lines: Y = ±(c/a)X
            const tMax = R;
            const line1 = [], line2 = [];
            for (let i = 0; i <= N; i++) {
                const t = -tMax + (2 * tMax * i) / N;
                const yVal = (c / a) * t;
                line1.push(new THREE.Vector3(ch + t, ck + yVal, k));
                line2.push(new THREE.Vector3(ch + t, ck - yVal, k));
            }
            return [line1, line2];
        } else {
            // Y²/cc = rhs + X²/aa → Y = ±c*sqrt(dk²/b² + X²/a²)
            const tMax = R;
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
            return result;
        }
    }
    // Parabolic cylinder: y=k (threeZ=k) → X² = 4a*(k - cl)
    // Two vertical parallel lines or no solution
    if (type === 'cylinder_p') {
        const val = k - cl;
        if (val < 0) return []; // no real solution
        const xOffset = Math.sqrt(4 * a * val); // X = ±sqrt(4a*val)
        const tMax = R;
        const line1 = [], line2 = [];
        for (let i = 0; i <= N; i++) {
            const t = -tMax + (2 * tMax * i) / N;
            line1.push(new THREE.Vector3(ch + xOffset, ck + t, k));
            line2.push(new THREE.Vector3(ch - xOffset, ck + t, k));
        }
        const result = [];
        if (Math.abs(xOffset) < 1e-6) {
            // Single line at x=ch
            result.push(line1);
        } else {
            result.push(line1);
            result.push(line2);
        }
        return result;
    }

    return marchImplicitCurve(
        (y, x) => implicitVal(x, y, k),
        R,
        R,
        MARCHING_RESOLUTION
    ).map((chain) => chain.map((p) => new THREE.Vector3(p.y, p.x, k)));
}

/**
 * Compute trace points for the z=k plane (Three.js y-axis = math z-axis).
 * Cone: x²/a² + z²/b² - dk²/c² = 0 (with dk = k - ck, mathZ = threeY - ck)
 *   → x²/a² + z²/b² = dk²/c²
 *   If dk=0: single point (origin)
 *   If dk≠0: ellipse with semi-axes a*|dk|/c and b*|dk|/c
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
        return [pts];
    }
    if (type === 'paraboloid_h') {
        return marchImplicitCurve(
            (x, z) => implicitVal(x, k, z),
            R,
            R,
            MARCHING_RESOLUTION
        ).map((chain) => chain.map((p) => new THREE.Vector3(p.x, k, p.y)));
    }
    // Cone: z=k (Three.js y=k)
    // X²/a² + Z²/b² = dk²/c² → ellipse
    if (type === 'cone') {
        if (Math.abs(dk) < 1e-6) return []; // single point, skip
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
        return [pts];
    }
    // Parabolic cylinder: z=k (threeY=k) → X² = 4a*Z (doesn't depend on Y)
    // Parabola in the x-z plane
    if (type === 'cylinder_p') {
        const tMax = Math.max(a * 8, 8); // range for Z parameter
        const pts = [];
        for (let i = 0; i <= N; i++) {
            const Z = (tMax * i) / N; // Z ≥ 0 for the parabola
            const xVal = Math.sqrt(4 * a * Z);
            pts.push(new THREE.Vector3(ch + xVal, k, cl + Z));
        }
        // Build the other half (negative X) in reverse to form continuous curve
        const pts2 = [];
        for (let i = N; i >= 0; i--) {
            const Z = (tMax * i) / N;
            const xVal = Math.sqrt(4 * a * Z);
            pts2.push(new THREE.Vector3(ch - xVal, k, cl + Z));
        }
        // Connect: negative X branch (going up) + positive X branch (going down)
        // This creates one continuous U-shaped parabola
        return [pts2.concat(pts)];
    }

    return marchImplicitCurve(
        (x, z) => implicitVal(x, k, z),
        R,
        R,
        MARCHING_RESOLUTION
    ).map((chain) => chain.map((p) => new THREE.Vector3(p.x, k, p.y)));
}
