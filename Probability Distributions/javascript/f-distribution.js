'use strict';

const form = document.getElementById('distribution-form');
const errorBox = document.getElementById('error');

// تقريب Lanczos لدالة لوغاريتم جاما.
function logGamma(z) {
    const p = [0.99999999999980993, 676.5203681218851,
        -1259.1392167224028, 771.32342877765313,
        -176.61502916214059, 12.507343278686905,
        -0.13857109526572012, 9.984369578019572e-6,
        1.5056327351493116e-7];
    if (z < 0.5) return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
    z -= 1;
    let sum = p[0];
    for (let i = 1; i < p.length; i++) sum += p[i] / (z + i);
    const t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(sum);
}

function formatNumber(value) {
    if (value === null) return 'غير معرّف';
    if (value === Infinity) return 'غير منتهٍ';
    if (value === 0) return '0';
    if (Math.abs(value) < 1e-6) return value.toExponential(5);
    return Number(value.toPrecision(9)).toString();
}

function setResult(id, value) {
    document.getElementById(id).textContent = formatNumber(value);
}

// يرسم منحنى الكثافة والمساحة التراكمية حتى x.
function drawChart(density, x, suggestedMax) {
    const container = document.getElementById('chart');
    const width = 680;
    const height = 280;
    const left = 46;
    const right = 20;
    const top = 16;
    const bottom = 42;
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const baseline = top + plotH;
    const maxX = Math.max(1, suggestedMax);
    const sx = value => left + value / maxX * plotW;
    const count = 260;
    const samples = [];
    let peak = 0;
    for (let i = 0; i <= count; i++) {
        const value = Math.max(1e-9, maxX * i / count);
        const y = density(value);
        const safe = Number.isFinite(y) ? Math.max(0, y) : 0;
        samples.push({ value: maxX * i / count, y: safe });
        peak = Math.max(peak, safe);
    }
    peak = Math.max(peak, 1e-20);
    const sy = y => baseline - Math.min(1, y / peak) * plotH * 0.88;
    const curve = [];
    for (let i = 0; i < samples.length; i++) {
        curve.push(`${i === 0 ? 'M' : 'L'}${sx(samples[i].value).toFixed(2)},${sy(samples[i].y).toFixed(2)}`);
    }
    const clipped = Math.max(0, Math.min(maxX, x));
    const shade = [`M${left},${baseline}`];
    for (let i = 0; i <= count; i++) {
        const value = clipped * i / count;
        const y = density(Math.max(1e-9, value));
        shade.push(`L${sx(value).toFixed(2)},${sy(Number.isFinite(y) ? Math.max(0, y) : peak).toFixed(2)}`);
    }
    shade.push(`L${sx(clipped)},${baseline} Z`);
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">`];
    for (let i = 0; i <= 4; i++) {
        const y = top + i * plotH / 4;
        parts.push(`<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#35445d" stroke-dasharray="3 5"/>`);
    }
    parts.push(`<path d="${shade.join(' ')}" fill="#a795ff" fill-opacity="0.38"/>`);
    parts.push(`<path d="${curve.join(' ')}" fill="none" stroke="#54d9d0" stroke-width="3"/>`);
    parts.push(`<line x1="${sx(clipped)}" y1="${top}" x2="${sx(clipped)}" y2="${baseline}" stroke="#bbaaff" stroke-width="2" stroke-dasharray="5 5"/>`);
    for (let i = 0; i <= 4; i++) {
        const tick = maxX * i / 4;
        parts.push(`<text x="${sx(tick)}" y="${height - 18}" text-anchor="middle" fill="#a9b9d1" font-size="11">${Number(tick.toPrecision(3))}</text>`);
    }
    parts.push('</svg>');
    container.innerHTML = parts.join('');
    document.getElementById('chart-note').textContent = x > maxX
        ? 'القيمة x خارج نطاق الرسم؛ الحسابات تشملها، والخط المتقطع عند الحافة اليمنى.'
        : 'المنطقة البنفسجية تمثل P(X ≤ x)، والخط المتقطع يحدد القيمة المختارة.';
}

