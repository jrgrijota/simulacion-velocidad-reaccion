// ═══════════════════════════════════════════════════════════════════
//  ESCENA DE «VELOCIDAD DE REACCIÓN» (plantilla común v1.1)
//  Común: js/escena-comun.js, arranque-comun.js, dibujo-comun.js, retos-comun.js.
//  Aquí: retícula de los tres modos (Reacción, Comparar, Choque), el puesto con su
//  balón, el modelo de moléculas, el panel de estado, la tira de velocidad de
//  reacción y los mandos. Física en js/fisica.js, choque en js/choque.js y
//  dibujos del boceto aprobado en js/dibujo.js.
// ═══════════════════════════════════════════════════════════════════
let CV_W = 1330, CV_H = 696;       // usados por arranque-comun.js
let ESC_MOVIL = null;
let LAY = null;                    // retícula del modo y del dispositivo actuales

const NOMBRES_NIVEL = ['', 'Muy baja', 'Baja', 'Moderada', 'Normal', 'Alta', 'Muy alta', 'Elevada', 'Intensa', 'Extrema', 'Máxima'];
const nomNivel = (n) => i18n.t(NOMBRES_NIVEL[n]);
const textoNivel = (n) => `${nomNivel(n)} (${n})`;
const NOM_FORMA = { sencilla: 'Esférica', media: 'Simple', compleja: 'Compleja' };
const formaDe = (v) => ORDEN_FORMAS[Math.max(1, Math.min(3, v)) - 1];
const COL_IZQ = '#2f6fd0', COL_DER = '#1f9e66';
const PRESETS = {
    energy:   { nom: 'Temperatura',        min: 1, max: 10, izq: 2, der: 8 },
    count:    { nom: 'Moléculas A = B',    min: 4, max: 30, izq: 8, der: 24 },
    catalyst: { nom: 'Catalizadores',      min: 0, max: 6,  izq: 0, der: 4 },
    shape:    { nom: 'Forma',              min: 1, max: 3,  izq: 1, der: 3 },
};
const S = {
    modo: 'reaccion', cmp: 'catalyst', pausado: false, fr: 0, forma: 'media',
    zoom: false,                    // gráfica ampliada (solo Reacción y Comparación)
    mundos: [], choque: new Choque(), tmax: 10, ymax: 1, cmpListo: false, ganador: -1, tSello: 0, finRegistrado: false,
};
const elId = (id) => document.getElementById(id);

