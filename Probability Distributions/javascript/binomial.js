'use strict';

const form = document.getElementById('binomial-form');
const errorBox = document.getElementById('error');

// تحسب جميع الاحتمالات باستخدام لوغاريتم المضروب لتجنب الأعداد الضخمة.
function binomialProbabilities(n, p) {
    const values = new Array(n + 1).fill(0);
    if (p === 0) {
        values[0] = 1;
        return values;
    }
    if (p === 1) {
        values[n] = 1;
        return values;
    }

    const logs = new Float64Array(n + 1);
    for (let i = 1; i <= n; i++) {
        logs[i] = logs[i - 1] + Math.log(i);
    }

    const logP = Math.log(p);
    const logQ = Math.log1p(-p);
    let total = 0;
    for (let k = 0; k <= n; k++) {
        const logValue = logs[n] - logs[k] - logs[n - k]
            + k * logP + (n - k) * logQ;
        values[k] = Math.exp(logValue);
        total += values[k];
    }
    // تصحيح التقريب العددي بحيث يكون مجموع الاحتمالات 1.
    return values.map(value => value / total);
}

function formatNumber(value) {
    if (value === 0) return '0';
    if (value === 1) return '1';
    if (Math.abs(value) < 0.000001) return value.toExponential(5);
    return Number(value.toPrecision(9)).toString();
}

function setResult(id, value) {
    document.getElementById(id).textContent = formatNumber(value);
}

// رسم أعمدة الاحتمالات في SVG، مع تمييز قيمة x.
function drawChart(values, selectedX) {
    const container = document.getElementById('chart');
    const n = values.length - 1;
    const maxBars = 45;
    const step = Math.max(1, Math.ceil((n + 1) / maxBars));
    const bars = [];
    for (let start = 0; start <= n; start += step) {
        const end = Math.min(n, start + step - 1);
        const probability = values.slice(start, end + 1).reduce((a, b) => a + b, 0);
        bars.push({ start, end, probability, selected: selectedX >= start && selectedX <= end });
    }

    const width = 680;
    const height = 255;
    const left = 42;
    const right = 15;
    const top = 15;
    const bottom = 40;
    const plotW = width - left - right;
    const plotH = height - top - bottom;
    const max = Math.max(...bars.map(b => b.probability), 0.0000001);
    const gap = 3;
    const slot = plotW / bars.length;
    const rectW = Math.max(1, slot - gap);
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">`];

    for (let i = 0; i <= 4; i++) {
        const y = top + i * plotH / 4;
        const label = formatNumber(max * (1 - i / 4));
        parts.push(`<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#35445d" stroke-dasharray="3 5"/>`);
        parts.push(`<text x="${left - 6}" y="${y + 4}" text-anchor="end" fill="#91a5c0" font-size="10">${label}</text>`);
    }

    bars.forEach((bar, i) => {
        const h = (bar.probability / max) * plotH;
        const x = left + i * slot + gap / 2;
        const y = top + plotH - h;
        const color = bar.selected ? '#a795ff' : '#54d9d0';
        const title = bar.start === bar.end ? `X = ${bar.start}` : `X من ${bar.start} إلى ${bar.end}`;
        parts.push(`<rect x="${x}" y="${y}" width="${rectW}" height="${h}" rx="2" fill="${color}"><title>${title}: ${formatNumber(bar.probability)}</title></rect>`);
        if (bars.length <= 15 || i % Math.ceil(bars.length / 9) === 0 || i === bars.length - 1) {
            parts.push(`<text x="${x + rectW / 2}" y="${height - 17}" text-anchor="middle" fill="#a9b9d1" font-size="10">${bar.start === bar.end ? bar.start : bar.start + '–' + bar.end}</text>`);
        }
    });
    parts.push('</svg>');
    container.innerHTML = parts.join('');
    document.getElementById('chart-note').textContent = step === 1
        ? 'العمود البنفسجي يمثل قيمة x المختارة.'
        : `لأن n كبير، كل عمود يجمع احتمالات حتى ${step} قيم متتالية. العمود البنفسجي يحتوي على x المختارة.`;
}

function calculate(event) {
    if (event) event.preventDefault();
    errorBox.textContent = '';
    const nInput = document.getElementById('n');
    const pInput = document.getElementById('p');
    const xInput = document.getElementById('x');
    const n = Number(nInput.value);
    const p = Number(pInput.value);
    const x = Number(xInput.value);

    if ([nInput, pInput, xInput].some(input => input.value.trim() === '') ||
        !Number.isInteger(n) || n < 0 || n > 1000 ||
        !Number.isFinite(p) || p < 0 || p > 1 ||
        !Number.isInteger(x) || x < 0 || x > n) {
        errorBox.textContent = 'تأكد أن n عدد صحيح من 0 إلى 1000، وأن p بين 0 و1، وأن x عدد صحيح بين 0 وn.';
        return;
    }

    const values = binomialProbabilities(n, p);
    const exact = values[x];
    const cumulative = values.slice(0, x + 1).reduce((a, b) => a + b, 0);
    const atLeast = values.slice(x).reduce((a, b) => a + b, 0);
    const mean = n * p;
    const variance = n * p * (1 - p);

    setResult('exact', exact);
    setResult('cdf', Math.min(1, cumulative));
    setResult('atleast', Math.min(1, atLeast));
    setResult('mean', mean);
    setResult('variance', variance);
    setResult('sd', Math.sqrt(variance));
    drawChart(values, x);
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(() => calculate(), 0));
calculate();
