


document.querySelector("button[name='send']").addEventListener("click", function() {
    // جلب القيم من الحقول
    let nameProdact = document.getElementById("name_prodact").value.trim();
    let numberProdact = parseInt(document.getElementById("number_good").value);
    let numberBroken = parseInt(document.getElementById("number_broken").value);

    // التحقق من صحة الإدخال
    if (nameProdact === "") {
        alert("الرجاء إدخال اسم المنتج.");
        return;
    }
    if (isNaN(numberProdact) || numberProdact < 0) {
        alert("الرجاء إدخال عدد صحيح غير سالب للوحدات المنتجة.");
        return;
    }
    if (isNaN(numberBroken) || numberBroken < 0) {
        alert("الرجاء إدخال عدد صحيح غير سالب للوحدات التالفة.");
        return;
    }

    // جلب البيانات القديمة من localStorage
    let dataPro;
    if (localStorage.getItem("product") != null) {
        dataPro = JSON.parse(localStorage.getItem("product"));
    } else {
        dataPro = [];
    }

    // إنشاء كائن جديد للمنتج
    let totalArray = {
        nameProdact: nameProdact,
        numberProdact: numberProdact,
        numberBroken: numberBroken
    };
    

    // إضافة الكائن للمصفوفة
    dataPro.push(totalArray);

    // حفظ المصفوفة في localStorage
    localStorage.setItem("product", JSON.stringify(dataPro));

    // تفريغ الحقول
    document.getElementById("name_prodact").value = "";
    document.getElementById("number_good").value = "";
    document.getElementById("number_broken").value = "";

    // رسائل تأكيد
    alert("تم حفظ البيانات محليًا.");
    alert("تم إرسال البيانات:\nاسم المنتج: " + nameProdact + 
          "\nعدد الوحدات المنتجة: " + numberProdact + 
          "\nعدد الوحدات التالفة: " + numberBroken);
          //  عرض البيانات المحفوظة في ال select
    populateKeys();
});

   


    // تعبئة قائمة الـ select بالمفاتيح الموجودة