// ── Retícula ─────────────────────────────────────────────────────────
const EXTRA_ZOOM = 150;            // alto que gana la gráfica ampliada en el móvil
function disponerReaccion(m) {
    if (!m) return {
        w: 1330, h: 696, tarjetas: [{ x: 0, y: 0, w: 1330, h: 556 }],
        puestos: [{ x: 0, y: 0, esc: 1, sinZoom: false, sinLeyenda: false }],
        modelos: [{ cx: 664, cy: 266, r: 200, txt: 'Modelo: así imaginamos las moléculas', zoom: [ZOOM_P[0], ZOOM_P[1], 13], fs: 16 }],
        forma: { x: 664, y: 12, centro: true },
        acciones: { x: 424, y: 500, w: 476 },
        panel: { x: 910, y: 20, w: 400, h: 516, m: false }, graf: { x: 0, y: 568, w: 1330, h: 128, m: false },
        sello: { x: 1167, y: 628, m: false }, mandos: { x: 22, y: 372, w: 384 },
    };
    return {
        w: 370, h: 1640 + (S.zoom ? EXTRA_ZOOM : 0), tarjetas: [{ x: 0, y: 0, w: 370, h: 500 }, { x: 0, y: 1018, w: 370, h: 446 }],
        puestos: [{ x: 4, y: 10, esc: .86, sinZoom: true, sinLeyenda: false }],
        modelos: [{ cx: 185, cy: 1232, r: 154, txt: 'Modelo de moléculas', zoom: null, fs: 14.5 }],
        forma: { x: 185, y: 1030, centro: true },
        acciones: { x: 6, y: 1408, w: 358 },
        panel: { x: 0, y: 516, w: 370, h: 486, m: true }, graf: { x: 0, y: 1480, w: 370, h: 160 + (S.zoom ? EXTRA_ZOOM : 0), m: true, tit: 'Reactivo transformado (%)' },
        sello: { x: 185, y: 1460, m: true }, mandos: { x: 14, y: 324, w: 342 },
    };
}
function disponerComparar(m) {
    if (typeof esApaisadoBajo === 'function' && esApaisadoBajo() && !m) {
        // Móvil girado: las dos tarjetas del móvil, una al lado de la otra; las pestañas enseñan
        // arriba los dos matraces juntos, abajo los dos modelos, y aparte la gráfica y los mandos
        const lados = [0, 1].map(i => {
            const x0 = i * 370;
            return { tag: { x: x0 + 14, y: 14 }, puesto: { x: x0 + 55, y: 52, esc: .62, sinZoom: true, sinLeyenda: true },
                modelo: { cx: x0 + 185, cy: 476, r: 130, txt: 'Modelo de moléculas', fs: 13.5, zoom: null },
                barra: { x: x0 + 40, y: 292, w: 290 }, texto: { x: x0 + 185, y: 326 }, mando: { x: x0 + 14, y: 622, w: 342 } };
        });
        return { w: 740, h: 1104, girado: true, tarjetas: [{ x: 0, y: 0, w: 362, h: 676 }, { x: 378, y: 0, w: 362, h: 676 }], lados,
            graf: { x: 0, y: 692, w: 740, h: 220, m: true, tit: 'Reactivo transformado (%)', filaLeyenda: true },
            igual: { x: 0, y: 928, w: 370, h: 176 }, sello: { m: true }, mandos: { x: 14, y: 964, w: 342, compacto: true } };
    }
    if (!m) {
        // Frente a frente: [círculo · puesto] | [puesto · círculo]; en el centro, arriba, la pregunta con el selector
        const esc = .74, PY = 122;
        const lados = [0, 1].map(i => {
            const cx = i ? 1330 - 192 : 192, px = i ? 673 : 354;
            const zx = px + (i ? PU.FX + 44 : PU.FX - 44) * esc, zy = PY + (PU.FY + 10) * esc;
            return { tag: { x: i ? 1306 : 24, y: 18, der: !!i }, puesto: { x: px, y: PY, esc, sinZoom: false, sinLeyenda: true },
                modelo: { cx, cy: 236, r: 174, txt: 'Modelo de moléculas', fs: 14.5, zoom: [zx, zy, 9] },
                barra: { x: cx - 150, y: 442, w: 300 }, texto: { x: cx, y: 474 }, mando: { x: i ? 846 : 24, y: 492, w: 452 } };
        });
        return { w: 1330, h: 696, tarjetas: [{ x: 0, y: 0, w: 1330, h: 540 }], lados, divisor: { x: 665, y1: 112, y2: 480 },
            selector: { x: 665, y: 20 }, acciones: { x: 490, y: 492, w: 352 },
            graf: { x: 0, y: 552, w: 900, h: 144, m: false }, igual: { x: 916, y: 552, w: 414, h: 144 }, sello: { m: false },
            mandos: { x: 938, y: 588, w: 372, compacto: true } };
    }
    const lados = [0, 1].map(i => {
        const y0 = i * 692;
        return { tag: { x: 14, y: y0 + 14 }, puesto: { x: 55, y: y0 + 52, esc: .62, sinZoom: true, sinLeyenda: true },
            modelo: { cx: 185, cy: y0 + 476, r: 130, txt: 'Modelo de moléculas', fs: 13.5, zoom: null },
            barra: { x: 40, y: y0 + 292, w: 290 }, texto: { x: 185, y: y0 + 326 }, mando: { x: 14, y: y0 + 622, w: 342 } };
    });
    const ex = S.zoom ? EXTRA_ZOOM : 0;
    return { w: 370, h: 1776 + ex, tarjetas: [{ x: 0, y: 0, w: 370, h: 676 }, { x: 0, y: 692, w: 370, h: 676 }], lados,
        graf: { x: 0, y: 1384, w: 370, h: 200 + ex, m: true, tit: 'Reactivo transformado (%)', filaLeyenda: true },
        igual: { x: 0, y: 1600 + ex, w: 370, h: 176 }, sello: { m: true }, mandos: { x: 14, y: 1636 + ex, w: 342, compacto: true } };
}
function disponerChoque(m) {
    if (!m) return {          // zona de trabajo: círculo grande con sus mandos debajo; a la derecha, panel e historial
        w: 1330, h: 696, tarjetas: [{ x: 0, y: 0, w: 880, h: 696 }],
        modelo: { cx: 440, cy: 282, r: 250, txt: 'Modelo: así imaginamos dos moléculas que chocan', fs: 16 },
        panel: { x: 896, y: 0, w: 434, h: 330, m: false },
        tira: { x: 896, y: 346, w: 434, h: 350, m: true }, sello: { x: 440, y: 50, m: true },
        mandos: { x: 56, y: 590, w: 768, fila: true }, forma: { x: 18, y: 16 }, acciones: { x: 560, y: 14, w: 312 },
    };
    return {
        w: 370, h: 1434, tarjetas: [{ x: 0, y: 0, w: 370, h: 468 }],
        modelo: { cx: 185, cy: 254, r: 166, txt: 'Dos moléculas que chocan', fs: 14.5 }, forma: { x: 14, y: 12 },
        panel: { x: 0, y: 484, w: 370, h: 352, m: true }, controles: { x: 0, y: 852, w: 370, h: 226 },
        tira: { x: 0, y: 1094, w: 370, h: 340, m: true }, sello: { x: 185, y: 78, m: true }, mandos: { x: 14, y: 868, w: 342 },
    };
}
function calcularEscena() {          // devuelve true si cambia el tamaño del lienzo
    const movil = esMovil(), antes = CV_W + 'x' + CV_H;
    if (ESC_MOVIL !== movil || S.modo === 'choque') S.zoom = false;   // al cambiar de layout o de modo se cierra la ampliación
    ESC_MOVIL = movil;
    LAY = S.modo === 'reaccion' ? disponerReaccion(movil) : S.modo === 'comparar' ? disponerComparar(movil) : disponerChoque(movil);
    CV_W = LAY.w; CV_H = LAY.h;
    colocarMandos();
    return antes !== CV_W + 'x' + CV_H;
}
function colocarMandos() {
    if (!LAY) return;
    const c = elId('mandos-comun'), compara = S.modo === 'comparar';
    c.classList.toggle('compacto', !!LAY.mandos.compacto);
    if (LAY.forma) { colocarSobreLienzo(elId('forma-choque'), LAY.forma, CV_W, CV_H); elId('forma-choque').classList.toggle('centrado', !!LAY.forma.centro); }
    if (S.modo === 'choque') { colocarSobreLienzo(elId('mandos-choque'), LAY.mandos, CV_W, CV_H); elId('mandos-choque').classList.toggle('en-fila', !!LAY.mandos.fila); }
    else colocarSobreLienzo(c, LAY.mandos, CV_W, CV_H);
    if (compara) {
        colocarSobreLienzo(elId('mandos-izq'), LAY.lados[0].mando, CV_W, CV_H);
        colocarSobreLienzo(elId('mandos-der'), LAY.lados[1].mando, CV_W, CV_H);
    }
    // Selector de la variable: en Comparación de escritorio, dentro de la escena bajo la pregunta
    const sel = document.querySelector('.cmpvar'), barraSel = document.querySelector('.barra-sus');
    if (LAY.selector) {
        if (sel.parentElement !== elId('escena')) elId('escena').appendChild(sel);
        sel.classList.add('en-lienzo'); colocarSobreLienzo(sel, LAY.selector, CV_W, CV_H);
    } else if (sel.parentElement !== barraSel) {
        barraSel.insertBefore(sel, barraSel.querySelector('.acciones-sim') || null); sel.classList.remove('en-lienzo');
        sel.style.left = sel.style.top = '';
    }
    // Pausa, ritmo, enlace y Reiniciar: en escritorio dentro de la escena (en Reacción bajo el círculo del modelo, en Choque arriba a la derecha); en el móvil, en Reacción bajo el modelo y en Comparación y Choque en la franja de la cabecera
    const acc = document.querySelector('.acciones-sim'), barra = document.querySelector('.barra-sus');
    if (LAY.acciones) {
        if (acc.parentElement !== elId('escena')) elId('escena').appendChild(acc);
        acc.classList.add('en-lienzo');
        colocarSobreLienzo(acc, LAY.acciones, CV_W, CV_H);
    } else if (acc.parentElement !== barra) {
        barra.appendChild(acc); acc.classList.remove('en-lienzo');
        acc.style.left = acc.style.top = acc.style.width = '';
    }
    colocarZoom();
}
// ── Ampliar la gráfica ───────────────────────────────────────────────
// Escritorio: sobre la zona de arriba (sin tapar mandos, selector ni panel de estado). Móvil: la gráfica gana alto.
function fondoZoom() {           // el rectángulo que se tapa en escritorio (null en el móvil)
    if (ESC_MOVIL) return null;
    return S.modo === 'comparar' ? { x: 0, y: 70, w: 1330, h: 410 } : { x: 0, y: 62, w: 900, h: 302 };
}
function zonaGrande() {          // donde se dibuja la gráfica ampliada
    const F = fondoZoom();
    return F ? { x: F.x + 18, y: F.y + 18, w: F.w - 36, h: F.h - 36 } : LAY.graf;
}
function colocarZoom() {
    if (!LAY || !elId('zoom-graf')) return;
    const b = elId('zoom-graf'), c = elId('zoom-cerrar'), G = LAY.graf, vista = !!G;
    if (!vista) S.zoom = false;
    b.hidden = !vista || !!LAY.girado; c.hidden = true;
    if (!vista || LAY.girado) return;
    const m = !!ESC_MOVIL;
    colocarSobreLienzo(b, { x: G.x + G.w - 34, y: G.y + 6, w: 28 }, CV_W, CV_H);
    b.setAttribute('aria-pressed', String(S.zoom));
    b.textContent = S.zoom && m ? '✕' : '⤢';
    b.setAttribute('aria-label', i18n.t(S.zoom && m ? 'Volver a la escena' : 'Ampliar la gráfica del reactivo transformado'));
    b.title = i18n.t(S.zoom && m ? 'Volver a la escena (Esc)' : 'Ampliar');
    c.hidden = !(S.zoom && !m && vista);
    if (!c.hidden) { const Z = zonaGrande(); colocarSobreLienzo(c, { x: Z.x + Z.w - 40, y: Z.y + 8, w: 32 }, CV_W, CV_H); }
}
function ampliar() {
    S.zoom = !S.zoom;
    if (calcularEscena()) { resizeCanvas(CV_W, CV_H); fitCanvas(); }
    colocarZoom();
    anunciar({ tag: 'zoom-' + S.zoom + '-' + Date.now(), txt: S.zoom ? i18n.t('Reactivo transformado (%), ampliada. Esc para volver.') : i18n.t('Gráfica de nuevo en su sitio.') });
}

