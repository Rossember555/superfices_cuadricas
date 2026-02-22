/**
 * Surface mesh creation and trace rendering orchestration.
 */
import * as THREE from 'three';
import config from '../core/config.js';
import { TRACE_COLORS } from '../core/constants.js';
import { surfaceGroup, traceGroup } from '../core/scene.js';
import { generateQuadricGeometries } from '../geometry/quadrics.js';
import { traceXPoints, traceYPoints, traceZPoints, getTraceRange } from '../geometry/traces.js';
import { createTracePlane } from './tracePlane.js';
import { createTube, createGlow } from './smoothing.js';
import { getTraceType, renderEquation } from '../math/equations.js';

/**
 * Recursively dispose of all children in a Group.
 */
export function clearGroup(g) {
    while (g.children.length) {
        const c = g.children[0];
        if (c.children) {
            while (c.children.length) {
                const cc = c.children[0];
                if (cc.geometry) cc.geometry.dispose();
                if (cc.material) {
                    if (Array.isArray(cc.material)) cc.material.forEach((m) => m.dispose());
                    else cc.material.dispose();
                }
                c.remove(cc);
            }
        }
        if (c.geometry) c.geometry.dispose();
        if (c.material) {
            if (Array.isArray(c.material)) c.material.forEach((m) => m.dispose());
            else c.material.dispose();
        }
        g.remove(c);
    }
}

/**
 * Generate the full surface mesh with vertex colors and materials.
 */
export function generateQuadricMesh() {
    clearGroup(surfaceGroup);
    const geometries = generateQuadricGeometries();

    for (const geo of geometries) {
        geo.computeVertexNormals();

        // Color by height — 3-stop gradient
        const colorTop = new THREE.Color('#93C5FD'); // light periwinkle
        const colorMid = new THREE.Color('#60A5FA'); // medium blue
        const colorBot = new THREE.Color('#6366F1'); // indigo-violet

        const pos = geo.attributes.position;
        const colors = new Float32Array(pos.count * 3);
        let minY = Infinity;
        let maxY = -Infinity;
        for (let i = 0; i < pos.count; i++) {
            const y = pos.getY(i);
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        }
        const rangeY = maxY - minY || 1;
        const col = new THREE.Color();
        for (let i = 0; i < pos.count; i++) {
            const n = (pos.getY(i) - minY) / rangeY; // 0 = bottom, 1 = top
            if (n < 0.5) {
                col.lerpColors(colorBot, colorMid, n * 2);
            } else {
                col.lerpColors(colorMid, colorTop, (n - 0.5) * 2);
            }
            colors[i * 3] = col.r;
            colors[i * 3 + 1] = col.g;
            colors[i * 3 + 2] = col.b;
        }
        geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

        const mat = new THREE.MeshPhysicalMaterial({
            vertexColors: true,
            side: THREE.DoubleSide,
            wireframe: config.wireframe,
            roughness: 0.3,
            metalness: 0.05,
            clearcoat: 0.15,
            clearcoatRoughness: 0.4,
            transparent: config.transparent,
            opacity: config.transparent ? 0.4 : 1.0,
            depthWrite: !config.transparent,
        });
        surfaceGroup.add(new THREE.Mesh(geo, mat));
    }
    updateTraces();
}

/**
 * Update all active trace visualizations.
 */
export function updateTraces() {
    clearGroup(traceGroup);
    const S = getTraceRange() * 2;

    ['x', 'y', 'z'].forEach((axis) => {
        if (!config.traces[axis].on) return;
        const k = config.traces[axis].k;

        // Cutting plane
        let pos, rot;
        if (axis === 'x') {
            pos = new THREE.Vector3(k, 0, 0);
            rot = { y: Math.PI / 2 };
        } else if (axis === 'y') {
            pos = new THREE.Vector3(0, 0, k);
            rot = null;
        } else {
            pos = new THREE.Vector3(0, k, 0);
            rot = { x: -Math.PI / 2 };
        }
        traceGroup.add(createTracePlane(TRACE_COLORS[axis], S, S, pos, rot));

        // Compute & render trace curves
        const chains =
            axis === 'x'
                ? traceXPoints(k)
                : axis === 'y'
                    ? traceYPoints(k)
                    : traceZPoints(k);
        for (const pts of chains) {
            if (pts.length < 2) continue;
            const tube = createTube(pts, TRACE_COLORS[axis]);
            if (tube) traceGroup.add(tube);
            const glow = createGlow(pts, TRACE_COLORS[axis]);
            if (glow) traceGroup.add(glow);
        }

        // Update info label
        const info = document.getElementById(`trace-${axis}-info`);
        const latex = getTraceType(axis, k);
        renderEquation(latex, info, false);
        info.classList.remove('hidden');
    });
}