function populateKeys() {
        let getData = JSON.parse(localStorage.getItem("product"));
        const select = document.getElementById("storageKeys");
        select.innerHTML = '<option value="">-- اختر مفتاح --</option>'; // إعادة التهيئة

      for (let i = 0; i < getData.length; i++) {
        const key = getData[i].nameProdact + " - " + getData[i].numberProdact + " - " + getData[i].numberBroken; // جلب اسم المنتج كمفتاح مع الوحدات الجيده والتالفه
        const option = document.createElement("option");
        option.value = key;
        option.textContent = getData[i].nameProdact; // عرض اسم المنتج في القائمة
        select.appendChild(option);
            }
    }

    // عرض القيمة عند الضغط على الزر
    function showValue() {
         
      const select = document.getElementById("storageKeys");
      const key = select.value;
      const result = document.getElementById("result");

      if (key) {
        const keyParts = key.split(" - ");
        let goodUnits = keyParts[1];
        let brokenUnits = keyParts[2];
        let totalUnits = parseInt(goodUnits) + parseInt(brokenUnits);
        result.textContent =  " اسم المنتج: " + keyParts[0] + " الوحدات الجيده: " + keyParts[1] + " الوحدات التالفة: " + keyParts[2] + " إجمالي الوحدات: " + totalUnits;
      } else {
        result.textContent = "من فضلك اختر مفتاح أولاً.";
      }

    }
    function showTabel() {
        let getData = JSON.parse(localStorage.getItem("product"));
        if (getData) {
            document.getElementById("tableHead").style.display = "table-header-group"; // إظهار رأس الجدول
        }
        for (let i = 0; i < getData.length; i++) {
            let goodUnits = getData[i].numberProdact;
            let brokenUnits = getData[i].numberBroken;
            
            let totalUnits = parseInt(goodUnits) + parseInt(brokenUnits);
            document.getElementById("tableBody").innerHTML += 
            "<tr><td>" + getData[i].nameProdact + "</td><td>"
             + goodUnits + "</td><td>" + brokenUnits + 
            "</td><td>" + totalUnits + "</td></tr>" ;
            
            }
            let totalGoodUnits = 0;
            let totalBrokenUnits = 0;
             for (let j = 0; j < getData.length; j++) {
                totalGoodUnits += parseInt(getData[j].numberProdact);
                totalBrokenUnits += parseInt(getData[j].numberBroken);
              }
                document.getElementById("tablefoot").innerHTML += 
                "<tr><td>" + " الاجمالي" + "</td>" +
                "<td>" + totalGoodUnits + "</td>" +
                "<td>" + totalBrokenUnits + "</td>" +
                "<td>" + (totalGoodUnits + totalBrokenUnits) + "</td></tr>";
            
        }
        function showPercentGoodProdactToAll() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let goodUnits = parseInt(keyParts[1]);
                let getData = JSON.parse(localStorage.getItem("product"));
                let totalUnitsAll = 0;
                for (let i = 0; i < getData.length; i++) {
                    totalUnitsAll += parseInt(getData[i].numberProdact) + parseInt(getData[i].numberBroken); //2200
                  }
                  let totalProducts = totalUnitsAll / 100; // إجمالي عدد المنتجات
                  let percentageGoodToAll = (goodUnits / totalProducts);
                alert("نسبة الوحدات الجيدة للمنتج " + keyParts[0] + " نسبتا لكل المنتجات: " + percentageGoodToAll.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        } 
        function showPercentBrokenProdactToAll() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let brokenUnits = parseInt(keyParts[2]);
                let getData = JSON.parse(localStorage.getItem("product"));
                let totalUnitsAll = 0;
                for (let i = 0; i < getData.length; i++) {
                    totalUnitsAll += parseInt(getData[i].numberProdact) + parseInt(getData[i].numberBroken); //2200
                  }
                  let totalProducts = totalUnitsAll / 100; // إجمالي عدد المنتجات
                  let percentageBrokenToAll = (brokenUnits / totalProducts);
                alert("نسبة الوحدات التالفة للمنتج " + keyParts[0] + " نسبتا لكل المنتجات: " + percentageBrokenToAll.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }
        function showPercentGoodProdactToAllGood() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let goodUnits = parseInt(keyParts[1]);
                let getData = JSON.parse(localStorage.getItem("product"));
                let totalGoodUnitsAll = 0;
                for (let i = 0; i < getData.length; i++) {
                    totalGoodUnitsAll += parseInt(getData[i].numberProdact);
                  }
                  let percentageGoodToAllGood = (goodUnits / totalGoodUnitsAll) * 100;
                alert("نسبة الوحدات الجيدة للمنتج " + keyParts[0] + " نسبتا للوحدات الجيدة لكل المنتجات: " + percentageGoodToAllGood.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }
        function showPercentGoodProdactToAllBroken() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let brokenUnits = parseInt(keyParts[2]);
                let getData = JSON.parse(localStorage.getItem("product"));
                let totalBrokenUnitsAll = 0;
                for (let i = 0; i < getData.length; i++) {
                    totalBrokenUnitsAll += parseInt(getData[i].numberBroken);
                  }
                  let percentageBrokenToAllBroken = (brokenUnits / totalBrokenUnitsAll) * 100;
                alert("نسبة الوحدات التالفه للمنتج " + keyParts[0] + " نسبتا للوحدات التالفه لكل المنتجات: " + percentageBrokenToAllBroken.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }
        function showPercentGoodProdact() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let goodUnits = parseInt(keyParts[1]);
                let brokenUnits = parseInt(keyParts[2]);
                let totalUnits = goodUnits + brokenUnits;
                let percentageGood = (goodUnits / totalUnits) * 100;
                alert("نسبة الوحدات الجيدة للمنتج " + keyParts[0] + ": " + percentageGood.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }
        function showPercentBrokenProdact() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                const keyParts = key.split(" - ");
                let goodUnits = parseInt(keyParts[1]);        
                let brokenUnits = parseInt(keyParts[2]);
                let totalUnits = goodUnits + brokenUnits;
                let percentageBroken = (brokenUnits / totalUnits) * 100;
                alert("نسبة الوحدات التالفة للمنتج " + keyParts[0] + ": " + percentageBroken.toFixed(2) + "%");
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }       
        function showPercentageGood() {
            let getData = JSON.parse(localStorage.getItem("product"));
            let totalGoodUnits = 0;
            let totalUnits = 0;
            for (let i = 0; i < getData.length; i++) {
                totalGoodUnits += parseInt(getData[i].numberProdact);
                totalUnits += parseInt(getData[i].numberProdact) + parseInt(getData[i].numberBroken);
              }
              let percentageGood = (totalGoodUnits / totalUnits) * 100;
              alert("نسبة الوحدات الجيدة: " + percentageGood.toFixed(2) + "%");
        }
        function showPercentageBroken() {
            let getData = JSON.parse(localStorage.getItem("product"));
            let totalBrokenUnits = 0;
            let totalUnits = 0;
            for (let i = 0; i < getData.length; i++) {
                totalBrokenUnits += parseInt(getData[i].numberBroken);
                totalUnits += parseInt(getData[i].numberProdact) + parseInt(getData[i].numberBroken);
              }
              let percentageBroken = (totalBrokenUnits / totalUnits) * 100;
              alert("نسبة الوحدات التالفة: " + percentageBroken.toFixed(2) + "%");
        }
        function deleteAll() {
            localStorage.clear();
            alert("تم حذف جميع البيانات.");
            document.querySelector("table").style.display = "none"; // إخفاء الجدول بعد الحذف
            dataPro.splice(0);
        }
        function deleteSelected() {
            const select = document.getElementById("storageKeys");
            const key = select.value;
            if (key) {
                let data = JSON.parse(localStorage.getItem("product"));
                data = data.filter(item => item.nameProdact + " - " + item.numberProdact + " - " + item.numberBroken !== key);
                localStorage.setItem("product", JSON.stringify(data));
                alert("تم حذف المنتج المختار.");
                populateKeys(); // تحديث قائمة المفاتيح بعد الحذف
            } else {
                alert("من فضلك اختر منتجًا أولاً.");
            }
        }

        // تشغيل عند تحميل الصفحة    // تشغيل عند تحميل الصفحة
      populateKeys();

        