// ── Mundos y estado ──────────────────────────────────────────────────
function leerConfig() { return { nivel: +elId('sl-nivel').value, nK: +elId('sl-cat').value, nA: +elId('sl-na').value, nB: +elId('sl-nb').value }; }
function configLado(i) {
    const c = leerConfig(), v = +elId(i ? 'sl-der' : 'sl-izq').value;
    if (S.cmp === 'energy') c.nivel = v; else if (S.cmp === 'count') { c.nA = v; c.nB = v; } else if (S.cmp === 'shape') c.forma = formaDe(v); else c.nK = v;
    return c;
}
function construir() {
    if (S.modo === 'reaccion') S.mundos = [new Mundo({ ...leerConfig(), forma: S.forma })];
    else if (S.modo === 'comparar') S.mundos = [new Mundo(configLado(0)), new Mundo(configLado(1))];
    else S.mundos = [];
    S.tmax = 10; S.ymax = 1; S.cmpListo = false; S.ganador = -1; S.finRegistrado = false; S.tSello = 0;
    pausar(S.modo !== 'choque');        // cada reacción empieza parada: el alumno pulsa «Empezar»
    etiquetaPlay();
}
// Pausa común (js/escena-comun.js, apartado 10): aquí solo se traduce a S.pausado
function pausar(v) { if (TIEMPO.ui) TIEMPO.ui.pausar(v); else TIEMPO.pausa = v; S.pausado = v; }
// Al principio de una reacción el botón de reproducir dice «Empezar» (y se marca como acción principal)
function etiquetaPlay() {
    const b = document.querySelector('.transporte .boton-play'); if (!b) return;
    const inicio = TIEMPO.pausa && S.modo !== 'choque' && S.mundos.length > 0 && S.mundos.every(w => w.pasos === 0);
    if (b.dataset.inicio === String(inicio) && b.dataset.lang === i18n.lang && b.dataset.pausa === String(TIEMPO.pausa)) return;
    b.dataset.inicio = String(inicio); b.dataset.lang = i18n.lang; b.dataset.pausa = String(TIEMPO.pausa);
    b.classList.toggle('boton-lanzar', inicio);
    if (!inicio && TIEMPO.ui) TIEMPO.ui.actualizar();
    if (inicio) { const t = b.querySelector('.txt-l'); if (t) t.textContent = i18n.t('Empezar'); b.title = i18n.t('Empezar') + ' (␣)'; }
}
// Bajo el sello de Comparación: por qué ha ganado (o aviso si esta vez ha ganado el azar)
function explicarCarrera(M) {
    const vi = +elId('sl-izq').value, vd = +elId('sl-der').value, inv = S.cmp === 'shape';   // en Forma gana la más sencilla
    const esperado = vi === vd ? -1 : ((vd > vi) !== inv ? 1 : 0);
    const txt = esperado >= 0 && S.ganador !== esperado
        ? i18n.t('Esta vez ha ganado el azar: pulsa Reiniciar y repítelo.')
        : { catalyst: i18n.t('El catalizador rebaja la energía necesaria: sirven más choques.'),
            energy: i18n.t('Más temperatura: moléculas más rápidas y más choques con energía suficiente.'),
            count: i18n.t('Más concentración: más choques por segundo en el mismo balón.'),
            shape: i18n.t('Cuantos más lados reactivos ofrece la molécula, más choques llegan bien orientados.') }[S.cmp];
    if (esperado < 0) return;
    const m = LAY.sello.m, fs = m ? 14.5 : 16, lin = partir(txt, M.r * 1.45, { fs, w: 600 });
    const lh = fs + 6, h = lin.length * lh + 16, w = Math.max(...lin.map(l => ancho(l, { fs, w: 600 }))) + 28, y0 = M.cy + (m ? 26 : 40);
    forma(R(M.cx - w / 2, y0, w, h, 12), { f: THEME.pillBg, s: tinta(), sw: 1.6, op: .96 });
    lin.forEach((l, i) => T(M.cx, y0 + 8 + (i + 1) * lh - 6, l, { fs, w: 600, a: 'middle', c: THEME.text }));
}
function etiquetaLado(i) {
    const v = +elId(i ? 'sl-der' : 'sl-izq').value, pre = i ? '▶ ' : '◀ ';
    if (S.cmp === 'energy') return pre + i18n.t('Temperatura {n}', { n: nomNivel(v) });
    if (S.cmp === 'count') return pre + i18n.t('{n} A + {n} B', { n: v });
    if (S.cmp === 'shape') return pre + i18n.t({ sencilla: 'Moléculas esféricas', media: 'Moléculas simples', compleja: 'Moléculas complejas' }[formaDe(v)]);
    return pre + (v === 0 ? i18n.t('Sin catalizador') : v === 1 ? i18n.t('Con 1 catalizador') : i18n.t('Con {n} catalizadores', { n: v }));
}

