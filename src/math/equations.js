/**
 * LaTeX equation generation and rendering with KaTeX.
 */
import katex from 'katex';
import config from '../core/config.js';

/**
 * Get the current quadric equation as LaTeX, with center translation.
 */
export function getEquation() {
    const { type, h: ch, k0: ck, l: cl } = config;
    const xVar =
        ch === 0
            ? 'x'
            : ch > 0
                ? `(x-${ch.toFixed(1)})`
                : `(x+${Math.abs(ch).toFixed(1)})`;
    const yVar =
        cl === 0
            ? 'y'
            : cl > 0
                ? `(y-${cl.toFixed(1)})`
                : `(y+${Math.abs(cl).toFixed(1)})`;
    const zVar =
        ck === 0
            ? 'z'
            : ck > 0
                ? `(z-${ck.toFixed(1)})`
                : `(z+${Math.abs(ck).toFixed(1)})`;

    switch (type) {
        case 'ellipsoid':
            return `\\dfrac{${xVar}^2}{a^2} + \\dfrac{${yVar}^2}{b^2} + \\dfrac{${zVar}^2}{c^2} = 1`;
        case 'hyperboloid1':
            return `\\dfrac{${xVar}^2}{a^2} + \\dfrac{${yVar}^2}{b^2} - \\dfrac{${zVar}^2}{c^2} = 1`;
        case 'hyperboloid2':
            return `-\\dfrac{${xVar}^2}{a^2} - \\dfrac{${yVar}^2}{b^2} + \\dfrac{${zVar}^2}{c^2} = 1`;
        case 'cone':
            return `\\dfrac{${xVar}^2}{a^2} + \\dfrac{${yVar}^2}{b^2} - \\dfrac{${zVar}^2}{c^2} = 0`;
        case 'paraboloid_e':
            return `${zVar} = \\dfrac{${xVar}^2}{a^2} + \\dfrac{${yVar}^2}{b^2}`;
        case 'paraboloid_h':
            return `${zVar} = \\dfrac{${xVar}^2}{a^2} - \\dfrac{${yVar}^2}{b^2}`;
        case 'cylinder_e':
            return `\\dfrac{${xVar}^2}{a^2} + \\dfrac{${yVar}^2}{b^2} = 1`;
        case 'cylinder_h':
            return `\\dfrac{${xVar}^2}{a^2} - \\dfrac{${yVar}^2}{b^2} = 1`;
        case 'cylinder_p':
            return `${xVar}^2 = 4a${yVar}`;
        default:
            return '';
    }
}

/**
 * Get the trace curve type description as LaTeX.
 */
export function getTraceType(axis, k) {
    const { type, a, b, c } = config;
    const aa = a * a;
    const bb = b * b;
    const cc = c * c;
    const kk = k * k;
    const f = (v) => (Number.isInteger(v) ? v.toString() : v.toFixed(2));

    if (type === 'ellipsoid') {
        if (axis === 'z') {
            const r = 1 - kk / cc;
            return r > 0
                ? `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = ${f(r)}`
                : '\\text{Vacío}';
        }
        if (axis === 'x') {
            const r = 1 - kk / aa;
            return r > 0
                ? `\\text{Elipse: } \\dfrac{y^2}{${f(bb)}} + \\dfrac{z^2}{${f(cc)}} = ${f(r)}`
                : '\\text{Vacío}';
        }
        const r = 1 - kk / bb;
        return r > 0
            ? `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{z^2}{${f(cc)}} = ${f(r)}`
            : '\\text{Vacío}';
    }
    if (type === 'hyperboloid1') {
        if (axis === 'z')
            return `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = ${f(1 + kk / cc)}`;
        if (axis === 'x') {
            const r = 1 - kk / aa;
            return r > 0 ? '\\text{Hipérbola}' : '\\text{Elipse}';
        }
        return '\\text{Hipérbola / Elipse}';
    }
    if (type === 'hyperboloid2') {
        if (axis === 'z') {
            const r = kk / cc - 1;
            return r > 0
                ? `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = ${f(r)}`
                : '\\text{Vacío}';
        }
        return '\\text{Hipérbola}';
    }
    if (type === 'cone') {
        if (axis === 'z')
            return k === 0
                ? '\\text{Punto (origen)}'
                : `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = \\dfrac{${f(kk)}}{${f(cc)}}`;
        return k === 0
            ? '\\text{Rectas: } y = \\pm\\dfrac{c}{a}x'
            : '\\text{Hipérbola}';
    }
    if (type === 'paraboloid_e') {
        if (axis === 'z')
            return k >= 0
                ? `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = ${f(k)}`
                : '\\text{Vacío}';
        if (axis === 'x')
            return `\\text{Parábola: } z = \\dfrac{${f(kk)}}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}}`;
        return `\\text{Parábola: } z = \\dfrac{x^2}{${f(aa)}} + \\dfrac{${f(kk)}}{${f(bb)}}`;
    }
    if (type === 'paraboloid_h') {
        if (axis === 'z')
            return k === 0
                ? '\\text{Rectas: } y = \\pm\\dfrac{b}{a}x'
                : '\\text{Hipérbola}';
        if (axis === 'x')
            return `\\text{Parábola: } z = \\dfrac{${f(kk)}}{${f(aa)}} - \\dfrac{y^2}{${f(bb)}}`;
        return `\\text{Parábola: } z = \\dfrac{x^2}{${f(aa)}} - \\dfrac{${f(kk)}}{${f(bb)}}`;
    }
    if (type === 'cylinder_e') {
        if (axis === 'z')
            return `\\text{Elipse: } \\dfrac{x^2}{${f(aa)}} + \\dfrac{y^2}{${f(bb)}} = 1`;
        return '\\text{Rectas paralelas}';
    }
    if (type === 'cylinder_h') {
        if (axis === 'z')
            return `\\text{Hipérbola: } \\dfrac{x^2}{${f(aa)}} - \\dfrac{y^2}{${f(bb)}} = 1`;
        return '\\text{Rectas paralelas}';
    }
    if (type === 'cylinder_p') {
        if (axis === 'z') return `\\text{Parábola: } x^2 = ${f(4 * a)}y`;
        return '\\text{Rectas paralelas}';
    }
    return '';
}

/**
 * Render LaTeX into a DOM element using KaTeX.
 */
export function renderEquation(latex, element, displayMode = true) {
    try {
        katex.render(latex, element, { throwOnError: false, displayMode });
    } catch (e) {
        element.textContent = latex;
    }
}
