// طريقة السيمبلكس بلغة JavaScript
let productDefinitions = []; // نعلن عن مصفوفة فارغة لتخزين تعريفات المنتجات

function generateProductsBtn() { // دالة لإنشاء حقول إدخال أسماء ومعاملات المنتجات
    const productsCount = Number(document.getElementById("productsCount").value || 0); // نقرأ عدد المنتجات من حقل الإدخال ونحوّله إلى رقم
    const productsContainer = document.getElementById("productsContainer"); // نحدد الحاوية التي سنضيف إليها حقول المنتجات
    productsContainer.innerHTML = ""; // نزيل أي حقول قديمة قبل إنشاء الجديدة

    for (let i = 0; i < productsCount; i++) { // نكرر بناء عدد من مجموعات الحقول حسب عدد المنتجات
        const inputGroup = document.createElement("div"); // ننشئ عنصر div جديد لكل منتج
        inputGroup.className = "product-input-group"; // نضيف class لتنسيق كل مجموعة إدخال
        inputGroup.innerHTML = `
            <label> اسم منتج ${i + 1} </label>
            <input type="text" class="product-name" placeholder="اسم المنتج ${i + 1}">
            <label> معامل منتج ${i + 1} </label>
            <input type="number" class="product-coef" placeholder="معامل المنتج ${i + 1}" step="any">
        `; // نضيف حقول اسم المنتج ومعامله داخل المجموعة
        productsContainer.appendChild(inputGroup); // نضيف المجموعة إلى حاوية المنتجات في الصفحة
    }
}

function save() { // دالة لحفظ بيانات المنتجات من الحقول في الصفحة
    const groups = document.querySelectorAll('#productsContainer .product-input-group'); // نختار كل مجموعة إدخال للمنتجات
    productDefinitions = Array.from(groups).map((group, index) => { // نُحوّل كل مجموعة إلى كائن يحتوي على الاسم والمعامل
        const productNameInput = group.querySelector('.product-name'); // نبحث عن حقل اسم المنتج داخل المجموعة
        const productCoefficientInput = group.querySelector('.product-coef'); // نبحث عن حقل معامل المنتج داخل المجموعة

        return {
            name: (productNameInput && productNameInput.value.trim()) || `منتج ${index + 1}`, // نأخذ اسم المنتج إن وجد، أو نضع اسمًا افتراضيًا
            coefficient: (productCoefficientInput && productCoefficientInput.value !== '') ? Number(productCoefficientInput.value) : 0 // نقرأ المعامل إن وجد، أو نضع 0 إذا كان فارغًا
        };
    });

    return productDefinitions; // نرجع مصفوفة التعريفات المحفوظة
}

function readConstraintRows() { // دالة لقراءة بيانات القيود من الصفوف في النموذج
    const rows = document.querySelectorAll('#constraintsContainer .constraint-row:not(.constraint-header)'); // نختار كل صف قيد باستثناء رأس الجدول

    return Array.from(rows).map((row, idx) => { // نُحوّل الصفوف إلى مصفوفة من الكائنات
        const coeffInputs = row.querySelectorAll('.constraint-value'); // نقرأ جميع حقول معاملات هذا القيد
        const limitInput = row.querySelector('.constraint-limit'); // نبحث عن حقل الحد المحلي لهذا الصف

        // If the row does not have its own limit input, fall back to the global limits section (limitsContainer)
        let limitVal = 0; // نهيّئ قيمة الحد الافتراضية بالصفر
        if (limitInput) { // إذا كان هناك حد محلي في هذا الصف
            limitVal = Number(limitInput.value || 0); // نقرأ قيمة الحد المحلي وكأنّها رقم
        } else { // إذا لم يكن هناك حد محلي، نبحث عن الحد العام للمؤشر نفسه
            const global = document.getElementById(`limit${idx}`); // نبحث عن حقل الحد العام باستخدام رقم الصف
            limitVal = global ? Number(global.value || 0) : 0; // نقرأ قيمة الحد العام إن وجدت، وإلا صفر
        }

        return {
            coefficients: Array.from(coeffInputs).map(input => Number(input.value || 0)), // نحول معاملات القيد إلى أرقام
            limit: limitVal // نضيف قيمة الحد لهذا القيد
        };
    });
}

