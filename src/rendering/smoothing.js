/**
 * Curve smoothing and tube mesh creation utilities.
 */
import * as THREE from 'three';
import { TUBE_RADIUS, GLOW_RADIUS } from '../core/constants.js';

/**
 * Remove near-duplicate points and apply Laplacian smoothing.
 */
export function smoothPoints(points, minDist) {
    if (points.length < 2) return points;

    // Remove near-duplicates
    const deduped = [points[0]];
    for (let i = 1; i < points.length; i++) {
        if (points[i].distanceTo(deduped[deduped.length - 1]) > minDist) {
            deduped.push(points[i]);
        }
    }
    if (deduped.length < 2) return deduped;

    // Laplacian smoothing (4 passes, keep endpoints fixed)
    for (let pass = 0; pass < 4; pass++) {
        const smoothed = [deduped[0].clone()];
        for (let i = 1; i < deduped.length - 1; i++) {
            smoothed.push(
                new THREE.Vector3(
                    deduped[i - 1].x * 0.25 + deduped[i].x * 0.5 + deduped[i + 1].x * 0.25,
                    deduped[i - 1].y * 0.25 + deduped[i].y * 0.5 + deduped[i + 1].y * 0.25,
                    deduped[i - 1].z * 0.25 + deduped[i].z * 0.5 + deduped[i + 1].z * 0.25
                )
            );
        }
        smoothed.push(deduped[deduped.length - 1].clone());
        for (let i = 0; i < deduped.length; i++) deduped[i] = smoothed[i];
    }
    return deduped;
}

/**
 * Detect if a set of points forms a closed loop
 * (first and last points are within closureThreshold of each other).
 */
function isClosed(points, closureThreshold) {
    if (points.length < 4) return false;
    const first = points[0];
    const last = points[points.length - 1];
    return first.distanceTo(last) < closureThreshold;
}

/**
 * Create a tube mesh from an array of THREE.Vector3 points.
 */
export function createTube(points, color) {
    if (points.length < 2) return null;
    const pts = smoothPoints(points, 0.005);
    if (pts.length < 2) return null;

    // Detect closure: if the endpoints are close, make the curve closed
    // Use a generous threshold based on the total curve extent
    const bbox = new THREE.Box3().setFromPoints(pts);
    const extent = bbox.getSize(new THREE.Vector3()).length();
    const closureThresh = extent * 0.15; // 15% of total extent
    const closed = isClosed(pts, closureThresh);

    // If closed, remove the duplicate last point (CatmullRom handles closure)
    const curvePts = closed ? pts.slice(0, -1) : pts;
    if (curvePts.length < 2) return null;

    const curve = new THREE.CatmullRomCurve3(curvePts, closed, 'centripetal', 0.5);
    const tubularSegments = Math.max(curvePts.length * 4, 128);
    const geo = new THREE.TubeGeometry(
        curve,
        Math.min(tubularSegments, 1000),
        TUBE_RADIUS,
        8,
        closed
    );
    const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.7,
        roughness: 0.2,
        metalness: 0.3,
    });
    return new THREE.Mesh(geo, mat);
}

/**
 * Create a glow tube (thinner, transparent) from smoothed points.
 */
export function createGlow(points, color) {
    const smoothed = smoothPoints(points, 0.005);
    if (smoothed.length < 2) return null;

    const bbox = new THREE.Box3().setFromPoints(smoothed);
    const extent = bbox.getSize(new THREE.Vector3()).length();
    const closureThresh = extent * 0.08;
    const closed = isClosed(smoothed, closureThresh);

    const curvePts = closed ? smoothed.slice(0, -1) : smoothed;
    if (curvePts.length < 2) return null;

    const curve = new THREE.CatmullRomCurve3(curvePts, closed, 'centripetal', 0.5);
    const glowSegs = Math.max(curvePts.length * 4, 128);
    const geo = new THREE.TubeGeometry(
        curve,
        Math.min(glowSegs, 1000),
        GLOW_RADIUS,
        6,
        closed
    );
    const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.6,
    });
    return new THREE.Mesh(geo, mat);
}
