function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = String(text);
    return div.innerHTML;
}

const cleaningDay = 21;
const points = Array.from({ length: 30 }, (_, index) => {
    const day = index + 1;
    const daysSinceCleaning = day < cleaningDay ? index : day - cleaningDay;
    const temperatureRise = 24 - 0.3 * daysSinceCleaning;
    const heatDutyWatts = 1000 * 1.0 * 4.18 * temperatureRise;
    // Equal heat-capacity rates give equal terminal temperature differences.
    const lmtd = 90 - (25 + temperatureRise);
    const coefficient = heatDutyWatts / (8 * lmtd);
    return { x: day, y: coefficient };
});

lineChart(document.querySelector("#trend"), {
    xLabel: "Operating day",
    yLabel: "U (W/m² K)",
    series: [{ name: "Synthetic readings", color: "#087f77", points }],
    markers: [{ x: cleaningDay, label: "Simulated cleaning" }],
});

const before = points[cleaningDay - 2].y.toFixed(1);
const after = points[cleaningDay - 1].y.toFixed(1);
document.querySelector("#summary").textContent =
    `Day ${cleaningDay} cleaning scenario · U recovers from ${before} to ${after} W/m² K.`;