// ── Mensajes del panel de estado ─────────────────────────────────────
const plural = (n, uno, varios, extra) => i18n.t(n === 1 ? uno : varios, Object.assign({ n }, extra));
function estadoPanel(w) {
    const nK = w.nK, n = [w.contar('A'), w.contar('B'), w.contar('C'), w.contar('K')];
    let e = { nivel: w.nivel, cat: nK > 0, n, cont: w.cont, nKreac: w.catalizadas, enEspera: S.pausado && w.pasos === 0 };
    if (w.tFin != null) {
        const t = coma(w.tFin, 1);
        let msg = i18n.t('Ya no quedan parejas de A y B: se han gastado los reactivos.') + ' ' +
            (nK > 0 ? plural(nK, 'Con {n} catalizador ha tardado {t} s.', 'Con {n} catalizadores ha tardado {t} s.', { t }) + ' ' + i18n.t('El catalizador sale intacto.')
                    : i18n.t('Sin catalizador ha tardado {t} s.', { t }));
        if (w.nA !== w.nB) msg += ' ' + i18n.t('Sobra {x}: el limitante era {y}.', { x: w.nA > w.nB ? 'A' : 'B', y: w.nA > w.nB ? 'B' : 'A' });
        Object.assign(e, { tag: i18n.t('REACCIÓN COMPLETA'), col: CF.cam, msg,
            pie: i18n.t('{n} reacciones · {t} directas · {k} con K', { n: w.total, t: w.termicas, k: w.catalizadas }) });
    } else if (nK > 0) {
        Object.assign(e, { tag: plural(nK, '{n} CATALIZADOR', '{n} CATALIZADORES'), col: CF.K,
            msg: i18n.t('El catalizador sujeta A y B ya bien orientadas y les basta una energía de activación menor: reaccionan más a menudo.') });
    } else {
        Object.assign(e, { tag: i18n.t('SIN CATALIZADOR'), col: '#9ec9ff',
            msg: i18n.t('Solo reaccionan los choques con energía suficiente (más que Eₐ) y con los sitios reactivos de frente.') });
    }
    if (w.tFin == null) e.pie = i18n.t('{n} de {total} reacciones · {p} %', { n: w.total, total: w.limitante, p: w.porcentaje() });
    return e;
}

