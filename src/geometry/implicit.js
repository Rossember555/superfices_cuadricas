/**
 * Implicit surface function and marching squares algorithm.
 */
import config from '../core/config.js';

/**
 * Evaluate the implicit quadric equation at world coordinates (x, y, z).
 * Returns a value where F(x,y,z) = 0 defines the surface.
 */
export function implicitVal(x, y, z) {
    const { a, b, c, type, h: ch, k0: ck, l: cl } = config;
    const aa = a * a;
    const bb = b * b;
    const cc = c * c;
    const X = x - ch;
    const Y = y - ck;
    const Z = z - cl;

    switch (type) {
        case 'ellipsoid':
            return (X * X) / aa + (Z * Z) / bb + (Y * Y) / cc - 1;
        case 'hyperboloid1':
            return (X * X) / aa + (Z * Z) / bb - (Y * Y) / cc - 1;
        case 'hyperboloid2':
            return -(X * X) / aa - (Z * Z) / bb + (Y * Y) / cc - 1;
        case 'cone':
            return (X * X) / aa + (Z * Z) / bb - (Y * Y) / cc;
        case 'paraboloid_e':
            return (X * X) / aa + (Z * Z) / bb - Y;
        case 'paraboloid_h':
            return (X * X) / aa - (Z * Z) / bb - Y;
        case 'cylinder_e':
            return (X * X) / aa + (Z * Z) / bb - 1;
        case 'cylinder_h':
            return (X * X) / aa - (Z * Z) / bb - 1;
        case 'cylinder_p':
            return X * X - 4 * a * Z;
        default:
            return 0;
    }
}

/**
 * Marching squares: extract the zero-level curve of fn(a, b)
 * in the rectangular domain [-rangeA, rangeA] x [-rangeB, rangeB].
 * Returns an array of chains, where each chain is an array of {x, y} points.
 */
export function marchImplicitCurve(fn, rangeA, rangeB, gridRes) {
    gridRes = Math.max(gridRes, 200);
    const step1 = (2 * rangeA) / gridRes;
    const step2 = (2 * rangeB) / gridRes;

    // Evaluate grid
    const vals = [];
    for (let i = 0; i <= gridRes; i++) {
        vals[i] = [];
        for (let j = 0; j <= gridRes; j++) {
            const a = -rangeA + i * step1;
            const b = -rangeB + j * step2;
            let v = fn(a, b);
            if (!isFinite(v)) v = 999;
            vals[i][j] = v;
        }
    }

    // Extract line segments
    const segPts = [];
    for (let i = 0; i < gridRes; i++) {
        for (let j = 0; j < gridRes; j++) {
            const a0 = -rangeA + i * step1;
            const b0 = -rangeB + j * step2;
            const v00 = vals[i][j];
            const v10 = vals[i + 1][j];
            const v11 = vals[i + 1][j + 1];
            const v01 = vals[i][j + 1];

            let idx = 0;
            if (v00 > 0) idx |= 1;
            if (v10 > 0) idx |= 2;
            if (v11 > 0) idx |= 4;
            if (v01 > 0) idx |= 8;
            if (idx === 0 || idx === 15) continue;

            const lerp = (v1, v2) =>
                Math.abs(v1 - v2) < 1e-10 ? 0.5 : -v1 / (v2 - v1);
            const pB = { x: a0 + lerp(v00, v10) * step1, y: b0 };
            const pR = { x: a0 + step1, y: b0 + lerp(v10, v11) * step2 };
            const pT = { x: a0 + lerp(v01, v11) * step1, y: b0 + step2 };
            const pL = { x: a0, y: b0 + lerp(v00, v01) * step2 };

            const et = {
                1: [[pB, pL]], 2: [[pB, pR]], 3: [[pL, pR]], 4: [[pR, pT]],
                5: [[pB, pR], [pL, pT]], 6: [[pB, pT]], 7: [[pL, pT]],
                8: [[pL, pT]], 9: [[pB, pT]], 10: [[pB, pL], [pR, pT]],
                11: [[pR, pT]], 12: [[pL, pR]], 13: [[pB, pR]], 14: [[pB, pL]],
            };
            if (et[idx]) {
                for (const s of et[idx]) {
                    segPts.push(s[0], s[1]);
                }
            }
        }
    }

    // Adaptive epsilon based on cell diagonal — generous for singularities
    const eps = Math.hypot(step1, step2) * 2.0;
    return chainPts(segPts, eps);
}

/**
 * Chain disconnected line segments into continuous polylines.
 */
export function chainPts(segPts, eps) {
    if (segPts.length < 2) return [];
    eps = eps || 0.1;

    const segs = [];
    for (let i = 0; i < segPts.length; i += 2) {
        segs.push({ a: segPts[i], b: segPts[i + 1], used: false });
    }

    const chains = [];
    const dist = (p1, p2) => Math.hypot(p1.x - p2.x, p1.y - p2.y);

    // Phase 1: Build initial chains
    for (let s = 0; s < segs.length; s++) {
        if (segs[s].used) continue;
        segs[s].used = true;
        const chain = [segs[s].a, segs[s].b];
        let changed = true;
        while (changed) {
            changed = false;
            for (let k = 0; k < segs.length; k++) {
                if (segs[k].used) continue;
                const l = chain[chain.length - 1];
                const f = chain[0];
                if (dist(l, segs[k].a) < eps) {
                    chain.push(segs[k].b);
                    segs[k].used = true;
                    changed = true;
                } else if (dist(l, segs[k].b) < eps) {
                    chain.push(segs[k].a);
                    segs[k].used = true;
                    changed = true;
                } else if (dist(f, segs[k].b) < eps) {
                    chain.unshift(segs[k].a);
                    segs[k].used = true;
                    changed = true;
                } else if (dist(f, segs[k].a) < eps) {
                    chain.unshift(segs[k].b);
                    segs[k].used = true;
                    changed = true;
                }
            }
        }
        if (chain.length >= 2) chains.push(chain);
    }

    // Phase 2: Multiple merge passes with increasing tolerance
    for (let pass = 0; pass < 3; pass++) {
        const mergeEps = eps * (3 + pass * 3);
        let merged = true;
        while (merged) {
            merged = false;
            for (let i = 0; i < chains.length; i++) {
                for (let j = i + 1; j < chains.length; j++) {
                    const ci = chains[i];
                    const cj = chains[j];
                    const iF = ci[0], iL = ci[ci.length - 1];
                    const jF = cj[0], jL = cj[cj.length - 1];
                    if (dist(iL, jF) < mergeEps) {
                        chains[i] = ci.concat(cj);
                        chains.splice(j, 1);
                        merged = true;
                        break;
                    }
                    if (dist(iL, jL) < mergeEps) {
                        chains[i] = ci.concat(cj.reverse());
                        chains.splice(j, 1);
                        merged = true;
                        break;
                    }
                    if (dist(iF, jL) < mergeEps) {
                        chains[i] = cj.concat(ci);
                        chains.splice(j, 1);
                        merged = true;
                        break;
                    }
                    if (dist(iF, jF) < mergeEps) {
                        chains[i] = cj.reverse().concat(ci);
                        chains.splice(j, 1);
                        merged = true;
                        break;
                    }
                }
                if (merged) break;
            }
        }
    }

    // Phase 3: Filter out tiny fragment chains (less than 4 points)
    return chains.filter(c => c.length >= 4);
}
