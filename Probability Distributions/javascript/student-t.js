'use strict';

const form = document.getElementById('t-form');
const errorBox = document.getElementById('error');

// تقريب Lanczos لحساب ln Gamma للأعداد الموجبة.
function logGamma(z) {
    const coefficients = [
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.984369578019572e-6,
        1.5056327351493116e-7
    ];

    if (z < 0.5) {
        return Math.log(Math.PI) - Math.log(Math.sin(Math.PI * z)) - logGamma(1 - z);
    }

    z -= 1;
    let sum = coefficients[0];
    for (let i = 1; i < coefficients.length; i++) {
        sum += coefficients[i] / (z + i);
    }
    const t = z + 7.5;
    return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(sum);
}

// الكسر المستمر المستخدم في دالة بيتا غير المكتملة.
function betaContinuedFraction(a, b, x) {
    const maxIterations = 300;
    const epsilon = 3e-14;
    const tiny = 1e-300;
    const qab = a + b;
    const qap = a + 1;
    const qam = a - 1;
    let c = 1;
    let d = 1 - qab * x / qap;
    if (Math.abs(d) < tiny) d = tiny;
    d = 1 / d;
    let h = d;

    for (let m = 1; m <= maxIterations; m++) {
        const m2 = 2 * m;
        let aa = m * (b - m) * x / ((qam + m2) * (a + m2));
        d = 1 + aa * d;
        if (Math.abs(d) < tiny) d = tiny;
        c = 1 + aa / c;
        if (Math.abs(c) < tiny) c = tiny;
        d = 1 / d;
        h *= d * c;

        aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2));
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

    const factor = Math.exp(
        logGamma(a + b) - logGamma(a) - logGamma(b) +
        a * Math.log(x) + b * Math.log1p(-x)
    );

    const value = x < (a + 1) / (a + b + 2)
        ? factor * betaContinuedFraction(a, b, x) / a
        : 1 - factor * betaContinuedFraction(b, a, 1 - x) / b;
    return Math.max(0, Math.min(1, value));
}

// احتمال الذيل الأيمن لتوزيع ت.
function tRightTail(t, df) {
    if (t === 0) return 0.5;
    if (t < 0) return 1 - tRightTail(-t, df);
    const x = df / (df + t * t);
    return 0.5 * regularizedBeta(x, df / 2, 0.5);
}

function tCDF(t, df) {
    if (t === 0) return 0.5;
    return t > 0 ? 1 - tRightTail(t, df) : tRightTail(-t, df);
}

function tDensity(t, df) {
    const logCoefficient = logGamma((df + 1) / 2) - logGamma(df / 2)
        - 0.5 * Math.log(df * Math.PI);
    return Math.exp(logCoefficient - (df + 1) / 2 * Math.log1p(t * t / df));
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

// رسم منحنى الكثافة والمساحة إلى يسار t باستخدام SVG.
function drawChart(df, selectedT) {
    const container = document.getElementById('chart');
    const width = 680;
    const height = 280;
    const left = 42;
    const right = 20;
    const top = 15;
    const bottom = 40;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const limit = Math.max(4, Math.min(10, 4 * Math.sqrt(df / Math.max(1, df - 2))));
    const minT = -limit;
    const maxT = limit;
    const baseline = top + plotHeight;
    const peak = tDensity(0, df);
    const sx = value => left + (value - minT) / (maxT - minT) * plotWidth;
    const sy = value => baseline - tDensity(value, df) / peak * plotHeight * 0.88;
    const clipped = Math.max(minT, Math.min(maxT, selectedT));
    const curve = [];
    const shade = [`M${left},${baseline}`];
    const samples = 240;

    for (let i = 0; i <= samples; i++) {
        const value = minT + (maxT - minT) * i / samples;
        curve.push(`${i === 0 ? 'M' : 'L'}${sx(value).toFixed(2)},${sy(value).toFixed(2)}`);
        const shadedT = minT + (clipped - minT) * i / samples;
        shade.push(`L${sx(shadedT).toFixed(2)},${sy(shadedT).toFixed(2)}`);
    }
    shade.push(`L${sx(clipped)},${baseline} Z`);

    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">`];
    for (let i = 0; i <= 4; i++) {
        const y = top + i * plotHeight / 4;
        parts.push(`<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#35445d" stroke-dasharray="3 5"/>`);
    }
    parts.push(`<path d="${shade.join(' ')}" fill="#a795ff" fill-opacity="0.38"/>`);
    parts.push(`<path d="${curve.join(' ')}" fill="none" stroke="#54d9d0" stroke-width="3"/>`);
    parts.push(`<line x1="${sx(clipped)}" y1="${top}" x2="${sx(clipped)}" y2="${baseline}" stroke="#bbaaff" stroke-width="2" stroke-dasharray="5 5"/>`);
    for (const tick of [-limit, -limit / 2, 0, limit / 2, limit]) {
        parts.push(`<text x="${sx(tick)}" y="${height - 17}" text-anchor="middle" fill="#a9b9d1" font-size="11">${Number(tick.toFixed(2))}</text>`);
    }
    parts.push('</svg>');
    container.innerHTML = parts.join('');
    document.getElementById('chart-note').textContent = selectedT < minT || selectedT > maxT
        ? 'قيمة t خارج نطاق الرسم؛ الحسابات تشمل القيمة كاملة، والخط المتقطع عند حافة النطاق المعروض.'
        : 'المنطقة البنفسجية تمثل P(T ≤ t)، والخط المتقطع يحدد قيمة t.';
}

function calculate(event) {
    if (event) event.preventDefault();
    errorBox.textContent = '';
    const dfInput = document.getElementById('df');
    const tInput = document.getElementById('tValue');
    const aInput = document.getElementById('a');
    const bInput = document.getElementById('b');
    const df = Number(dfInput.value);
    const t = Number(tInput.value);
    const aFilled = aInput.value.trim() !== '';
    const bFilled = bInput.value.trim() !== '';
    const a = Number(aInput.value);
    const b = Number(bInput.value);

    if (dfInput.value.trim() === '' || tInput.value.trim() === '' ||
        !Number.isInteger(df) || df < 1 || df > 100000 ||
        !Number.isFinite(t) || Math.abs(t) > 1e6 ||
        aFilled !== bFilled ||
        (aFilled && (!Number.isFinite(a) || !Number.isFinite(b) || a > b ||
            Math.abs(a) > 1e6 || Math.abs(b) > 1e6))) {
        errorBox.textContent = 'أدخل df عددًا صحيحًا بين 1 و100000، وt قيمة عددية. إذا استخدمت الفترة، أدخل a وb معًا بحيث a ≤ b. قيم t والحدود حتى مليون بالقيمة المطلقة.';
        return;
    }

    const right = tRightTail(t, df);
    const left = tCDF(t, df);
    const twoTailed = Math.min(1, 2 * tRightTail(Math.abs(t), df));
    let between = null;
    if (aFilled) {
        between = a >= 0
            ? tRightTail(a, df) - tRightTail(b, df)
            : b <= 0
                ? tCDF(b, df) - tCDF(a, df)
                : tCDF(b, df) - tCDF(a, df);
        between = Math.max(0, Math.min(1, between));
    }

    setResult('left', left);
    setResult('right', right);
    setResult('twoTailed', twoTailed);
    setResult('between', between);
    setResult('mean', df > 1 ? 0 : null);
    setResult('variance', df > 2 ? df / (df - 2) : df === 2 ? Infinity : null);
    drawChart(df, t);
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(calculate, 0));
calculate();