// ── Dibujo por modo ──────────────────────────────────────────────────
function datosPuesto(w, p) {
    return { conv: w.conversion(), nivel: w.nivel, terminada: w.tFin != null, tiempo: w.tiempo(), nomNivel: nomNivel(w.nivel), sinZoom: p.sinZoom, sinLeyenda: p.sinLeyenda };
}
function curvaGrafica(w, c, o) {
    const pts = curvaDe(w);
    return Object.assign({ pts, c, area: true }, o);
}
function ajustarEjes(mundos) {
    let t = 0;
    mundos.forEach(w => { t = Math.max(t, w.tiempo()); });
    const algunaFin = mundos.some(w => w.tFin != null);
    S.tmax = Math.max(S.tmax, sobre(ESCALA_T, t / (algunaFin ? 0.72 : 0.92)));
    S.ymax = 100;                                   // % de reactivo transformado
}
function dibujarReaccion() {
    const w = S.mundos[0], p = LAY.puestos[0], mo = LAY.modelos[0];
    FORMA_DIBUJO = w.forma;                         // también los iconos del recuento
    LAY.tarjetas.forEach(t => tarj(t));
    dibujarPuesto(p.x, p.y, p.esc, datosPuesto(w, p));
    dibujarModelo(mo.cx, mo.cy, mo.r, w, i18n.t(mo.txt), mo.zoom, mo.fs);
    const e = estadoPanel(w);
    panelEstado(LAY.panel.x, LAY.panel.y, LAY.panel.w, LAY.panel.h, e, LAY.panel.m);
    anunciar({ tag: e.tag, txt: e.msg });
    ajustarEjes([w]);
    const g = LAY.graf;
    dibujarGrafica(g.x, g.y, g.w, g.h, [curvaGrafica(w, COL_DER, { fin: w.tFin != null ? i18n.t('{t} s: se acaban los reactivos', { t: coma(w.tFin) }) : null })],
        S.tmax, S.ymax, g.m, g.tit && i18n.t(g.tit), false, false, { hueco: 36, grande: S.zoom && ESC_MOVIL });
    if (w.tFin == null && w.pasos > 0) {            // velocidad actual, como dato y no como curva
        if (g.m) pastillaAhora(w, g.x + g.w - 16, g.y + 38);      // móvil: bajo el botón ⤢, para no pisar el título
        else pastillaAhora(w, g.x + g.w - 20 - 36, g.y + 8);
    }
    if (w.tFin != null) selloVR(i18n.t('¡REACCIÓN COMPLETA!'), i18n.t('en {t} s · {c}', { t: coma(w.tFin), c: w.nK > 0 ? plural(w.nK, 'con {n} catalizador', 'con {n} catalizadores') : i18n.t('sin catalizador') }), LAY.sello.x, LAY.sello.y, S.tSello, LAY.sello.m);
    if (S.zoom && !ESC_MOVIL) {                      // ampliada, sobre la zona de arriba (los mandos y el panel de estado quedan a la vista)
        const F = fondoZoom(), Z = zonaGrande(), cv = curvaGrafica(w, COL_DER, { fin: w.tFin != null ? i18n.t('{t} s: se acaban los reactivos', { t: coma(w.tFin) }) : null });
        tarj(F, undefined, 20);
        dibujarGrafica(Z.x, Z.y, Z.w, Z.h, [cv], S.tmax, S.ymax, false, g.tit && i18n.t(g.tit), false, false, { grande: true, hueco: 44 });
        if (w.tFin == null && w.pasos > 0) pastillaAhora(w, Z.x + Z.w - 20 - 44, Z.y + 12);
    }
    FORMA_DIBUJO = 'media';
}
function pastillaAhora(w, xd, y) {   // velocidad actual, como dato y no como curva (xd = borde derecho)
    const pt = i18n.t('ahora: {v} reacciones/s', { v: coma(w.velocidadActual(), 1) }), pw = ancho(pt, { fs: 14, w: 700 }) + 22;
    forma(R(xd - pw, y, pw, 26, 13), { f: COL_DER, s: tinta(), sw: 1.5 });
    T(xd - pw / 2, y + 18, pt, { fs: 14, w: 700, a: 'middle', c: '#fff' });
}
function dibujarComparar() {
    LAY.tarjetas.forEach(t => tarj(t));
    if (LAY.divisor) forma(`M${LAY.divisor.x} ${LAY.divisor.y1} V${LAY.divisor.y2}`, { s: THEME.border, sw: 2, dash: [8, 8] });
    S.mundos.forEach((w, i) => {
        const L = LAY.lados[i], tag = etiquetaLado(i);
        const tw = ancho(tag, { fs: 16, w: 600 }) + 34;
        const tx = L.tag.der ? L.tag.x - tw : L.tag.x;
        forma(R(tx, L.tag.y, tw, 32, 16), { f: THEME.pillBg, s: i ? COL_DER : COL_IZQ, sw: 2.5 });
        T(tx + tw / 2, L.tag.y + 22, tag, { fs: 16, w: 600, a: 'middle', c: THEME.text });
        dibujarPuesto(L.puesto.x, L.puesto.y, L.puesto.esc, datosPuesto(w, L.puesto));
        dibujarModelo(L.modelo.cx, L.modelo.cy, L.modelo.r, w, i18n.t(L.modelo.txt), L.modelo.zoom, L.modelo.fs);
        const b = L.barra;
        forma(R(b.x, b.y, b.w, 12, 6), { f: THEME.hundido, s: THEME.border, sw: 1.5 });
        if (w.conversion() > 0) forma(R(b.x, b.y, Math.max(12, b.w * w.conversion()), 12, 6), { f: '#34c782', s: tinta(), sw: 1.5 });
        T(L.texto.x, L.texto.y, i18n.t('{n} de {total} reacciones · {p} %', { n: w.total, total: w.limitante, p: w.porcentaje() }), { fs: 18, w: 700, a: 'middle', c: THEME.text });
    });
    ajustarEjes(S.mundos);
    const g = LAY.graf, ig = LAY.igual;
    const curvas = S.mundos.map((w, i) => curvaGrafica(w, i ? COL_DER : COL_IZQ,
        { lab: etiquetaLado(i).replace(/^[◀▶] /, (i ? '▶ ' : '◀ ')).replace(/^([◀▶] )([A-ZÁÉÍÓÚ])(?=[a-záéíóúñ])/, (m, p, l) => p + l.toLowerCase()), mitad: w.tMitad, labMitad: S.ganador === i ? coma(w.tMitad) + ' s' : null }));
    dibujarGrafica(g.x, g.y, g.w, g.h, curvas, S.tmax, S.ymax, g.m, g.tit && i18n.t(g.tit), g.filaLeyenda, true, { hueco: 36, grande: S.zoom && ESC_MOVIL });
    tarj(ig, THEME.pillBg, 16);
    T(ig.x + 22, ig.y + 28, i18n.t('Igual en los dos'), { fs: 16.5, w: 600, c: THEME.textDim });
    if (S.cmpListo && S.ganador >= 0) {
        const w = S.mundos[S.ganador], L = etiquetaLado(S.ganador).replace(/^[◀▶] /, '');
        const M = LAY.lados[S.ganador].modelo; // sobre el círculo de la reacción ganadora
        selloVR(i18n.t('¡MÁS DEPRISA!'), i18n.t('{l}: la mitad en {t} s', { l: L, t: coma(w.tMitad) }), M.cx, M.cy - 20, S.tSello, LAY.sello.m);
        explicarCarrera(M);
    }
    if (S.zoom && !ESC_MOVIL) {                      // ampliada, entre la fila de arriba y los mandos
        const F = fondoZoom(), Z = zonaGrande();
        tarj(F, undefined, 20);
        dibujarGrafica(Z.x, Z.y, Z.w, Z.h, curvas, S.tmax, S.ymax, false, g.tit && i18n.t(g.tit), false, true, { grande: true, hueco: 44 });
    }
}
function dibujarChoque() {
    const c = S.choque, mo = LAY.modelo, k = mo.r / R_MODELO;
    FORMA_DIBUJO = S.forma;
    LAY.tarjetas.forEach(t => tarj(t));
    const extra = { dibujarFondo: () => {
        c.dibujarFondo();
        if (c.fase === 'resultado' && c.eficaz) {
            TS(-138, -64, i18n.t('A llegaba por aquí'), { fs: 14.5, a: 'middle', c: THEME.textDim }); TS(138, -64, i18n.t('B llegaba por aquí'), { fs: 14.5, a: 'middle', c: THEME.textDim });
        }
    }, dibujar: () => c.dibujar() };
    dibujarModelo(mo.cx, mo.cy, mo.r, null, i18n.t(mo.txt), null, mo.fs, extra);
    const P = LAY.panel;
    dibujarPanelChoque(P.x, P.y, P.w, P.h, c, +elId('sl-energia').value, P.m);
    if (LAY.controles) tarj(LAY.controles, THEME.cardBg, 20);
    const tr = LAY.tira; dibujarTiraChoques(tr.x, tr.y, tr.w, tr.h, c.historial, tr.m);
    if (c.fase === 'resultado' && c.eficaz) selloVR(i18n.t('¡CHOQUE EFICAZ!'), 'A + B → C', LAY.sello.x, LAY.sello.y, S.tSello, LAY.sello.m);
    anunciar({ tag: mensajeChoque(c).tag, txt: mensajeChoque(c).msg });
    FORMA_DIBUJO = 'media';
}

