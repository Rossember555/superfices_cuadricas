/**
 * Application entry point.
 * Imports all modules and kicks off the render loop.
 */
import './styles/main.css';
import 'katex/dist/katex.min.css';
import { createIcons, icons } from 'lucide';
import { animate } from './core/scene.js';
import { getEquation, renderEquation } from './math/equations.js';
import { generateQuadricMesh } from './rendering/surface.js';
import { initControls } from './ui/controls.js';
import { initToggles } from './ui/toggles.js';

// Initialize icons
createIcons({ icons });

// Render initial equation
const eqDisp = document.getElementById('equation-display');
renderEquation(getEquation(), eqDisp);

// Generate initial surface
generateQuadricMesh();

// Wire up all UI controls
initControls();
initToggles();

// Start animation loop
animate();
