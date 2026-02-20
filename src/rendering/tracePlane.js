/**
 * Trace plane creation: semi-transparent cutting planes with grid.
 */
import * as THREE from 'three';

/**
 * Create a trace cutting plane with a border and internal grid lines.
 * @param {number} color - hex color
 * @param {number} sizeX - plane width
 * @param {number} sizeY - plane height
 * @param {THREE.Vector3} position - world position
 * @param {Object} [rotation] - {x, y, z} rotation in radians
 * @returns {THREE.Group}
 */
export function createTracePlane(color, sizeX, sizeY, position, rotation) {
    const g = new THREE.Group();

    // Plane fill
    const pg = new THREE.PlaneGeometry(sizeX, sizeY);
    g.add(
        new THREE.Mesh(
            pg,
            new THREE.MeshBasicMaterial({
                color,
                transparent: true,
                opacity: 0.08,
                side: THREE.DoubleSide,
                depthWrite: false,
            })
        )
    );

    // Border
    const edgeMat = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.35,
    });
    g.add(new THREE.LineSegments(new THREE.EdgesGeometry(pg), edgeMat));

    // Grid lines
    const gridN = 10;
    const halfX = sizeX / 2;
    const halfY = sizeY / 2;
    const gPts = [];
    for (let i = 0; i <= gridN; i++) {
        const px = -halfX + (i * sizeX) / gridN;
        const py = -halfY + (i * sizeY) / gridN;
        gPts.push(
            new THREE.Vector3(-halfX, py, 0),
            new THREE.Vector3(halfX, py, 0)
        );
        gPts.push(
            new THREE.Vector3(px, -halfY, 0),
            new THREE.Vector3(px, halfY, 0)
        );
    }
    g.add(
        new THREE.LineSegments(
            new THREE.BufferGeometry().setFromPoints(gPts),
            new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.04 })
        )
    );

    if (rotation) g.rotation.set(rotation.x || 0, rotation.y || 0, rotation.z || 0);
    g.position.copy(position);
    return g;
}
