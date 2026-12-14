/* =========================================
   SMART CANTEEN
   Complete JavaScript Functionality
========================================= */


/* 1. INITIAL SETTINGS */

const STORAGE_KEY = "smartCanteenRecords";

let records = [];

let comparisonChart = null;

let wastageChart = null;


const foodForm = document.getElementById("foodForm");

const formMessage = document.getElementById("formMessage");


const preparationMatrix =
    document.getElementById("preparationMatrix");

const consumptionMatrix =
    document.getElementById("consumptionMatrix");

const wastageMatrix =
    document.getElementById("wastageMatrix");

const financialLossMatrix =
    document.getElementById("financialLossMatrix");


/* 2. LOAD SAVED RECORDS */

function loadRecords() {

    try {

        const savedRecords = localStorage.getItem(STORAGE_KEY);

        records = savedRecords ? JSON.parse(savedRecords) : [];

        if (!Array.isArray(records)) {
            records = [];
        }

    } catch (error) {

        console.error("Unable to load saved records:", error);

        records = [];

    }

}


/* 3. SAVE RECORDS */

function saveRecords() {

    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(records)
    );

}


/* 4. HELPER FUNCTIONS */

function formatNumber(value) {

    return Number(value).toLocaleString("en-IN", {
        maximumFractionDigits: 2
    });

}