function buildSimplexModel() { // دالة لبناء نموذج الـ Simplex من بيانات النموذج
    const products = save(); // نحفظ المنتجات الحالية من النموذج
    const constraints = readConstraintRows(); // نقرأ القيود الحالية من النموذج

    if (!products.length) { // إذا لم يتم إدخال أي منتج
        throw new Error("يرجى إنشاء حقول المنتجات أولاً."); // نوقف التنفيذ مع رسالة خطأ واضحة
    }

    if (!constraints.length) { // إذا لم يتم إدخال أي قيد
        throw new Error("يرجى إنشاء حقول القيود أولاً."); // نوقف التنفيذ مع رسالة خطأ واضحة
    }

    const objective = products.map(product => Number(product.coefficient || 0)); // نُنشئ متجه الدالة الهدف من معاملات المنتجات
    const matrix = constraints.map(row => { // نُنشئ مصفوفة القيود من كل صف قيد
        if (row.coefficients.length !== objective.length) { // إذا عدد معاملات الصف لا يساوي عدد المنتجات
            throw new Error("عدد معاملات القيد لا يطابق عدد المنتجات."); // نرمي خطأ لأنه غير متسق
        }
        return row.coefficients; // نرجع معاملات القيد كما هي
    });
    const rhs = constraints.map(row => Number(row.limit || 0)); // نُنشئ مصفوفة الطرف الأيمن للقيود

    return { objective, matrix, rhs }; // نرجع الكائن الذي يحتوي على تسمية النموذج الكامل
}

function generateConstraintsBtn() { // دالة لإنشاء صفوف قيود حسب عدد القيود المحدد
    const savedProducts = save(); // نحفظ المنتجات الحالية لتحديد عدد الأعمدة في الجدول
    const constraintsCount = Number(document.getElementById("constraintsCount").value || 0); // نقرأ عدد القيود المطلوب إنشاؤها
    const constraintsContainer = document.getElementById("constraintsContainer"); // نحدد حاوية عرض القيود
    constraintsContainer.innerHTML = ""; // نمسح أي قيود سابقة قبل إنشاء الجديدة

    if (!savedProducts.length) { // إذا لم يتم إنشاء أي منتج أولاً
        alert("يرجى إنشاء حقول المنتجات أولاً."); // نعرض تنبيهًا للمستخدم
        return; // نوقف التنفيذ هنا
    }

    const header = document.createElement("div"); // ننشئ عنصرًا جديدًا لصف الرأس
    header.className = "constraint-row constraint-header"; // نضيف class للصف العلوي واستخدامه كعنوان
    header.innerHTML = savedProducts.map(product => `<div class="constraint-cell"><strong>${product.name}</strong></div>`).join('') + `<div class="constraint-cell"><strong>الحد</strong></div>`; // نُنشئ عنوان الأعمدة: أسماء المنتجات ثم عمود الحد
    constraintsContainer.appendChild(header); // نضيف رأس الجدول إلى الحاوية

    for (let i = 0; i < constraintsCount; i++) { // نكرر لإنشاء كل صف قيد وفقًا للعدد المحدد
        const row = document.createElement("div"); // ننشئ عنصر div لكل صف قيد
        row.className = "constraint-row"; // نضيف class لتنسيق الصف

        const cells = savedProducts.map(product => `
            <div class="constraint-cell">
                <label>${product.name}</label>
                <input type="number" class="constraint-value" data-product-name="${product.name}" step="any" placeholder="معامل ${product.name}">
            </div>
        `).join(''); // نُنشئ أعمدة معاملات كل منتج داخل الصف، كل عمود يحتوي على label و input

        row.innerHTML = cells + `
            <div class="constraint-cell">
                <label>الحد</label>
                <input type="number" class="constraint-limit" data-limit-index="${i}" step="any" placeholder="قيمة الحد ${i + 1}">
            </div>
        `; // نضيف آخر عمود في الصف لكتابة قيمة الحد لهذا القيد

        constraintsContainer.appendChild(row); // نضيف الصف إلى الحاوية
    }
}