// ── Bucle ────────────────────────────────────────────────────────────
function setup() {
    if (document.fonts) { document.fonts.load('600 16px Fredoka'); document.fonts.load('700 16px Fredoka'); }
    calcularEscena();
    const cv = createCanvas(CV_W, CV_H);
    cv.parent('canvas-container');
    iniciarSelectorTema();
    configurarPar();
    // Pausa, paso a paso y cámara lenta (barra espaciadora, «.»): js/escena-comun.js
    iniciarTransporte({ hueco: '#transporte', calentar: 0, alCambiar: etiquetaPlay });
    construir();
    iniciarEventos(cv.elt);
    fitCanvas();
    actualizarUI();
}
const PASOS_REALES = 60, MAX_PASOS_FOTOGRAMA = 4;
function avanzar() {
    // Paso fijo: 60 pasos de simulación por segundo real, pase lo que pase con los fotogramas
    // (a ritmo ½ o ¼, la mitad o la cuarta parte). En pausa, solo los pasos que se piden con ⏭.
    // Si el equipo dibuja a 30 fps, se dan 2 pasos por fotograma y la reacción no va a cámara lenta.
    S.pausado = TIEMPO.pausa;
    S.acum = Math.min((S.acum || 0) + dtDelFotograma(Math.min(deltaTime || 16.7, 100), 1000 / PASOS_REALES) * PASOS_REALES / 1000, MAX_PASOS_FOTOGRAMA);
    let n = Math.floor(S.acum + 1e-9); S.acum -= n;
    S.fr = TIEMPO.pausa ? 0 : S.acum;        // entre dos pasos, las moléculas se dibujan donde van a estar
    if (S.modo === 'choque') {
        const c = S.choque;
        for (; n > 0; n--) {
            const antes = c.fase;
            c.paso();
            if (antes === 'vuelo' && c.fase === 'resultado') {
                S.tSello = millis(); retoChoque(c.ultimo.kind);
                retoSello(c.ultimo.kind);
            }
        }
        return;
    }
    for (; n > 0; n--) {
        S.mundos.forEach(w => w.paso());
    }
    if (S.modo === 'reaccion') {
        const w = S.mundos[0];
        if (w.tFin != null && !S.finRegistrado) {
            S.finRegistrado = true; S.tSello = millis();
            retoSello('completa'); if (w.nK > 0) retoSello('cat'); if (w.nA !== w.nB) { retoSello('sobra'); retoHecho('sobra'); }
            if (w.tFin < 10) { retoHecho('rapida'); if (w.nivel <= 2 && w.nK > 0) retoHecho('fria'); }
        }
    } else if (S.modo === 'comparar') {
        // La carrera se decide al llegar a la mitad: el final lo deciden las últimas moléculas y el azar
        if (!S.cmpListo && S.mundos.some(w => w.tMitad != null)) {
            S.cmpListo = true; S.tSello = millis();
            const [a, b] = S.mundos;
            S.ganador = a.tMitad != null && b.tMitad != null ? (a.tMitad <= b.tMitad ? 0 : 1) : (a.tMitad != null ? 0 : 1);
            if (+elId('sl-izq').value !== +elId('sl-der').value) retoCmp(S.cmp);     // con los dos lados iguales no se compara nada
        }
        if (S.mundos.every(w => w.tFin != null)) pausar(true);
    }
}
function draw() {
    actualizarTema(TEMA_PROPIO);
    vigilarRendimiento();
    clear();
    avanzar();
    etiquetaPlay();
    if (S.modo === 'reaccion') dibujarReaccion(); else if (S.modo === 'comparar') dibujarComparar(); else dibujarChoque();
}

