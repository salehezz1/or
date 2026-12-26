'use strict';

const form = document.getElementById('poisson-form');
const errorBox = document.getElementById('error');

// حساب P(X=k) باللوغاريتم لتجنب مشكلات المضروب والقيم الصغيرة.
function poissonProbabilities(lambda, maxK = 1000) {
    const probabilities = new Array(maxK + 1).fill(0);
    if (lambda === 0) {
        probabilities[0] = 1;
        return probabilities;
    }

    let logFactorial = 0;
    for (let k = 0; k <= maxK; k++) {
        if (k > 0) logFactorial += Math.log(k);
        const logProbability = -lambda + k * Math.log(lambda) - logFactorial;
        probabilities[k] = Math.exp(logProbability);
    }
    return probabilities;
}

function formatNumber(value) {
    if (value === 0) return '0';
    if (value >= 1 - 1e-12 && value <= 1 + 1e-12) return '1';
    if (Math.abs(value) < 1e-6) return value.toExponential(5);
    return Number(value.toPrecision(9)).toString();
}

function setResult(id, value) {
    document.getElementById(id).textContent = formatNumber(value);
}

// عند زيادة λ نعرض نطاقًا قريبًا من المتوسط للحفاظ على وضوح الرسم.
function drawChart(probabilities, lambda, selectedX) {
    const container = document.getElementById('chart');
    const spread = Math.max(12, Math.ceil(4 * Math.sqrt(lambda)));
    const start = Math.max(0, Math.floor(lambda) - spread);
    const end = Math.min(1000, Math.ceil(lambda) + spread);
    const maxBars = 45;
    const step = Math.max(1, Math.ceil((end - start + 1) / maxBars));
    const bars = [];

    for (let first = start; first <= end; first += step) {
        const last = Math.min(end, first + step - 1);
        let probability = 0;
        for (let k = first; k <= last; k++) probability += probabilities[k];
        bars.push({ first, last, probability, selected: selectedX >= first && selectedX <= last });
    }

    const width = 680;
    const height = 255;
    const left = 55;
    const top = 15;
    const plotW = 610;
    const plotH = 195;
    const max = Math.max(...bars.map(bar => bar.probability), 1e-12);
    const slot = plotW / bars.length;
    const parts = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">`];

    for (let i = 0; i <= 4; i++) {
        const y = top + i * plotH / 4;
        const label = formatNumber(max * (1 - i / 4));
        parts.push(`<line x1="${left}" y1="${y}" x2="${left + plotW}" y2="${y}" stroke="#35445d" stroke-dasharray="3 5"/>`);
        parts.push(`<text x="${left - 6}" y="${y + 4}" text-anchor="end" fill="#91a5c0" font-size="10">${label}</text>`);
    }

    bars.forEach((bar, i) => {
        const h = bar.probability / max * plotH;
        const x = left + i * slot + 1.5;
        const y = top + plotH - h;
        const w = Math.max(1, slot - 3);
        const color = bar.selected ? '#a795ff' : '#54d9d0';
        const label = bar.first === bar.last ? String(bar.first) : `${bar.first}–${bar.last}`;
        parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${color}"><title>${label}: ${formatNumber(bar.probability)}</title></rect>`);
        if (bars.length <= 15 || i % Math.ceil(bars.length / 9) === 0 || i === bars.length - 1) {
            parts.push(`<text x="${x + w / 2}" y="${height - 18}" text-anchor="middle" fill="#a9b9d1" font-size="10">${label}</text>`);
        }
    });
    parts.push('</svg>');
    container.innerHTML = parts.join('');
    document.getElementById('chart-note').textContent = selectedX < start || selectedX > end
        ? `يعرض الرسم النطاق من ${start} إلى ${end} حول المتوسط. قيمة x المختارة خارج النطاق المعروض، لكن الحسابات تشملها.`
        : step === 1
            ? 'العمود البنفسجي يمثل قيمة x المختارة.'
            : `كل عمود يجمع حتى ${step} قيم متتالية، والعمود البنفسجي يحتوي على x المختارة.`;
}

function calculate(event) {
    if (event) event.preventDefault();
    errorBox.textContent = '';
    const lambdaInput = document.getElementById('lambda');
    const xInput = document.getElementById('x');
    const lambda = Number(lambdaInput.value);
    const x = Number(xInput.value);

    if (lambdaInput.value.trim() === '' || xInput.value.trim() === '' ||
        !Number.isFinite(lambda) || lambda < 0 || lambda > 500 ||
        !Number.isInteger(x) || x < 0 || x > 1000) {
        errorBox.textContent = 'أدخل λ بين 0 و500، وx عددًا صحيحًا بين 0 و1000.';
        return;
    }

    const probabilities = poissonProbabilities(lambda);
    let lessThan = 0;
    let atMost = 0;
    let atLeast = 0;
    for (let k = 0; k < probabilities.length; k++) {
        if (k < x) lessThan += probabilities[k];
        if (k <= x) atMost += probabilities[k];
        if (k >= x) atLeast += probabilities[k];
    }

    setResult('exact', probabilities[x]);
    setResult('cdf', Math.min(1, atMost));
    setResult('atleast', Math.min(1, atLeast));
    setResult('mean', lambda);
    setResult('variance', lambda);
    setResult('sd', Math.sqrt(lambda));
    drawChart(probabilities, lambda, x);
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(calculate, 0));
calculate();
