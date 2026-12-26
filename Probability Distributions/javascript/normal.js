'use strict';

const form = document.getElementById('normal-form');
const errorBox = document.getElementById('error');

// تقريب دالة التوزيع الطبيعي القياسي بدقة عملية جيدة.
// نحسب ذيل التوزيع مباشرة لتقليل فقدان الدقة في الاحتمالات الصغيرة.
function standardNormalTail(z) {
    if (z === 0) return 0.5;
    if (z < 0) return 1 - standardNormalTail(-z);
    const t = 1 / (1 + 0.2316419 * z);
    const polynomial = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    const tail = Math.exp(-z * z / 2) / Math.sqrt(2 * Math.PI) * polynomial;
    return Math.max(0, Math.min(1, tail));
}

function standardNormalCDF(z) {
    if (z === 0) return 0.5;
    return z > 0 ? 1 - standardNormalTail(z) : standardNormalTail(-z);
}

function formatNumber(value) {
    if (value === 0) return '0';
    if (Math.abs(value) < 1e-6) return value.toExponential(5);
    return Number(value.toPrecision(9)).toString();
}

function setResult(id, value) {
    document.getElementById(id).textContent = value === null ? 'غير محدد' : formatNumber(value);
}

function drawChart(mu, sigma, x) {
    const container = document.getElementById('chart');
    const width = 680;
    const height = 280;
    const left = 42;
    const right = 20;
    const top = 15;
    const bottom = 40;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const xMin = mu - 4 * sigma;
    const xMax = mu + 4 * sigma;
    const baseline = top + plotHeight;
    const density = value => Math.exp(-0.5 * ((value - mu) / sigma) ** 2);
    const screenX = value => left + (value - xMin) / (xMax - xMin) * plotWidth;
    const screenY = value => baseline - density(value) * plotHeight * 0.88;
    const curve = [];
    const shade = [];
    const samples = 240;

    for (let i = 0; i <= samples; i++) {
        const value = xMin + (xMax - xMin) * i / samples;
        curve.push(`${i === 0 ? 'M' : 'L'}${screenX(value).toFixed(2)},${screenY(value).toFixed(2)}`);
    }

    const clippedX = Math.max(xMin, Math.min(xMax, x));
    shade.push(`M${left},${baseline}`);
    for (let i = 0; i <= samples; i++) {
        const value = xMin + (clippedX - xMin) * i / samples;
        shade.push(`L${screenX(value).toFixed(2)},${screenY(value).toFixed(2)}`);
    }
    shade.push(`L${screenX(clippedX)},${baseline} Z`);

    const lines = [`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" aria-hidden="true">`];
    for (let i = 0; i <= 4; i++) {
        const y = top + i * plotHeight / 4;
        lines.push(`<line x1="${left}" y1="${y}" x2="${width - right}" y2="${y}" stroke="#35445d" stroke-dasharray="3 5"/>`);
    }
    lines.push(`<path d="${shade.join(' ')}" fill="#a795ff" fill-opacity="0.38"/>`);
    lines.push(`<path d="${curve.join(' ')}" fill="none" stroke="#54d9d0" stroke-width="3"/>`);
    lines.push(`<line x1="${screenX(clippedX)}" y1="${top}" x2="${screenX(clippedX)}" y2="${baseline}" stroke="#bbaaff" stroke-width="2" stroke-dasharray="5 5"/>`);
    for (const offset of [-3, -2, -1, 0, 1, 2, 3]) {
        const value = mu + offset * sigma;
        const label = offset === 0 ? 'μ' : `${offset > 0 ? '+' : ''}${offset}σ`;
        lines.push(`<text x="${screenX(value)}" y="${height - 17}" fill="#a9b9d1" font-size="12" text-anchor="middle">${label}</text>`);
    }
    lines.push('</svg>');
    container.innerHTML = lines.join('');
    document.getElementById('chart-note').textContent = x < xMin || x > xMax
        ? 'القيمة x خارج نطاق الرسم (μ ± 4σ)، لكن الاحتمال المحسوب يشملها.'
        : `المتوسط = ${formatNumber(mu)}، الانحراف المعياري = ${formatNumber(sigma)}، والقيمة المختارة x = ${formatNumber(x)}.`;
}

function calculate(event) {
    if (event) event.preventDefault();
    errorBox.textContent = '';
    const ids = ['mu', 'sigma', 'x', 'a', 'b'];
    const inputs = Object.fromEntries(ids.map(id => [id, document.getElementById(id)]));
    const mu = Number(inputs.mu.value);
    const sigma = Number(inputs.sigma.value);
    const x = Number(inputs.x.value);
    const aProvided = inputs.a.value.trim() !== '';
    const bProvided = inputs.b.value.trim() !== '';
    const a = Number(inputs.a.value);
    const b = Number(inputs.b.value);

    if ([inputs.mu, inputs.sigma, inputs.x].some(input => input.value.trim() === '') ||
        ![mu, sigma, x].every(Number.isFinite) || sigma <= 0 ||
        sigma < 1e-6 || sigma > 1e9 || Math.abs(mu) > 1e9 || Math.abs(x) > 1e9 ||
        aProvided !== bProvided || (aProvided && (!Number.isFinite(a) || !Number.isFinite(b) || a > b || Math.abs(a) > 1e9 || Math.abs(b) > 1e9))) {
        errorBox.textContent = 'أدخل قيمًا صحيحة: σ أكبر من صفر، وإذا أدخلت حدود الفترة فاكتب a وb معًا بحيث a ≤ b. القيم المطلقة حتى مليار.';
        return;
    }

    const z = (x - mu) / sigma;
    const cdf = standardNormalCDF(z);
    const right = standardNormalTail(z);
    let between = null;
    if (aProvided) {
        const za = (a - mu) / sigma;
        const zb = (b - mu) / sigma;
        // استخدام ذيول التوزيع في الطرف الأيمن يقلل إلغاء الأرقام المتقاربة.
        between = za >= 0 ? standardNormalTail(za) - standardNormalTail(zb)
            : zb <= 0 ? standardNormalCDF(zb) - standardNormalCDF(za)
            : standardNormalCDF(zb) - standardNormalCDF(za);
        between = Math.max(0, Math.min(1, between));
    }

    setResult('cdf', cdf);
    setResult('right', right);
    setResult('between', between);
    setResult('zscore', z);
    setResult('variance', sigma * sigma);
    setResult('density', Math.exp(-z * z / 2) / (sigma * Math.sqrt(2 * Math.PI)));
    drawChart(mu, sigma, x);
}

form.addEventListener('submit', calculate);
form.addEventListener('reset', () => setTimeout(calculate, 0));
calculate();
