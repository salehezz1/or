(() => {
    const rowCountInput = document.getElementById('row-count');
    const columnCountInput = document.getElementById('column-count');
    const objectiveInput = document.getElementById('objective');
    const matrix = document.getElementById('assignment-matrix');
    const message = document.getElementById('form-message');
    const results = document.getElementById('results');
    const resultBody = document.getElementById('result-assignments');
    const numberFormat = new Intl.NumberFormat('ar', { maximumFractionDigits: 4 });

    function currentValues() {
        return {
            rowNames: Array.from(matrix.querySelectorAll('[data-row-name]'), (input) => input.value),
            columnNames: Array.from(matrix.querySelectorAll('[data-column-name]'), (input) => input.value),
            values: Array.from(matrix.querySelectorAll('tbody tr'), (row) =>
                Array.from(row.querySelectorAll('[data-cost]'), (input) => input.value))
        };
    }

    function makeInput({ value = '', placeholder = '', label, className = '', type = 'text', datasetKey }) {
        const input = document.createElement('input');
        input.type = type;
        input.value = value;
        input.placeholder = placeholder;
        input.setAttribute('aria-label', label);
        input.className = className;
        if (type === 'number') {
            input.step = 'any';
            input.inputMode = 'decimal';
        }
        input.dataset[datasetKey] = 'true';
        return input;
    }

    function buildMatrix(preserved = currentValues()) {
        const rows = Number(rowCountInput.value);
        const columns = Number(columnCountInput.value);
        if (!Number.isInteger(rows) || !Number.isInteger(columns) || rows < 1 || columns < 1 || rows > 12 || columns > 12) {
            showMessage('أدخل عددًا صحيحًا من 1 إلى 12 لكل من الأشخاص والمهام.');
            return false;
        }

        const head = matrix.querySelector('thead');
        const body = matrix.querySelector('tbody');
        head.replaceChildren();
        body.replaceChildren();

        const headerRow = document.createElement('tr');
        const corner = document.createElement('th');
        corner.scope = 'col';
        corner.textContent = 'الأشخاص ← / المهام ↓';
        headerRow.append(corner);
        for (let column = 0; column < columns; column += 1) {
            const th = document.createElement('th');
            th.scope = 'col';
            th.append(makeInput({
                value: preserved.columnNames[column] || `مهمة ${column + 1}`,
                label: `اسم المهمة ${column + 1}`,
                className: 'name-input column-name',
                datasetKey: 'columnName'
            }));
            headerRow.append(th);
        }
        head.append(headerRow);

        for (let row = 0; row < rows; row += 1) {
            const tr = document.createElement('tr');
            const rowHeading = document.createElement('th');
            rowHeading.scope = 'row';
            rowHeading.append(makeInput({
                value: preserved.rowNames[row] || `شخص ${row + 1}`,
                label: `اسم الشخص أو المورد ${row + 1}`,
                className: 'name-input row-name',
                datasetKey: 'rowName'
            }));
            tr.append(rowHeading);
            for (let column = 0; column < columns; column += 1) {
                const td = document.createElement('td');
                td.append(makeInput({
                    value: preserved.values[row]?.[column] ?? '',
                    placeholder: '—',
                    label: `قيمة إسناد ${row + 1} إلى المهمة ${column + 1}`,
                    className: 'value-input',
                    type: 'number',
                    datasetKey: 'cost'
                }));
                tr.append(td);
            }
            body.append(tr);
        }
        hideMessage();
        results.hidden = true;
        return true;
    }

    function showMessage(text) {
        message.textContent = text;
        message.hidden = false;
        results.hidden = true;
    }

    function hideMessage() {
        message.textContent = '';
        message.hidden = true;
    }

    // Hungarian algorithm for a square minimization matrix (1-indexed potentials).
    function hungarian(costs) {
        const size = costs.length;
        const u = Array(size + 1).fill(0);
        const v = Array(size + 1).fill(0);
        const matching = Array(size + 1).fill(0);
        const previous = Array(size + 1).fill(0);

        for (let row = 1; row <= size; row += 1) {
            matching[0] = row;
            let column0 = 0;
            const minValue = Array(size + 1).fill(Infinity);
            const used = Array(size + 1).fill(false);
            do {
                used[column0] = true;
                const row0 = matching[column0];
                let delta = Infinity;
                let column1 = 0;
                for (let column = 1; column <= size; column += 1) {
                    if (used[column]) continue;
                    const reducedCost = costs[row0 - 1][column - 1] - u[row0] - v[column];
                    if (reducedCost < minValue[column]) {
                        minValue[column] = reducedCost;
                        previous[column] = column0;
                    }
                    if (minValue[column] < delta) {
                        delta = minValue[column];
                        column1 = column;
                    }
                }
                for (let column = 0; column <= size; column += 1) {
                    if (used[column]) {
                        u[matching[column]] += delta;
                        v[column] -= delta;
                    } else {
                        minValue[column] -= delta;
                    }
                }
                column0 = column1;
            } while (matching[column0] !== 0);

            do {
                const column1 = previous[column0];
                matching[column0] = matching[column1];
                column0 = column1;
            } while (column0 !== 0);
        }

        const assignment = Array(size).fill(-1);
        for (let column = 1; column <= size; column += 1) {
            if (matching[column] !== 0) assignment[matching[column] - 1] = column - 1;
        }
        return assignment;
    }

    function solve() {
        hideMessage();
        const rows = Array.from(matrix.querySelectorAll('tbody tr'));
        const rowNames = Array.from(matrix.querySelectorAll('[data-row-name]'), (input) => input.value.trim());
        const columnNames = Array.from(matrix.querySelectorAll('[data-column-name]'), (input) => input.value.trim());
        const rawValues = rows.map((row) => Array.from(row.querySelectorAll('[data-cost]'), (input) => input.value.trim()));

        if (rawValues.some((row) => row.some((value) => value === '' || !Number.isFinite(Number(value))))) {
            showMessage('أكمل جميع قيم المصفوفة بأرقام صحيحة أو عشرية قبل الحساب.');
            return;
        }

        const values = rawValues.map((row) => row.map(Number));
        const originalRows = values.length;
        const originalColumns = values[0].length;
        const size = Math.max(originalRows, originalColumns);
        const isMaximization = objectiveInput.value === 'max';
        const maximum = Math.max(...values.flat());
        const costs = Array.from({ length: size }, (_, row) =>
            Array.from({ length: size }, (_, column) => {
                if (row >= originalRows || column >= originalColumns) return 0;
                return isMaximization ? maximum - values[row][column] : values[row][column];
            }));

        const assignment = hungarian(costs);
        const selected = [];
        for (let row = 0; row < originalRows; row += 1) {
            const column = assignment[row];
            if (column >= 0 && column < originalColumns) {
                selected.push({ row, column, value: values[row][column] });
            }
        }

        resultBody.replaceChildren();
        selected.forEach(({ row, column, value }) => {
            const tr = document.createElement('tr');
            [rowNames[row] || `شخص ${row + 1}`, columnNames[column] || `مهمة ${column + 1}`, numberFormat.format(value)].forEach((text) => {
                const td = document.createElement('td');
                td.textContent = text;
                tr.append(td);
            });
            resultBody.append(tr);
        });

        const total = selected.reduce((sum, item) => sum + item.value, 0);
        document.getElementById('total-label').textContent = isMaximization ? 'إجمالي الربح' : 'إجمالي التكلفة';
        document.getElementById('total-value').textContent = numberFormat.format(total);
        const dummyNote = document.getElementById('dummy-note');
        dummyNote.hidden = originalRows === originalColumns;
        dummyNote.textContent = originalRows === originalColumns
            ? ''
            : 'تمت موازنة المصفوفة بإضافة صف أو عمود وهمي. لا يظهر التخصيص الوهمي ضمن النتائج.';
        results.hidden = false;
        results.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    function loadExample() {
        rowCountInput.value = '3';
        columnCountInput.value = '3';
        objectiveInput.value = 'min';
        buildMatrix({
            rowNames: ['أحمد', 'سارة', 'علي'],
            columnNames: ['المهمة أ', 'المهمة ب', 'المهمة ج'],
            values: [['9', '2', '7'], ['6', '4', '3'], ['5', '8', '1']]
        });
    }

    document.getElementById('build-matrix').addEventListener('click', () => buildMatrix());
    document.getElementById('solve-assignment').addEventListener('click', solve);
    document.getElementById('load-example').addEventListener('click', loadExample);
    rowCountInput.addEventListener('change', () => buildMatrix());
    columnCountInput.addEventListener('change', () => buildMatrix());

    buildMatrix({ rowNames: [], columnNames: [], values: [] });
})();
