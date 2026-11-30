// Dependency-free line chart.
// lineChart(container, {
//     series: [{ name, color, points: [{ x, y }], dashed, dots }],
//     xType: "date" | "number",      // x values: "YYYY-MM-DD" strings or numbers
//     yLabel, xLabel, yDecimals,
//     markers: [{ x, label, color }],    // vertical lines
//     levels:  [{ y, label, color }],    // horizontal lines
// })

const SVG_NS = "http://www.w3.org/2000/svg";

function svgElement(tag, attributes) {
    const element = document.createElementNS(SVG_NS, tag);
    Object.entries(attributes || {}).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
}

function niceTicks(min, max, count) {
    if (min === max) { min -= 1; max += 1; }
    const raw = (max - min) / count;
    const power = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map(m => m * power).find(s => s >= raw);
    // Ticks enclose the whole data range
    const ticks = [];
    const last = Math.ceil(max / step - 1e-9) * step;
    for (let v = Math.floor(min / step + 1e-9) * step; v <= last + step * 1e-9; v += step) ticks.push(v);
    return ticks;
}

function formatTick(value, decimals, inLakh) {
    if (inLakh) return (value / 1e5).toFixed(value % 1e5 ? 1 : 0) + "L";
    return Number(value).toFixed(decimals);
}

