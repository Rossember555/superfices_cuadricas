/**
 * UI controls: sliders, selects, and trace checkbox wiring.
 */
import config from '../core/config.js';
import { getEquation, renderEquation } from '../math/equations.js';
import { generateQuadricMesh, updateTraces } from '../rendering/surface.js';

const eqDisp = document.getElementById('equation-display');

/**
 * Initialize all UI event listeners.
 */
export function initControls() {
    // Surface type selector
    const sel = document.getElementById('quadric-select');
    sel.addEventListener('change', () => {
        config.type = sel.value;
        renderEquation(getEquation(), eqDisp);
        generateQuadricMesh();
    });

    // Shape parameters a, b, c
    ['a', 'b', 'c'].forEach((p) => {
        const sl = document.getElementById(`param-${p}`);
        const vl = document.getElementById(`val-${p}`);
        sl.addEventListener('input', () => {
            config[p] = parseFloat(sl.value);
            vl.textContent = config[p].toFixed(1);
            renderEquation(getEquation(), eqDisp);
            generateQuadricMesh();
        });
    });

    // Center parameters h, k, l
    [
        ['center-h', 'h', 'val-h'],
        ['center-k', 'k0', 'val-k'],
        ['center-l', 'l', 'val-l'],
    ].forEach(([sliderId, key, valId]) => {
        const sl = document.getElementById(sliderId);
        const vl = document.getElementById(valId);
        sl.addEventListener('input', () => {
            config[key] = parseFloat(sl.value);
            vl.textContent = config[key].toFixed(1);
            renderEquation(getEquation(), eqDisp);
            generateQuadricMesh();
        });
    });

    // Trace axis checkboxes and sliders
    ['x', 'y', 'z'].forEach((axis) => {
        const ch = document.getElementById(`trace-${axis}-check`);
        const sl = document.getElementById(`trace-${axis}-slider`);
        const vl = document.getElementById(`trace-${axis}-val`);
        const info = document.getElementById(`trace-${axis}-info`);

        ch.addEventListener('change', () => {
            config.traces[axis].on = ch.checked;
            if (!ch.checked) info.classList.add('hidden');
            updateTraces();
        });
        sl.addEventListener('input', () => {
            config.traces[axis].k = parseFloat(sl.value);
            vl.textContent = config.traces[axis].k.toFixed(1);
            if (config.traces[axis].on) updateTraces();
        });
    });
}