// ── Interfaz ─────────────────────────────────────────────────────────
function actualizarUI() {
    document.body.classList.remove('modo-reaccion', 'modo-comparar', 'modo-choque');
    document.body.classList.add('modo-' + S.modo);
    document.body.classList.toggle('cmp-texto', S.cmp === 'energy' || S.cmp === 'shape');
    const compara = S.modo === 'comparar';
    document.querySelectorAll('[data-modo]').forEach(b => { const on = b.dataset.modo === S.modo; b.classList.toggle('active', on); b.setAttribute('aria-selected', String(on)); });
    document.querySelectorAll('[data-cmp]').forEach(b => { const on = b.dataset.cmp === S.cmp; b.classList.toggle('active', on); b.setAttribute('aria-checked', String(on)); });
    elId('fila-nivel').hidden = compara && S.cmp === 'energy';
    elId('fila-cat').hidden = compara && S.cmp === 'catalyst';
    elId('fila-na').hidden = elId('fila-nb').hidden = compara && S.cmp === 'count';
    const p = PRESETS[S.cmp];
    document.querySelectorAll('.nom-cmp').forEach(n => { n.textContent = i18n.t(p.nom); });
    // Una sola línea y sin repetir lo que ya cuenta el panel de la escena
    const frase = {
        reaccion: '',
        comparar: i18n.t({ catalyst: 'Solo cambia el catalizador.', energy: 'Solo cambia la temperatura.', count: 'Solo cambia la concentración: más o menos moléculas en el mismo balón.', shape: 'Solo cambia la forma de las moléculas.' }[S.cmp]),
        choque: i18n.t('Gira cada molécula arrastrándola y lánzalas una contra otra.'),
    }[S.modo];
    elId('frase').innerHTML = frase;
    // El lienzo de Choque se maneja también con el teclado (↑ ↓ ← → e Intro)
    const cvEl = document.querySelector('#canvas-container canvas');
    if (cvEl) {
        cvEl.setAttribute('tabindex', S.modo === 'choque' ? '0' : '-1');
        cvEl.setAttribute('aria-label', S.modo === 'choque' ? i18n.t('Choque de dos moléculas. Flechas arriba y abajo: elegir la molécula; izquierda y derecha: girarla; Intro: lanzar.') : i18n.t('Simulación de la velocidad de reacción: moléculas, gráfica y panel de estado.'));
    }
    document.querySelectorAll('input[type=range]').forEach(pintarRelleno);
    mostrarValores();
}
function mostrarValores() {
    elId('val-nivel').textContent = textoNivel(+elId('sl-nivel').value);
    ['cat', 'na', 'nb', 'energia'].forEach(k => { elId('val-' + k).textContent = elId('sl-' + k).value; });
    ['izq', 'der'].forEach(k => { const v = +elId('sl-' + k).value; elId('val-' + k).textContent = S.cmp === 'energy' ? textoNivel(v) : S.cmp === 'shape' ? i18n.t(NOM_FORMA[formaDe(v)]) : String(v); });
}
function configurarPar() {
    const p = PRESETS[S.cmp];
    [['izq', p.izq], ['der', p.der]].forEach(([k, v]) => { const s = elId('sl-' + k); s.min = p.min; s.max = p.max; s.value = v; });
    // Las esféricas reaccionan casi al instante a temperatura Normal: en Forma se empieza en Baja para que la carrera se vea
    if (S.cmp === 'shape' && +elId('sl-nivel').value > 2) elId('sl-nivel').value = 2;
}
function cambiarModo(m) {
    if (m === S.modo) return;
    S.modo = m; S.zoom = false;
    if (m === 'choque') S.choque.reiniciar(false);
    construir();
    actualizarUI();
    calcularEscena(); resizeCanvas(CV_W, CV_H);
    fitCanvas();
}
function cambiarComparacion(v) { S.cmp = v; configurarPar(); construir(); actualizarUI(); }
function coordsLienzo(e) {
    const cv = document.querySelector('#canvas-container canvas'), r = cv.getBoundingClientRect();
    const t = e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0]) || e;
    const mo = LAY.modelo, k = mo.r / R_MODELO;
    return { x: ((t.clientX - r.left) / r.width * CV_W - mo.cx) / k, y: ((t.clientY - r.top) / r.height * CV_H - mo.cy) / k };
}
function iniciarEventos(cv) {
    document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
    document.querySelectorAll('[data-cmp]').forEach(b => b.addEventListener('click', () => cambiarComparacion(b.dataset.cmp)));
    document.querySelectorAll('[data-forma]').forEach(b => b.addEventListener('click', () => {
        S.forma = b.dataset.forma; S.choque.colocar(); if (S.modo === 'reaccion') construir();
        document.querySelectorAll('[data-forma]').forEach(o => { const on = o === b; o.classList.toggle('active', on); o.setAttribute('aria-checked', String(on)); });
    }));
    elId('zoom-graf').addEventListener('click', ampliar);
    elId('zoom-cerrar').addEventListener('click', () => { if (S.zoom) ampliar(); });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && S.zoom && !document.querySelector('.panel-flotante:not([hidden]), .panel-retos:not([hidden]), .album-modal:not([hidden]), .theme-panel.open')) ampliar();
    });
    elId('btn-reiniciar').addEventListener('click', construir);
    // Mandos del gas
    elId('sl-nivel').addEventListener('input', () => {
        const n = +elId('sl-nivel').value; if (!(S.modo === 'comparar' && S.cmp === 'energy')) S.mundos.forEach(w => w.cambiarNivel(n));
        pintarRelleno(elId('sl-nivel')); mostrarValores();
    });
    elId('sl-cat').addEventListener('input', () => {
        const n = +elId('sl-cat').value; if (!(S.modo === 'comparar' && S.cmp === 'catalyst')) S.mundos.forEach(w => w.cambiarCatalizadores(n));
        pintarRelleno(elId('sl-cat')); mostrarValores();
    });
    ['sl-na', 'sl-nb'].forEach(id => {
        elId(id).addEventListener('input', () => { pintarRelleno(elId(id)); mostrarValores(); });
        elId(id).addEventListener('change', construir);
    });
    // Comparar: el mando de cada lado
    ['izq', 'der'].forEach((k, i) => {
        const s = elId('sl-' + k);
        s.addEventListener('input', () => {
            pintarRelleno(s); mostrarValores();
            const w = S.mundos[i], v = +s.value; if (!w) return;
            if (S.cmp === 'energy') w.cambiarNivel(v); else if (S.cmp === 'catalyst') w.cambiarCatalizadores(v);
        });
        s.addEventListener('change', () => { if (S.cmp === 'count' || S.cmp === 'shape') construir(); });
    });
    // Choque
    elId('sl-energia').addEventListener('input', () => { pintarRelleno(elId('sl-energia')); mostrarValores(); });
    elId('btn-lanzar').addEventListener('click', () => S.choque.lanzar(+elId('sl-energia').value));
    elId('btn-colocar').addEventListener('click', () => S.choque.colocar());
    // Girar las moléculas del modo Choque (ratón y dedo)
    const pulsar = (e) => { if (S.modo !== 'choque') return; const p = coordsLienzo(e); if (S.choque.pulsar(p.x, p.y) && e.cancelable) e.preventDefault(); };
    const mover = (e) => { if (S.modo !== 'choque' || !S.choque.arrastre) return; const p = coordsLienzo(e); S.choque.arrastrar(p.x, p.y); if (e.cancelable) e.preventDefault(); };
    const soltar = () => S.choque.soltar();
    cv.addEventListener('mousedown', pulsar); window.addEventListener('mousemove', mover); window.addEventListener('mouseup', soltar);
    cv.addEventListener('touchstart', pulsar, { passive: false }); cv.addEventListener('touchmove', mover, { passive: false });
    // Lo mismo con el teclado: ↑ ↓ eligen la molécula, ← → la giran (Mayús: más fino), Intro lanza
    cv.addEventListener('focus', () => { S.choque.selTec = S.choque.selTec || S.choque.A; });
    cv.addEventListener('blur', () => { S.choque.selTec = null; });
    cv.addEventListener('keydown', (e) => {
        if (S.modo !== 'choque' || e.ctrlKey || e.metaKey || e.altKey) return;
        const c = S.choque;
        if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
            c.selTec = c.selTec === c.A ? c.B : c.A; e.preventDefault();
            anunciar({ tag: 'sel-' + Date.now(), txt: i18n.t(c.selTec === c.A ? 'Molécula A elegida' : 'Molécula B elegida') });
        } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && c.fase === 'listo') {
            const m = c.selTec || c.A, d = (e.key === 'ArrowRight' ? 1 : -1) * (e.shiftKey ? 2 : 15) * Math.PI / 180;
            m.ang += d; c.girado = true; e.preventDefault();
            const g = Math.round(((m.ang * 180 / Math.PI) % 360 + 360) % 360);
            anunciar({ tag: 'giro-' + Date.now(), txt: i18n.t('{m} girada a {g} grados', { m: i18n.t(m === c.A ? 'Molécula A' : 'Molécula B'), g }) });
        } else if (e.key === 'Enter') { e.preventDefault(); elId('btn-lanzar').click(); }
    });
    cv.addEventListener('touchend', soltar); cv.addEventListener('touchcancel', soltar);
    // Paneles, pantalla completa, tema recordado
    iniciarPopover('btn-ayuda', 'panel-ayuda');
    elId('check-pantalla').addEventListener('change', (e) => {
        try {
            if (e.target.checked && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else if (!e.target.checked && document.fullscreenElement) document.exitFullscreen();
        } catch (err) { /* nada */ }
    });
    // Si la cabecera cambia de alto (el texto se parte en más líneas), se vuelve a encajar la escena
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => fitCanvas()); document.querySelectorAll('.barra-sup, .barra-sus').forEach(n => ro.observe(n)); }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) elId('check-pantalla').checked = false; setTimeout(fitCanvas, 100); });
    document.querySelectorAll('.theme-opt').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('sim-vr-tema', b.dataset.theme); } catch (e) { /* nada */ } _cachePuesto.n = null; }));
    const t = temaActual(), clave = { pizarra: 'dark', dia: 'light', marca: 'marca', contraste: 'contrast' }[t];
    document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === clave));
    // En los grupos de opciones, las flechas pasan a la opción vecina
    document.querySelectorAll('.carril[role="radiogroup"], .carril[role="tablist"]').forEach(grupo => {
        grupo.addEventListener('keydown', (e) => {
            const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!paso) return;
            const bs = [...grupo.querySelectorAll('.carril-btn')], i = bs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault(); const b = bs[(i + paso + bs.length) % bs.length]; b.focus(); b.click();
        });
    });
    // Dirección con ajustes (fichas del alumnado): ver js/parametros.js
    const alias = (map, f) => (v) => f(map[v] || v);
    aplicarParametrosUrl({
        tema:        (v) => { const t = { simulaciencia: 'marca', marca: 'marca', claro: 'light', oscuro: 'dark', contraste: 'contrast' }[v]; const b = t && document.querySelector(`.theme-opt[data-theme="${t}"]`); if (b) b.click(); },
        modo:        alias({ 'reacción': 'reaccion', comparacion: 'comparar', 'comparación': 'comparar' }, (v) => { if (['reaccion', 'comparar', 'choque'].includes(v)) cambiarModo(v); }),
        comparar:    alias({ catalizador: 'catalyst', temperatura: 'energy', cantidad: 'count', concentracion: 'count', forma: 'shape' }, (v) => { if (PRESETS[v]) cambiarComparacion(v); }),
        forma:       alias({ esfericas: 'sencilla', 'esféricas': 'sencilla', simples: 'media', simple: 'media', complejas: 'compleja' }, (v) => { const b = document.querySelector(`[data-forma="${v}"]`); if (b) b.click(); }),
        temperatura: urlParam.range('sl-nivel'),
        a:           urlParam.range('sl-na'),
        b:           urlParam.range('sl-nb'),
        catalizador: urlParam.range('sl-cat'),
        izquierda:   urlParam.range('sl-izq'),
        derecha:     urlParam.range('sl-der'),
        energia:     urlParam.range('sl-energia'),
        retos:       (v) => { if (['1', 'si', 'sí', 'true'].includes(v)) abrirRetos(); },
        ...TIEMPO.ui.urlParam,
    });
    // Enlace para clase: los mismos parámetros que lee aplicarParametrosUrl
    iniciarEnlaceClase({ ruta: 'velocidad-reaccion', parametros: parametrosClase, nota: notaClase });
    ayudaTeclado('panel-ayuda', [i18n.t('Flechas ↑ ↓: en el lienzo de Choque, elegir la molécula A o B'), i18n.t('Flechas ← →: girar la molécula elegida (Mayús: más fino)'), i18n.t('Intro: lanzar, con el lienzo de Choque enfocado')]);
}
// ═════════ ENLACE PARA CLASE (js/escena-comun.js, apartado 11) ═════════
const CLAVE_CMP = { catalyst: 'catalizador', energy: 'temperatura', count: 'cantidad', shape: 'forma' };
function parametrosClase(p) {
    if (S.modo !== 'reaccion') p.set('modo', S.modo);
    if (S.modo === 'comparar') p.set('comparar', CLAVE_CMP[S.cmp]);
    if (S.forma !== 'media') p.set('forma', S.forma);
    const v = (id) => elId(id).value, ini = (id) => elId(id).defaultValue;
    if (S.modo === 'choque') p.set('energia', v('sl-energia'));
    else {
        [['sl-nivel', 'temperatura'], ['sl-cat', 'catalizador'], ['sl-na', 'a'], ['sl-nb', 'b']].forEach(([id, k]) => {
            if (!elId(id).closest('[hidden]') && v(id) !== ini(id)) p.set(k, v(id));
        });
        if (S.modo === 'comparar') { p.set('izquierda', v('sl-izq')); p.set('derecha', v('sl-der')); }
    }
}
function notaClase(partes) {
    const modo = { reaccion: 'el modo Reacción', comparar: 'el modo Comparación', choque: 'el modo Choque' }[S.modo];
    partes.push(i18n.t(modo) + (S.modo === 'comparar' ? ' (' + i18n.t({ catalyst: 'Catalizador', energy: 'Temperatura', count: 'Concentración', shape: 'Forma' }[S.cmp]).toLowerCase() + ')' : ''));

}