function formatCurrency(value) {

    return Number(value).toLocaleString("en-IN", {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, function(character) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


function getUnitLabel(unit) {

    if (unit === "kg") return "kg";

    if (unit === "litres") return "litres";

    return "pieces";

}


function getUnitGroups() {

    const groups = {
        kg: [],
        litres: [],
        pieces: []
    };

    records.forEach(record => {

        if (groups[record.unit]) {

            groups[record.unit].push(record);

        }

    });

    return groups;

}


/* 5. ADD FOOD RECORD */

foodForm.addEventListener("submit", function(event) {

    event.preventDefault();


    const date = document.getElementById("date").value;

    const foodItem = document.getElementById("foodItem")
        .value.trim();

    const prepared = Number(
        document.getElementById("prepared").value
    );

    const consumed = Number(
        document.getElementById("consumed").value
    );

    const unit = document.getElementById("unit").value;

    const cost = Number(
        document.getElementById("cost").value
    );


    /* VALIDATION */

    if (!date || !foodItem) {

        showMessage("Please fill in all the fields.", false);

        return;

    }


    if (
        !Number.isFinite(prepared) ||
        !Number.isFinite(consumed) ||
        !Number.isFinite(cost) ||
        prepared < 0 ||
        consumed < 0 ||
        cost < 0
    ) {

        showMessage("Please enter valid non-negative numbers.", false);

        return;

    }


    if (prepared <= 0) {

        showMessage("Prepared quantity must be greater than zero.", false);

        return;

    }


    if (consumed > prepared) {

        showMessage(
            "Consumed quantity cannot be greater than prepared quantity.",
            false
        );

        return;

    }


    /* CALCULATIONS */

    const wasted = prepared - consumed;

    const loss = wasted * cost;


    /* CREATE RECORD */

    const record = {

        id: Date.now().toString() + Math.random().toString(16).slice(2),

        date: date,

        foodItem: foodItem,

        prepared: prepared,

        consumed: consumed,

        wasted: wasted,

        unit: unit,

        cost: cost,

        loss: loss

    };


    records.push(record);

    saveRecords();


    /* UPDATE WEBSITE */

    initialiseWebsite();


    /* RESET FORM */

    foodForm.reset();

    document.getElementById("date").value =
        new Date().toISOString().slice(0, 10);


    showMessage(
        "Food record added successfully!",
        true
    );

});


/* 6. SHOW FORM MESSAGE */

function showMessage(message, success) {

    formMessage.textContent = message;

    formMessage.style.color =
        success ? "#36845B" : "#C84C4C";

}


/* 7. DASHBOARD CALCULATIONS */

function updateDashboard() {

    const groups = getUnitGroups();


    const preparedValues = [];

    const consumedValues = [];

    const wastedValues = [];


    let totalLoss = 0;


    ["kg", "litres", "pieces"].forEach(unit => {

        const unitRecords = groups[unit];

        const prepared = unitRecords.reduce(
            (sum, record) => sum + record.prepared,
            0
        );

        const consumed = unitRecords.reduce(
            (sum, record) => sum + record.consumed,
            0
        );

        const wasted = unitRecords.reduce(
            (sum, record) => sum + record.wasted,
            0
        );


        if (unitRecords.length > 0) {

            preparedValues.push(
                `${formatNumber(prepared)} ${getUnitLabel(unit)}`
            );

            consumedValues.push(
                `${formatNumber(consumed)} ${getUnitLabel(unit)}`
            );

            wastedValues.push(
                `${formatNumber(wasted)} ${getUnitLabel(unit)}`
            );

        }


        unitRecords.forEach(record => {

            totalLoss += record.loss;

        });

    });


    document.getElementById("totalPrepared").textContent =
        preparedValues.length ? preparedValues.join(" | ") : "0";

    document.getElementById("totalConsumed").textContent =
        consumedValues.length ? consumedValues.join(" | ") : "0";

    document.getElementById("totalWasted").textContent =
        wastedValues.length ? wastedValues.join(" | ") : "0";

    document.getElementById("totalLoss").textContent =
        formatCurrency(totalLoss);

}


/* 8. CREATE HTML MATRIX */

function createMatrixHTML(matrix) {

    if (!matrix.length) {

        return "<p>No matrix data available.</p>";

    }


    let html = '<table class="matrix-table">';


    matrix.forEach(row => {

        html += "<tr>";

        row.forEach(value => {

            html += `<td>${formatNumber(value)}</td>`;

        });

        html += "</tr>";

    });


    html += "</table>";

    return html;

}


/* 9. MATRIX ANALYSIS */

function updateMatrices() {

    const groups = getUnitGroups();


    let preparationHTML = "";

    let consumptionHTML = "";

    let wastageHTML = "";

    let financialHTML = "";


    ["kg", "litres", "pieces"].forEach(unit => {

        const unitRecords = groups[unit];

        if (unitRecords.length === 0) return;


        /*
           GROUP RECORDS BY DATE AND FOOD ITEM
        */

        const groupedData = {};


        unitRecords.forEach(record => {

            const date = record.date;

            const food = record.foodItem.trim().toLowerCase();


            if (!groupedData[date]) {

                groupedData[date] = {};

            }


            if (!groupedData[date][food]) {

                groupedData[date][food] = {

                    name: record.foodItem,

                    prepared: 0,

                    consumed: 0,

                    wasted: 0,

                    loss: 0

                };

            }


            const item = groupedData[date][food];


            item.prepared += record.prepared;

            item.consumed += record.consumed;

            item.wasted += record.wasted;

            item.loss += record.loss;

        });


        const dates = Object.keys(groupedData).sort();


        const foodItems = [

            ...new Set(

                dates.flatMap(date =>
                    Object.keys(groupedData[date])
                )

            )

        ].sort();


        /*
           BUILD A, B AND W MATRICES
        */

        const A = [];

        const B = [];

        const W = [];


        dates.forEach(date => {

            const rowA = [];

            const rowB = [];

            const rowW = [];


            foodItems.forEach(food => {

                const item = groupedData[date][food];


                rowA.push(item ? item.prepared : 0);

                rowB.push(item ? item.consumed : 0);

                rowW.push(item ? item.wasted : 0);

            });


            A.push(rowA);

            B.push(rowB);

            W.push(rowW);

        });


        const foodLabels = foodItems.map(food => {

            const item = dates
                .map(date => groupedData[date][food])
                .find(Boolean);

            return item ? item.name : food;

        });


        const heading = `

            <p class="matrix-label">
                <strong>Unit:</strong> ${getUnitLabel(unit)}
            </p>

            <p class="matrix-label">
                <strong>Rows:</strong> ${dates.join(", ")}
            </p>

            <p class="matrix-label">
                <strong>Columns:</strong>
                ${foodLabels.map(escapeHTML).join(", ")}
            </p>

        `;


        preparationHTML += heading + createMatrixHTML(A);

        consumptionHTML += heading + createMatrixHTML(B);

        wastageHTML += heading + createMatrixHTML(W);


        /*
           FINANCIAL LOSS MATRIX MULTIPLICATION

           W = 1 × n row matrix

           C = n × 1 column matrix

           L = W × C

        */


        dates.forEach(date => {

            const wastageRow = [];

            const costColumn = [];

            const multiplicationTerms = [];


            let financialLoss = 0;


            foodItems.forEach(food => {

                const item = groupedData[date][food];


                const wasted = item ? item.wasted : 0;


                /*
                   Effective cost per unit.

                   This handles multiple records for the same
                   food item, date and measurement unit.
                */

                const effectiveCost =

                    item && wasted > 0
                        ? item.loss / wasted
                        : 0;


                wastageRow.push(wasted);

                costColumn.push(effectiveCost);


                const itemLoss = wasted * effectiveCost;

                financialLoss += itemLoss;


                multiplicationTerms.push(

                    `(${formatNumber(wasted)} × ₹${formatNumber(effectiveCost)})`

                );

            });


            const costMatrix = costColumn.map(value => [value]);


            financialHTML += `

                <div class="financial-calculation">

                    <p class="matrix-label">
                        <strong>Date:</strong> ${date}
                    </p>

                    <p class="matrix-label">
                        <strong>Unit:</strong> ${getUnitLabel(unit)}
                    </p>


                    <h4>Step 1: Wastage Row Matrix (W)</h4>

                    ${createMatrixHTML([wastageRow])}


                    <h4>Step 2: Cost Column Matrix (C)</h4>

                    ${createMatrixHTML(costMatrix)}


                    <h4>Step 3: Matrix Multiplication (W × C)</h4>

                    <p class="calculation-step">

                        ${multiplicationTerms.join(" + ")}

                    </p>


                    <p class="calculation-step">

                        Dimensions: (1 × ${foodItems.length})
                        × (${foodItems.length} × 1)
                        = (1 × 1)

                    </p>


                    <h4>Final Financial Loss</h4>

                    <div class="financial-result">

                        ${formatCurrency(financialLoss)}

                    </div>

                </div>

            `;

        });

    });


    preparationMatrix.innerHTML =
        preparationHTML || "No data available yet.";


    consumptionMatrix.innerHTML =
        consumptionHTML || "No data available yet.";


    wastageMatrix.innerHTML =
        wastageHTML || "No data available yet.";


    financialLossMatrix.innerHTML =
        financialHTML || "No data available yet.";

}


/* 10. FOOD HISTORY TABLE */

function updateHistory() {

    const table = document.getElementById("historyTable");


    if (records.length === 0) {

        table.innerHTML = `

            <tr>

                <td colspan="7">
                    No records available yet.
                </td>

            </tr>

        `;

        return;

    }


    const sortedRecords = [...records].sort((a, b) => {

        return b.date.localeCompare(a.date);

    });


    table.innerHTML = sortedRecords.map(record => `

        <tr>

            <td>${escapeHTML(record.date)}</td>

            <td>${escapeHTML(record.foodItem)}</td>

            <td>
                ${formatNumber(record.prepared)}
                ${getUnitLabel(record.unit)}
            </td>

            <td>
                ${formatNumber(record.consumed)}
                ${getUnitLabel(record.unit)}
            </td>

            <td>
                ${formatNumber(record.wasted)}
                ${getUnitLabel(record.unit)}
            </td>

            <td>${formatCurrency(record.loss)}</td>

            <td>

                <button
                    class="delete-button"
                    data-id="${escapeHTML(record.id)}"
                    type="button"
                >
                    Delete
                </button>

            </td>

        </tr>

    `).join("");


    table.querySelectorAll(".delete-button").forEach(button => {

        button.addEventListener("click", function() {

            deleteRecord(this.dataset.id);

        });

    });

}


/* 11. DELETE RECORD */

function deleteRecord(id) {

    const confirmed = confirm(
        "Are you sure you want to delete this record?"
    );


    if (!confirmed) return;


    records = records.filter(record => record.id !== id);


    saveRecords();

    initialiseWebsite();

}


/* 12. CHARTS */

function updateCharts() {

    if (typeof Chart === "undefined") {

        console.error("Chart.js could not be loaded.");

        return;

    }


    const itemTotals = {};


    records.forEach(record => {

        const key = `${record.foodItem} (${record.unit})`;


        if (!itemTotals[key]) {

            itemTotals[key] = {

                prepared: 0,

                consumed: 0,

                wasted: 0

            };

        }


        itemTotals[key].prepared += record.prepared;

        itemTotals[key].consumed += record.consumed;

        itemTotals[key].wasted += record.wasted;

    });


    const labels = Object.keys(itemTotals);


    const preparedData = labels.map(
        key => itemTotals[key].prepared
    );


    const consumedData = labels.map(
        key => itemTotals[key].consumed
    );


    const wastedData = labels.map(
        key => itemTotals[key].wasted
    );


    /* DESTROY OLD CHARTS */

    if (comparisonChart) {

        comparisonChart.destroy();

    }


    if (wastageChart) {

        wastageChart.destroy();

    }


    /* PREPARED VS CONSUMED CHART */

    const comparisonCanvas =
        document.getElementById("comparisonChart");


    comparisonChart = new Chart(comparisonCanvas, {

        type: "bar",

        data: {

            labels: labels,

            datasets: [

                {

                    label: "Prepared",

                    data: preparedData,

                    backgroundColor: "#142D50",

                    borderRadius: 6

                },

                {

                    label: "Consumed",

                    data: consumedData,

                    backgroundColor: "#F4C542",

                    borderRadius: 6

                }

            ]

        },


        options: {

            responsive: true,

            maintainAspectRatio: false,

            plugins: {

                legend: {

                    position: "bottom"

                }

            },

            scales: {

                y: {

                    beginAtZero: true

                }

            }

        }

    });


    /* WASTAGE DOUGHNUT CHART */

    const wastageCanvas =
        document.getElementById("wastageChart");


    const nonZeroWastage = labels
        .map((label, index) => ({
            label: label,
            value: wastedData[index]
        }))
        .filter(item => item.value > 0);


    wastageChart = new Chart(wastageCanvas, {

        type: "doughnut",

        data: {

            labels: nonZeroWastage.map(item => item.label),

            datasets: [

                {

                    data: nonZeroWastage.map(item => item.value),

                    backgroundColor: [

                        "#142D50",

                        "#F4C542",

                        "#36845B",

                        "#D69E13",

                        "#55799F",

                        "#C84C4C"

                    ],

                    borderColor: "#FFF9EB",

                    borderWidth: 3

                }

            ]

        },


        options: {

            responsive: true,

            maintainAspectRatio: false,

            cutout: "60%",

            plugins: {

                legend: {

                    position: "bottom"

                }

            }

        }

    });

}


/* 13. UPDATE ENTIRE WEBSITE */

function initialiseWebsite() {

    updateDashboard();

    updateHistory();

    updateMatrices();

    updateCharts();

}


/* 14. INITIALISE WEBSITE */

loadRecords();


document.getElementById("date").value =
    new Date().toISOString().slice(0, 10);


initialiseWebsite();