const MAX_INPUT_COUNT = 10;
const EPSILON = 1e-9;

function showOutput(message) {
    document.getElementById("simplexOutput").textContent = message;
}

function getCount(id, label) {
    const value = Number(document.getElementById(id).value);
    if (!Number.isInteger(value) || value < 1 || value > MAX_INPUT_COUNT) {
        throw new Error(`أدخل عدد ${label} صحيحًا بين 1 و${MAX_INPUT_COUNT}.`);
    }
    return value;
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function generateProductsBtn() {
    const productsContainer = document.getElementById("productsContainer");
    try {
        const count = getCount("productsCount", "المتغيرات");
        productsContainer.innerHTML = "";

        for (let index = 0; index < count; index++) {
            const group = document.createElement("div");
            group.className = "product-item";
            group.innerHTML = `
                <div>
                    <label for="variableName${index}">اسم المتغير ${index + 1}</label>
                    <input id="variableName${index}" class="product-name" type="text" value="x${index + 1}" aria-label="اسم المتغير ${index + 1}">
                </div>
                <div>
                    <label for="objectiveCoefficient${index}">معامل التكلفة للمتغير ${index + 1}</label>
                    <input id="objectiveCoefficient${index}" class="product-coef" type="number" min="0" step="any" placeholder="مثال: 3" aria-label="معامل تكلفة المتغير ${index + 1}">
                </div>
            `;
            productsContainer.appendChild(group);
        }

        document.getElementById("constraintsContainer").innerHTML = "";
        showOutput("أدخل معاملات التكلفة ثم أنشئ حقول القيود.");
    } catch (error) {
        alert(error.message);
    }
}

function readVariables() {
    const groups = document.querySelectorAll("#productsContainer .product-item");
    if (!groups.length) {
        throw new Error("أنشئ حقول المتغيرات أولًا.");
    }

    return Array.from(groups, (group, index) => {
        const name = group.querySelector(".product-name").value.trim() || `x${index + 1}`;
        const rawCoefficient = group.querySelector(".product-coef").value;
        const coefficient = Number(rawCoefficient);
        if (rawCoefficient === "" || !Number.isFinite(coefficient) || coefficient < 0) {
            throw new Error(`أدخل معامل تكلفة غير سالب للمتغير ${name}.`);
        }
        return { name, coefficient };
    });
}

function generateConstraintsBtn() {
    const constraintsContainer = document.getElementById("constraintsContainer");
    try {
        const variables = readVariables();
        const count = getCount("constraintsCount", "القيود");
        constraintsContainer.innerHTML = "";

        const header = document.createElement("div");
        header.className = "constraint-row constraint-header";
        header.innerHTML = variables.map(variable =>
            `<div class="constraint-cell"><strong>${escapeHtml(variable.name)}</strong></div>`
        ).join("") + '<div class="constraint-cell"><strong>الحد الأدنى</strong></div>';
        constraintsContainer.appendChild(header);

        for (let rowIndex = 0; rowIndex < count; rowIndex++) {
            const row = document.createElement("div");
            row.className = "constraint-row";
            row.innerHTML = variables.map((variable, variableIndex) => `
                <div class="constraint-cell">
                    <label for="constraint${rowIndex}Variable${variableIndex}">${escapeHtml(variable.name)}</label>
                    <input id="constraint${rowIndex}Variable${variableIndex}" type="number" class="constraint-value" step="any" placeholder="المعامل">
                </div>
            `).join("") + `
                <div class="constraint-cell">
                    <label for="constraintLimit${rowIndex}">حد القيد ${rowIndex + 1} (≥)</label>
                    <input id="constraintLimit${rowIndex}" type="number" class="constraint-limit" step="any" placeholder="الحد الأدنى">
                </div>
            `;
            constraintsContainer.appendChild(row);
        }

        showOutput("أدخل معاملات القيود وحدودها، ثم اضغط على حساب أقل تكلفة.");
    } catch (error) {
        alert(error.message);
    }
}

function readModel() {
    const variables = readVariables();
    const rows = Array.from(document.querySelectorAll("#constraintsContainer .constraint-row:not(.constraint-header)"));
    if (!rows.length) {
        throw new Error("أنشئ حقول القيود أولًا.");
    }

    const matrix = rows.map((row, rowIndex) => {
        const inputs = Array.from(row.querySelectorAll(".constraint-value"));
        if (inputs.length !== variables.length) {
            throw new Error("عدد معاملات القيد لا يطابق عدد المتغيرات. أعد إنشاء القيود.");
        }
        return inputs.map((input, columnIndex) => {
            const value = Number(input.value);
            if (input.value === "" || !Number.isFinite(value)) {
                throw new Error(`أدخل قيمة صحيحة لمعامل المتغير ${variables[columnIndex].name} في القيد ${rowIndex + 1}.`);
            }
            return value;
        });
    });

    const rhs = rows.map((row, index) => {
        const input = row.querySelector(".constraint-limit");
        const value = Number(input.value);
        if (!input || input.value === "" || !Number.isFinite(value)) {
            throw new Error(`أدخل حدًا أدنى صحيحًا للقيد ${index + 1}.`);
        }
        return value;
    });

    return { variables, objective: variables.map(variable => variable.coefficient), matrix, rhs };
}

// حل مسألة تعظيم قيودها من النوع ≤ باستخدام جدول Simplex القياسي.
function simplexMaximize(objective, matrix, rhs) {
    const constraintCount = matrix.length;
    const variableCount = objective.length;
    const tableau = matrix.map((row, index) => [
        ...row,
        ...Array.from({ length: constraintCount }, (_, slackIndex) => slackIndex === index ? 1 : 0),
        rhs[index]
    ]);
    tableau.push([...objective.map(value => -value), ...Array(constraintCount).fill(0), 0]);

    function pivot(rowIndex, columnIndex) {
        const pivotValue = tableau[rowIndex][columnIndex];
        for (let column = 0; column < tableau[rowIndex].length; column++) {
            tableau[rowIndex][column] /= pivotValue;
        }
        for (let currentRow = 0; currentRow < tableau.length; currentRow++) {
            if (currentRow === rowIndex) continue;
            const factor = tableau[currentRow][columnIndex];
            for (let column = 0; column < tableau[currentRow].length; column++) {
                tableau[currentRow][column] -= factor * tableau[rowIndex][column];
            }
        }
    }

    let iterations = 0;
    const iterationLimit = 10000;
    while (true) {
        const objectiveRow = tableau[constraintCount];
        let enteringColumn = -1;
        for (let column = 0; column < variableCount + constraintCount; column++) {
            if (objectiveRow[column] < -EPSILON) {
                enteringColumn = column;
                break;
            }
        }
        if (enteringColumn === -1) break;
        if (++iterations > iterationLimit) {
            throw new Error("تجاوز الحل الحد الأقصى للتكرارات؛ تحقق من بيانات المسألة.");
        }

        let leavingRow = -1;
        let minimumRatio = Infinity;
        for (let row = 0; row < constraintCount; row++) {
            const coefficient = tableau[row][enteringColumn];
            if (coefficient > EPSILON) {
                const ratio = tableau[row][variableCount + constraintCount] / coefficient;
                if (ratio < minimumRatio - EPSILON) {
                    minimumRatio = ratio;
                    leavingRow = row;
                }
            }
        }
        if (leavingRow === -1) {
            throw new Error("المسألة الأصلية غير ممكنة: لا يوجد حل يحقق جميع القيود.");
        }
        pivot(leavingRow, enteringColumn);
    }

    const solution = Array(variableCount).fill(0);
    for (let column = 0; column < variableCount; column++) {
        let basicRow = -1;
        let isBasic = true;
        for (let row = 0; row < constraintCount; row++) {
            const value = tableau[row][column];
            if (Math.abs(value - 1) <= EPSILON) {
                if (basicRow !== -1) isBasic = false;
                basicRow = row;
            } else if (Math.abs(value) > EPSILON) {
                isBasic = false;
            }
        }
        if (isBasic && basicRow !== -1) {
            solution[column] = tableau[basicRow][variableCount + constraintCount];
        }
    }

    return { solution, tableau };
}

function solveMinimization(model) {
    const variableCount = model.objective.length;
    const constraintCount = model.matrix.length;
    const dualMatrix = Array.from({ length: variableCount }, (_, variableIndex) =>
        model.matrix.map(row => row[variableIndex])
    );

    // Dual: maximize b·y subject to Aᵀy ≤ c and y ≥ 0.
    const dualResult = simplexMaximize(model.rhs, dualMatrix, model.objective);
    const primalSolution = Array.from({ length: variableCount }, (_, variableIndex) => {
        const value = dualResult.tableau[variableCount][constraintCount + variableIndex];
        return Math.abs(value) < EPSILON ? 0 : value;
    });

    const objectiveValue = model.objective.reduce((total, coefficient, index) =>
        total + coefficient * primalSolution[index], 0
    );
    return { solution: primalSolution, objectiveValue, dualSolution: dualResult.solution };
}

function formatNumber(value) {
    return (Math.abs(value) < 0.0005 ? 0 : value).toFixed(2);
}

function solveSimplexFromForm() {
    try {
        const model = readModel();
        const result = solveMinimization(model);
        const solutionText = model.variables.map((variable, index) =>
            `${variable.name} = ${formatNumber(result.solution[index])}`
        ).join("\n");
        const objectiveText = model.variables.map((variable, index) =>
            `${variable.coefficient} × ${variable.name}`
        ).join(" + ");

        showOutput(`دالة الهدف: Min Z = ${objectiveText}\n\nالحل الأمثل:\n${solutionText}\n\nأقل قيمة للتكلفة Z = ${formatNumber(result.objectiveValue)}`);
    } catch (error) {
        showOutput(`تعذر حساب الحل: ${error.message}`);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    generateProductsBtn();
    generateConstraintsBtn();
});