/*
function syncLimitToConstraintRow(index) { // دالة لمزامنة قيمة الحد العام مع الصف المحلي للقيود
    const global = document.getElementById(`limit${index}`); // نبحث عن حقل الحد العام حسب رقم القيد
    if (!global) return; // إذا لم يوجد الحقل، نخرج من الدالة
    const val = (global.value || '').trim(); // نقرأ القيمة الحالية للحد العام ونزيل الفراغات

    const rows = document.querySelectorAll('#constraintsContainer .constraint-row:not(.constraint-header)'); // نحصل على كل صف قيد
    const row = rows[index]; // نختار الصف الذي يطابق رقم القيد
    if (!row) return; // إذا لم يوجد هذا الصف، نخرج

    const localLimit = row.querySelector('.constraint-limit'); // نبحث عن حقل الحد في الصف المحلي

    // If the local limit exists and is equal to the global one, remove the local input (to avoid duplication)
    if (localLimit && String((localLimit.value || '').trim()) === val && val !== '') { // إذا كان هناك حد محلي وقيمته مساوي لقيمة الحد العام وملئه
        localLimit.remove(); // نزيل الحقل المحلي لتجنب التكرار
        // add a small notice to indicate it's taken from global limits
        let note = row.querySelector('.limit-synced'); // نبحث عن ملاحظة التزامن إن وجدت
        if (!note) { // إذا لم توجد ملاحظة
            note = document.createElement('div'); // ننشئ عنصرًا صغيرًا للملاحظة
            note.className = 'limit-synced'; // نضيف class للخط الملاحظ
            note.textContent = 'مأخوذ من الحدود العامة'; // نكتب نصًا يوضح أن القيمة مأخوذة من الحد العام
            row.querySelector('.constraint-cell:last-child').appendChild(note); // نضيف الملاحظة في آخر خلية للحد
        }
    } else if (!localLimit && val === '') { // إذا لم يوجد حد محلي والحد العام خالي
        // if global was cleared and local limit missing, re-create an empty local limit input
        const container = row.querySelector('.constraint-cell:last-child'); // نختار آخر خلية في الصف وهي خلية الحد
        if (container) { // إذا كانت الخلية موجودة
            const input = document.createElement('input'); // ننشئ حقل إدخال جديد
            input.type = 'number'; // نحدد نوعه كرقم
            input.className = 'constraint-limit'; // نضيف class لتنسيق الحقل
            input.setAttribute('data-limit-index', index); // نضع بيانات رقم القيد في الخاصية
            input.placeholder = `قيمة الحد ${index + 1}`; // نضع تلميحًا يوضح اسم الحد
            input.step = 'any'; // نسمح بالكسور العشرية
            // remove any existing note
            const note = container.querySelector('.limit-synced'); // نبحث عن أي ملاحظة للحد المتزامن
            if (note) note.remove(); // إذا وجدت، نزيلها
            container.appendChild(input); // نضيف الحقل الجديد داخل الخلية
        }
    } else if (!localLimit && val !== '') { // إذا لم يوجد حد محلي وللقيمة في الحد العام قيمة غير فارغة
        // if global has value but local missing and differs (should not happen), leave it to fallback in readConstraintRows
        // remove any synced note if present
        const note = row.querySelector('.limit-synced'); // نبحث عن ملاحظة التزامن إن وجدت
        if (note) note.remove(); // إذا وجدت، نحذفها
    }
}
*/
function simplex(c, A, b) { // دالة تنفيذ خوارزمية الـ Simplex لحل المسألة الخطية
    let m = A.length; // عدد القيود = عدد الصفوف في المصفوفة
    let n = c.length; // عدد المتغيرات = عدد معاملات الدالة الهدف

    let tableau = []; // مصفوفة جدول الـ Simplex
    for (let i = 0; i < m; i++) { // نكرر عبر كل قيد لإضافة صفه في الجدول
        tableau.push([...A[i], ...Array(m).fill(0), b[i]]); // نضيف صف القيد مع المتغيرات الأساسية والحد الأيمن
        tableau[i][n + i] = 1; // نضع 1 في عمود المتغير الأساسي لكل قيد
    }
    tableau.push([...c.map(x => -x), ...Array(m).fill(0), 0]); // نضيف آخر صف يمثل دالة الهدف بصيغة minimization

    function pivot(row, col) { // دالة التدوير أو pivot في جدول الـ Simplex
        const pivotVal = tableau[row][col]; // نأخذ قيمة العنصر المحوري
        for (let j = 0; j < tableau[row].length; j++) { // نكرر على جميع عناصر الصف المحوري
            tableau[row][j] /= pivotVal; // نقسم كل عنصر في الصف على قيمة المحور لتصبح 1 في العمود المحوري
        }
        for (let i = 0; i < tableau.length; i++) { // نكرر على كل صف في الجدول
            if (i !== row) { // نبتعد عن الصف المحوري نفسه
                const factor = tableau[i][col]; // نقرأ معامل الصف الحالي في العمود المحوري
                for (let j = 0; j < tableau[i].length; j++) { // نكرر على جميع الأعمدة في الصف الحالي
                    tableau[i][j] -= factor * tableau[row][j]; // نزيل تأثير العمود المحوري من هذا الصف
                }
            }
        }
    }

    while (true) { // نواصل التكرار حتى الوصول إلى الحل الأمثل
        const col = tableau[m].slice(0, n + m).findIndex(x => x < 0); // نبحث عن عمود ذو قيمة سلبية في الصف الأخير (دالة الهدف)
        if (col === -1) break; // إذا لم يوجد عمود سلبي، فهذا يعني أن الحل الأمثل تم الوصول إليه

        let minRatio = Infinity; // نهيّئ أقل نسبة للمعاملات
        let row = -1; // نهيّئ رقم الصف المختار كـ -1 مبدئيًا
        for (let i = 0; i < m; i++) { // نبحث عن الصف الذي يمنح أصغر نسبة باستخدام قاعدة التحديد
            if (tableau[i][col] > 0) { // إذا كان العنصر في العمود المختار موجبًا
                const ratio = tableau[i][n + m] / tableau[i][col]; // نحسب نسبة الطرف الأيمن على العنصر في العمود المختار
                if (ratio < minRatio) { // إذا كانت النسبة أصغر من أقل نسبة سابقة
                    minRatio = ratio; // نحدّث أقل نسبة
                    row = i; // نحدّث الصف المختار
                }
            }
        }

        if (row === -1) { // إذا لم نجد أي صف صحيح، يعني المسألة غير محدودة
            throw new Error("المسألة غير محدودة (Unbounded)"); // نرمي رسالة خطأ توضح أن الحل غير محدود
        }

        pivot(row, col); // نطبق خطوة pivot لاختيار الصف والعمود المناسبين
    }

    const solution = Array(n).fill(0); // نهيّئ مصفوفة للحل النهائي لكل متغير
    for (let j = 0; j < n; j++) { // نكرر لكل متغير في الدالة الهدف
        let oneRow = -1; // نهيّئ رقم الصف الذي يحتوي على 1 في هذا العمود
        let isBasic = true; // نفترض أن المتغير أساسي أولاً
        for (let i = 0; i < m; i++) { // نبحث في كل صف لمعرفة تركيب العمود
            if (Math.abs(tableau[i][j] - 1) < 1e-9) { // إذا كانت قيمة الخلية قريبة من 1
                if (oneRow === -1) oneRow = i; // نحدد أول صف يحتوي على 1
                else isBasic = false; // إذا وجد 1 آخر، فهذا العمود ليس أساسيًا
            } else if (Math.abs(tableau[i][j]) > 1e-9) { // إذا كانت قيمة الخلية ليست صفرًا ولا 1
                isBasic = false; // فالمتغير غير أساسي في هذا العمود
            }
        }
        if (isBasic && oneRow !== -1) { // إذا كان العمود أساسيًا واحتوى على 1 فقط
            solution[j] = tableau[oneRow][n + m]; // نقرأ قيمة المتغير من العمود الصحيح في الجدول
        }
    }

    const optimalValue = tableau[m][n + m]; // نقرأ قيمة الدالة الهدف في الحل الأمثل
    return { solution, optimalValue, tableau }; // نرجع الحل النهائي، قيمة الهدف، والجدول الكامل
}