// ── Móvil girado (escena-comun v1.6) ─────────────────────────────
// Lo principal, entero y grande; lo demás, en pestañas (rectángulos en unidades del lienzo de escritorio)
window.LETRA_APAISADO = true;
window.VISTAS_APAISADO = () => S.modo === 'comparar' ? (LAY && LAY.girado ? [
    { nombre: 'Matraces', x: 0, y: 0, w: 740, h: 344 },
    { nombre: 'Modelos', x: 0, y: 334, w: 740, h: 342 },
    { nombre: 'Gráfica', x: 0, y: 684, w: 740, h: 236 },
    { nombre: 'Mandos', x: 0, y: 920, w: 370, h: 184 },
] : null) : S.modo === 'choque' ? [
    { nombre: 'Experimento', x: 0, y: 0, w: 892, h: 696 },
    { nombre: 'Explicación', x: 892, y: 0, w: 438, h: 696 },
] : [
    { nombre: 'Experimento', x: 0, y: 0, w: 900, h: 548 },
    { nombre: 'Explicación', x: 898, y: 0, w: 432, h: 548 },
    { nombre: 'Gráfica', x: 0, y: 70, w: 900, h: 292, entrar() { if (!S.zoom) ampliar(); }, salir() { if (S.zoom) ampliar(); } },
];
