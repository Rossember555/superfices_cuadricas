/**
 * Application entry point.
 * Imports all modules and kicks off the render loop.
 */
import './styles/main.css';
import 'katex/dist/katex.min.css';
import katex from 'katex';
import { createIcons, icons } from 'lucide';
import { animate } from './core/scene.js';
import { getEquation, renderEquation } from './math/equations.js';
import { generateQuadricMesh } from './rendering/surface.js';
import { initControls } from './ui/controls.js';
import { initToggles } from './ui/toggles.js';

// Initialize icons
createIcons({ icons });

// Render all inline LaTeX labels (data-latex attributes)
document.querySelectorAll('[data-latex]').forEach((el) => {
    const latex = el.getAttribute('data-latex');
    try {
        katex.render(latex, el, { throwOnError: false, displayMode: false });
    } catch (e) {
        el.textContent = latex;
    }
    // Inherit color from parent if the element has a text-color class
    const color = window.getComputedStyle(el).color;
    el.querySelectorAll('.katex, .katex-html, .base, .mord, .mrel').forEach((k) => {
        k.style.color = color;
    });
});

// Render initial equation
const eqDisp = document.getElementById('equation-display');
renderEquation(getEquation(), eqDisp);

// Generate initial surface
generateQuadricMesh();

// Wire up all UI controls
initControls();
initToggles();

// -- Mobile sidebar toggle --
const sidebarToggle = document.getElementById('sidebar-toggle');
const sidebar = document.querySelector('.sidebar');
if (sidebarToggle && sidebar) {
    sidebarToggle.addEventListener('click', () => {
        sidebar.classList.toggle('open');
        // Trigger resize so canvas recalculates
        window.dispatchEvent(new Event('resize'));
    });
    // Close sidebar when tapping on canvas area
    document.getElementById('canvas-container').addEventListener('click', () => {
        if (sidebar.classList.contains('open')) {
            sidebar.classList.remove('open');
            window.dispatchEvent(new Event('resize'));
        }
    });
}

// Start animation loop
animate();