function readInputs(extraIds) {
    errorBox.textContent = '';
    const ids = [...extraIds, 'x', 'a', 'b'];
    const fields = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
    const numbers = Object.fromEntries(ids.map(id => [id, Number(fields[id].value)]));
    const aFilled = fields.a.value.trim() !== '';
    const bFilled = fields.b.value.trim() !== '';
    if (extraIds.some(id => fields[id].value.trim() === '' || !Number.isInteger(numbers[id]) || numbers[id] < 1 || numbers[id] > 100000) ||
        fields.x.value.trim() === '' || !Number.isFinite(numbers.x) || numbers.x < 0 || numbers.x > 1e6 ||
        aFilled !== bFilled ||
        (aFilled && (!Number.isFinite(numbers.a) || !Number.isFinite(numbers.b) ||
            numbers.a < 0 || numbers.a > numbers.b || numbers.b > 1e6))) {
        errorBox.textContent = 'تأكد من درجات الحرية (أعداد صحيحة من 1 إلى 100000)، وأن x غير سالب، وأن الحدين إن وُجدا يحققان 0 ≤ a ≤ b. الحد الأقصى للقيم مليون.';
        return null;
    }
    return { ...numbers, interval: aFilled };
}

// كسر مستمر لدالة بيتا غير المكتملة المنتظمة.
function betaContinuedFraction(a, b, x) {
    const tiny = 1e-300;
    const epsilon = 3e-14;
    let c = 1;
    let d = 1 - (a + b) * x / (a + 1);
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let h = d;
    for (let m = 1; m <= 10000; m++) {
        const m2 = 2 * m;
        let aa = m * (b - m) * x / ((a - 1 + m2) * (a + m2));
        d = 1 + aa * d;
        if (Math.abs(d) < tiny) d = tiny;
        c = 1 + aa / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        h *= d * c;
        aa = -(a + m) * (a + b + m) * x / ((a + m2) * (a + 1 + m2));
        d = 1 + aa * d;
        if (Math.abs(d) < tiny) d = tiny;
        c = 1 + aa / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        const delta = d * c;
        h *= delta;
        if (Math.abs(delta - 1) < epsilon) break;
    }
    return h;
}

function regularizedBeta(x, a, b) {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    const factor = Math.exp(logGamma(a + b) - logGamma(a) - logGamma(b) +
        a * Math.log(x) + b * Math.log1p(-x));
    const value = x < (a + 1) / (a + b + 2)
        ? factor * betaContinuedFraction(a, b, x) / a
        : 1 - factor * betaContinuedFraction(b, a, 1 - x) / b;
    return Math.max(0, Math.min(1, value));
}

function fProbabilities(x, df1, df2) {
    if (x <= 0) return { p: 0, q: 1 };
    const ratio = df1 * x / df2;
    const y = ratio / (1 + ratio);
    const other = 1 / (1 + ratio);
    const a = df1 / 2;
    const b = df2 / 2;
    // نحسب الطرف الأصغر مباشرة لتقليل فقدان الدقة.
    const p = regularizedBeta(y, a, b);
    const q = regularizedBeta(other, b, a);
    return { p, q };
}

function fDensity(x, df1, df2) {
    if (x <= 0) {
        if (df1 < 2) return Infinity;
        if (df1 === 2) return 1;
        return 0;
    }
    const a = df1 / 2;
    const b = df2 / 2;
    const ratio = df1 / df2;
    return Math.exp(a * Math.log(ratio) + (a - 1) * Math.log(x) -
        (a + b) * Math.log1p(ratio * x) + logGamma(a + b) - logGamma(a) - logGamma(b));
}

function calculate(event) {
    if (event) event.preventDefault();
    const values = readInputs(['df1', 'df2']);
    if (!values) return;
    const { df1, df2, x, a, b, interval } = values;
    const result = fProbabilities(x, df1, df2);
    let between = null;
    if (interval) {
        const low = fProbabilities(a, df1, df2);
        const high = fProbabilities(b, df1, df2);
        between = low.p > 0.5 && high.p > 0.5 ? low.q - high.q : high.p - low.p;
        between = Math.max(0, Math.min(1, between));
    }
    let mean = null;
    if (df2 > 2) mean = df2 / (df2 - 2);
    else if (df2 === 2) mean = Infinity;
    let variance = null;
    if (df2 > 4) variance = 2 * df2 * df2 * (df1 + df2 - 2) /
        (df1 * (df2 - 2) ** 2 * (df2 - 4));
    else if (df2 > 2) variance = Infinity;

    setResult('left', result.p);
    setResult('right', result.q);
    setResult('between', between);
    setResult('mean', mean);
    setResult('variance', variance);
    setResult('density', fDensity(x, df1, df2));
    const upper = Math.max(4, x * 1.15, df2 > 2 ? Math.min(50, mean * 4) : 8);
    drawChart(value => fDensity(value, df1, df2), x, Math.min(1e6, upper));
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(calculate, 0));
calculate();