function lineChart(container, options) {

    // Narrower viewBox for half-width charts keeps their text readable
    const width = options.width || 760, height = 280;
    const pad = { left: 70, right: 20, top: 16, bottom: 44 };
    const isDate = options.xType === "date";
    const toX = value => isDate ? new Date(value + "T00:00:00").getTime() : Number(value);
    const decimals = options.yDecimals ?? 1;

    const series = options.series
        .map(s => ({ ...s, points: s.points.filter(p => p.y !== null && p.y !== undefined && Number.isFinite(p.y)) }))
        .filter(s => s.points.length);

    container.innerHTML = "";
    if (!series.length) {
        container.innerHTML = `<p class="no-result">No data to plot yet</p>`;
        return;
    }

    const xs = series.flatMap(s => s.points.map(p => toX(p.x)))
        .concat((options.markers || []).map(m => toX(m.x)));
    const ys = series.flatMap(s => s.points.map(p => p.y))
        .concat((options.levels || []).map(l => l.y));

    let [xMin, xMax] = [Math.min(...xs), Math.max(...xs)];
    if (xMin === xMax) { xMin -= 1; xMax += 1; }
    const yTicks = niceTicks(Math.min(...ys), Math.max(...ys), 5);
    const [yMin, yMax] = [yTicks[0], yTicks[yTicks.length - 1]];
    // Rupee-sized axes read better in lakh, all ticks alike
    const inLakh = Math.max(Math.abs(yMin), Math.abs(yMax)) >= 1e5;

    const sx = x => pad.left + (toX(x) - xMin) / (xMax - xMin) * (width - pad.left - pad.right);
    const sy = y => height - pad.bottom - (y - yMin) / (yMax - yMin || 1) * (height - pad.top - pad.bottom);

    const svg = svgElement("svg", { viewBox: `0 0 ${width} ${height}`, class: "chart-svg", role: "img" });

    // Grid and y axis
    yTicks.forEach(tick => {
        svg.appendChild(svgElement("line", {
            x1: pad.left, x2: width - pad.right, y1: sy(tick), y2: sy(tick), class: "chart-gridline",
        }));
        const label = svgElement("text", { x: pad.left - 8, y: sy(tick) + 4, class: "chart-tick", "text-anchor": "end" });
        label.textContent = formatTick(tick, decimals, inLakh);
        svg.appendChild(label);
    });

    // X axis ticks
    const xTickCount = 6;
    for (let i = 0; i <= xTickCount; i++) {
        const value = xMin + (xMax - xMin) * i / xTickCount;
        const x = pad.left + (width - pad.left - pad.right) * i / xTickCount;
        const label = svgElement("text", { x, y: height - pad.bottom + 18, class: "chart-tick", "text-anchor": "middle" });
        label.textContent = isDate
            ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "2-digit" })
            : Math.round(value);
        svg.appendChild(label);
    }

    if (options.xLabel) {
        const label = svgElement("text", { x: (pad.left + width - pad.right) / 2, y: height - 6, class: "chart-axis-label", "text-anchor": "middle" });
        label.textContent = options.xLabel;
        svg.appendChild(label);
    }
    if (options.yLabel) {
        const label = svgElement("text", {
            x: -(pad.top + height - pad.bottom) / 2, y: 14, class: "chart-axis-label",
            "text-anchor": "middle", transform: "rotate(-90)",
        });
        label.textContent = options.yLabel;
        svg.appendChild(label);
    }

    // Reference levels and markers
    (options.levels || []).forEach(level => {
        svg.appendChild(svgElement("line", {
            x1: pad.left, x2: width - pad.right, y1: sy(level.y), y2: sy(level.y),
            class: "chart-level", stroke: level.color || "#6b7280",
        }));
        const label = svgElement("text", { x: width - pad.right - 4, y: sy(level.y) - 5, class: "chart-tick", "text-anchor": "end" });
        label.textContent = level.label;
        svg.appendChild(label);
    });

    (options.markers || []).forEach((marker, index) => {
        const x = sx(marker.x);
        svg.appendChild(svgElement("line", {
            x1: x, x2: x, y1: pad.top, y2: height - pad.bottom,
            class: "chart-marker", stroke: marker.color || "#6b7280",
        }));
        // Stagger labels so close markers (e.g. Today / Clean) stay readable
        const nearRightEdge = x > width - pad.right - 90;
        const label = svgElement("text", {
            x: nearRightEdge ? x - 4 : x + 4, y: pad.top + 10 + index * 14,
            class: "chart-marker-label", fill: marker.color || "#374151",
            "text-anchor": nearRightEdge ? "end" : "start",
        });
        label.textContent = marker.label;
        svg.appendChild(label);
    });

    // Series
    series.forEach(s => {
        if (s.dots) {
            s.points.forEach(p => svg.appendChild(svgElement("circle", {
                cx: sx(p.x), cy: sy(p.y), r: 2.2, fill: s.color, opacity: 0.75,
            })));
        } else {
            const path = s.points.map((p, i) => `${i ? "L" : "M"}${sx(p.x).toFixed(1)},${sy(p.y).toFixed(1)}`).join(" ");
            svg.appendChild(svgElement("path", {
                d: path, fill: "none", stroke: s.color, "stroke-width": 2,
                "stroke-dasharray": s.dashed ? "6 4" : "none", "stroke-linejoin": "round",
            }));
        }
    });

    // Hover: nearest point of each series at the cursor's x
    const guide = svgElement("line", { y1: pad.top, y2: height - pad.bottom, class: "chart-guide", visibility: "hidden" });
    svg.appendChild(guide);
    const tooltip = document.createElement("div");
    tooltip.className = "chart-tooltip";
    tooltip.hidden = true;

    svg.addEventListener("mousemove", event => {
        const box = svg.getBoundingClientRect();
        const px = (event.clientX - box.left) / box.width * width;
        if (px < pad.left || px > width - pad.right) { tooltip.hidden = true; guide.setAttribute("visibility", "hidden"); return; }
        const xValue = xMin + (px - pad.left) / (width - pad.left - pad.right) * (xMax - xMin);

        const rows = [];
        let xLabelText = null;
        series.forEach(s => {
            const nearest = s.points.reduce((best, p) =>
                Math.abs(toX(p.x) - xValue) < Math.abs(toX(best.x) - xValue) ? p : best);
            if (Math.abs(toX(nearest.x) - xValue) > (xMax - xMin) / 20) return;
            xLabelText = xLabelText || nearest.x;
            rows.push(`<div><span class="chart-swatch" style="background:${s.color}"></span>${escapeHtml(s.name)}: <strong>${formatTick(nearest.y, decimals + 1, inLakh)}</strong></div>`);
        });
        if (!rows.length) { tooltip.hidden = true; return; }

        guide.setAttribute("x1", px); guide.setAttribute("x2", px); guide.setAttribute("visibility", "visible");
        const heading = isDate
            ? new Date(xLabelText + "T00:00:00").toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
            : `${options.xLabel || "x"}: ${xLabelText}`;
        tooltip.innerHTML = `<div class="chart-tooltip-title">${escapeHtml(heading)}</div>${rows.join("")}`;
        tooltip.hidden = false;
        const left = event.clientX - container.getBoundingClientRect().left;
        tooltip.style.left = `${Math.min(left + 12, container.clientWidth - 200)}px`;
        tooltip.style.top = `${event.clientY - container.getBoundingClientRect().top + 12}px`;
    });
    svg.addEventListener("mouseleave", () => { tooltip.hidden = true; guide.setAttribute("visibility", "hidden"); });

    // Legend
    const legend = document.createElement("div");
    legend.className = "chart-legend";
    legend.innerHTML = series.map(s => `
        <span><span class="chart-swatch ${s.dashed ? "dashed" : ""}" style="background:${s.color}"></span>${escapeHtml(s.name)}</span>
    `).join("");

    container.appendChild(legend);
    container.appendChild(svg);
    container.appendChild(tooltip);
}
