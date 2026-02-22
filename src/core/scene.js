/**
 * Three.js scene setup: renderer, camera, controls, lights, grid, axes.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import katex from 'katex';
import {
    GRID_SIZE,
    GRID_DIVISIONS,
    GRID_COLOR_PRIMARY,
    GRID_COLOR_SECONDARY,
    AXES_SIZE,
} from './constants.js';

const container = document.getElementById('canvas-container');

// Scene
const scene = new THREE.Scene();
scene.background = new THREE.Color('#05070D');

// Camera
const camera = new THREE.PerspectiveCamera(
    50,
    container.clientWidth / container.clientHeight,
    0.1,
    1000
);
camera.position.set(8, 6, 8);

// Renderer
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(window.devicePixelRatio);
container.appendChild(renderer.domElement);

// CSS2D Renderer (for LaTeX labels)
const cssRenderer = new CSS2DRenderer();
cssRenderer.setSize(container.clientWidth, container.clientHeight);
cssRenderer.domElement.style.position = 'absolute';
cssRenderer.domElement.style.top = '0';
cssRenderer.domElement.style.left = '0';
cssRenderer.domElement.style.pointerEvents = 'none';
container.appendChild(cssRenderer.domElement);

// Controls
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.05;

// Lights — 3-point lighting
scene.add(new THREE.AmbientLight(0xffffff, 0.45));
const dl1 = new THREE.DirectionalLight(0xffffff, 0.7);
dl1.position.set(8, 12, 8);
scene.add(dl1);
const dl2 = new THREE.DirectionalLight(0x9991ff, 0.35);
dl2.position.set(-8, 8, -5);
scene.add(dl2);
const dl3 = new THREE.DirectionalLight(0xeef4ff, 0.25);
dl3.position.set(0, -5, 8);
scene.add(dl3);

// Grid & Full Axes
const grid = new THREE.GridHelper(
    GRID_SIZE,
    GRID_DIVISIONS,
    GRID_COLOR_PRIMARY,
    GRID_COLOR_SECONDARY
);
grid.material.opacity = 0.25;
grid.material.transparent = true;
scene.add(grid);

// Full axes (positive + negative) with LaTeX labels
function createFullAxes(size) {
    const axesGroup = new THREE.Group();
    const axisData = [
        { dir: new THREE.Vector3(1, 0, 0), color: 0xFB923C, label: 'x', negLabel: '-x' },
        { dir: new THREE.Vector3(0, 1, 0), color: 0x2DD4BF, label: 'z', negLabel: '-z' },
        { dir: new THREE.Vector3(0, 0, 1), color: 0x818CF8, label: 'y', negLabel: '-y' },
    ];

    for (const { dir, color, label, negLabel } of axisData) {
        // Line from -size to +size
        const points = [
            dir.clone().multiplyScalar(-size),
            dir.clone().multiplyScalar(size),
        ];
        const geo = new THREE.BufferGeometry().setFromPoints(points);
        const mat = new THREE.LineBasicMaterial({ color, linewidth: 2 });
        axesGroup.add(new THREE.Line(geo, mat));

        // Arrow tip (positive end)
        const arrowLen = 0.35;
        const arrowRad = 0.08;
        const coneGeo = new THREE.ConeGeometry(arrowRad, arrowLen, 12);
        const coneMat = new THREE.MeshBasicMaterial({ color });
        const cone = new THREE.Mesh(coneGeo, coneMat);
        const tipPos = dir.clone().multiplyScalar(size);
        cone.position.copy(tipPos);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
        axesGroup.add(cone);

        // Arrow tip (negative end)
        const coneNeg = new THREE.Mesh(coneGeo.clone(), coneMat.clone());
        const tipNeg = dir.clone().multiplyScalar(-size);
        coneNeg.position.copy(tipNeg);
        coneNeg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize().negate());
        axesGroup.add(coneNeg);

        // Positive label (LaTeX via CSS2D)
        const cssColor = `#${color.toString(16).padStart(6, '0')}`;
        const posLabel = makeLatexLabel(label, cssColor);
        posLabel.position.copy(dir.clone().multiplyScalar(size + 0.7));
        axesGroup.add(posLabel);

        // Negative label (LaTeX via CSS2D)
        const negLabelObj = makeLatexLabel(negLabel, cssColor);
        negLabelObj.position.copy(dir.clone().multiplyScalar(-size - 0.7));
        axesGroup.add(negLabelObj);
    }
    return axesGroup;
}

/**
 * Create a CSS2DObject with a KaTeX-rendered LaTeX label.
 */
function makeLatexLabel(latex, cssColor) {
    const div = document.createElement('div');
    div.style.pointerEvents = 'none';
    div.style.userSelect = 'none';
    div.style.textShadow = `0 0 8px ${cssColor}44, 0 0 16px ${cssColor}22`;

    katex.render(latex, div, {
        throwOnError: false,
        displayMode: false,
    });

    // Style the KaTeX output
    div.style.fontSize = '18px';
    div.style.color = cssColor;
    div.style.fontWeight = '600';
    // Override KaTeX internal colors to match axis color
    div.querySelectorAll('.katex, .katex-html, .base, .mord').forEach(el => {
        el.style.color = cssColor;
    });

    const obj = new CSS2DObject(div);
    obj.layers.set(0);
    return obj;
}

scene.add(createFullAxes(AXES_SIZE));

// Groups for surfaces and traces
const surfaceGroup = new THREE.Group();
scene.add(surfaceGroup);
const traceGroup = new THREE.Group();
scene.add(traceGroup);

// Resize handler
window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
    cssRenderer.setSize(container.clientWidth, container.clientHeight);
});

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
    cssRenderer.render(scene, camera);
}

export { scene, camera, renderer, controls, surfaceGroup, traceGroup, animate };