function solveSimplexFromForm() { // دالة لحل المسألة من النموذج الموجود في الصفحة
    try { // نبدأ كتلة try للتعامل مع الأخطاء
        const { objective, matrix, rhs } = buildSimplexModel(); // نبني النموذج الكامل من بيانات الصفحة
        const result = simplex(objective, matrix, rhs); // نحسب الحل باستخدام خوارزمية Simplex

        const productNames = save().map(product => product.name); // نقرأ أسماء المنتجات مرة أخرى لعرضها في الناتج
        const solutionText = productNames.map((name, index) => `${name} = ${result.solution[index].toFixed(2)}`).join("\n"); // نص الحل لكل منتج مع تنسيق رقمين بعد الفاصلة

        const output = `
الوظيفة الهدف: ${objective.map((x, i) => `${x}*${productNames[i] || 'x' + (i + 1)}`).join(' + ')}

المصفوفة A = ${JSON.stringify(matrix)}
الحدود b = ${JSON.stringify(rhs)}

الحل النهائي:
${solutionText}

القيمة المثلى Z = ${result.optimalValue.toFixed(2)}
        `.trim(); // نص الإخراج النهائي يُعرض في مربع النتيجة

        document.getElementById("simplexOutput").textContent = output; // نضع نص النتيجة في العنصر الخاص بعرض الخرج
    } catch (error) { // إذا حدثت أي مشكلة أثناء الحساب
        alert(error.message || "حدث خطأ أثناء حساب الحل."); // نعرض رسالة خطأ للمستخدم
    }
}
