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

// دالة جاما غير المكتملة المنتظمة P(a,x) وQ(a,x).
function gammaPQ(a, x) {
    if (x <= 0) return { p: 0, q: 1 };
    const factor = Math.exp(-x + a * Math.log(x) - logGamma(a));
    const epsilon = 2e-14;
    const tiny = 1e-300;
    if (x < a + 1) {
        let sum = 1 / a;
        let term = sum;
        for (let n = 1; n <= 10000; n++) {
            term *= x / (a + n);
            sum += term;
            if (Math.abs(term) < Math.abs(sum) * epsilon) break;
        }
        const p = Math.max(0, Math.min(1, sum * factor));
        return { p, q: Math.max(0, 1 - p) };
    }
    let b = x + 1 - a;
    let c = 1 / tiny;
    let d = 1 / (Math.abs(b) < tiny ? tiny : b);
    let h = d;
    for (let i = 1; i <= 10000; i++) {
        const an = -i * (i - a);
        b += 2;
        d = an * d + b;
        if (Math.abs(d) < tiny) d = tiny;
        c = b + an / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        const delta = d * c;
        h *= delta;
        if (Math.abs(delta - 1) < epsilon) break;
    }
    const q = Math.max(0, Math.min(1, factor * h));
    return { p: Math.max(0, 1 - q), q };
}

function chiDensity(x, df) {
    if (x <= 0) {
        if (df < 2) return Infinity;
        return df === 2 ? 0.5 : 0;
    }
    const a = df / 2;
    return Math.exp((a - 1) * Math.log(x) - x / 2 - a * Math.log(2) - logGamma(a));
}

function calculate(event) {
    if (event) event.preventDefault();
    const values = readInputs(['df']);
    if (!values) return;
    const { df, x, a, b, interval } = values;
    const result = gammaPQ(df / 2, x / 2);
    let between = null;
    if (interval) {
        const low = gammaPQ(df / 2, a / 2);
        const high = gammaPQ(df / 2, b / 2);
        between = high.p > 0.5 && low.p > 0.5 ? low.q - high.q : high.p - low.p;
        between = Math.max(0, Math.min(1, between));
    }
    setResult('left', result.p);
    setResult('right', result.q);
    setResult('between', between);
    setResult('mean', df);
    setResult('variance', 2 * df);
    setResult('density', chiDensity(x, df));
    drawChart(value => chiDensity(value, df), x, Math.max(x * 1.15, df + 4 * Math.sqrt(2 * df), 4));
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(calculate, 0));
calculate();
