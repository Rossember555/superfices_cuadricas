/**
 * Toggle switch UI for surface visibility, wireframe and transparency.
 */
import config from '../core/config.js';
import { surfaceGroup } from '../core/scene.js';
import { generateQuadricMesh } from '../rendering/surface.js';

/**
 * Setup a toggle switch element.
 */
function setupToggle(toggleId, key, onToggle) {
    const el = document.getElementById(toggleId);
    const dot = document.getElementById(key + '-dot');
    const bg = document.getElementById(key + '-bg');

    el.addEventListener('click', () => {
        onToggle();
        const on = config[key === 'wireframe' ? 'wireframe' : key === 'transparent' ? 'transparent' : 'showSurface'];
        dot.style.transform = on ? 'translateX(16px)' : '';
        bg.style.background = on ? '#6366f1' : '';
    });
}

/**
 * Initialize all toggle switches.
 */
export function initToggles() {
    setupToggle('toggle-surface', 'surface', () => {
        config.showSurface = !config.showSurface;
        surfaceGroup.visible = config.showSurface;
    });

    setupToggle('toggle-wireframe', 'wireframe', () => {
        config.wireframe = !config.wireframe;
        generateQuadricMesh();
    });

    setupToggle('toggle-transparent', 'transparent', () => {
        config.transparent = !config.transparent;
        generateQuadricMesh();
    });
}
