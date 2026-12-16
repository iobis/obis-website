async function fetchTaxonomy(query) {
    const params = new URLSearchParams(query);
    const url = `https://api.obis.org/statistics/taxonomy?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    return await response.json();
}

// Toggle between the Plotly sunburst and the custom treemap without deleting either path.
const TAXONOMY_CHART = "sunburst"; // "sunburst" | "treemap"
const SUNBURST_HEIGHT = 600;

function convertToSunburst(taxonomyTree) {
    const { labels, parents, values } = flattenForSunburst(taxonomyTree);
    const plotlyData = [{
      type: "sunburst",
      labels,
      parents,
      values,
      leaf: { opacity: 1 },
      branchvalues: "total"
    }];
    return plotlyData;
}

function flattenForSunburst(node, parent = "") {
    const labels = [];
    const parents = [];
    const values = [];

    function recurse(currentNode, currentParent) {
        let { name, value, children } = currentNode;

        if (name === currentParent) {
            name = `${name}_child`;
        }

        if (typeof value !== "number" && Array.isArray(children)) {
            value = children.reduce((sum, child) => {
                return sum + (typeof child.value === "number" ? child.value : 0);
            }, 0);
        }

        labels.push(name);
        parents.push(currentParent);
        values.push(value);

        if (children && children.length > 0) {
            for (const child of children) {
                recurse(child, name);
            }
        }
    }

    recurse(node, parent);
    return { labels, parents, values };
}

const TREEMAP_GAP = 1;
const TREEMAP_HEADER = 20;
const TREEMAP_MAX_PHYLA = 12;
const TREEMAP_MAX_CLASSES = 8;
const TREEMAP_HEIGHT = 320;
const TREEMAP_SURFACE = "#f8fafc";
const TREEMAP_FILL_OPACITY = 0.55;
const TREEMAP_BASE_COLORS = ["#4e79a7", "#f28e2c", "#e15759", "#76b7b2", "#59a14f", "#edc949", "#af7aa1", "#ff9da7", "#9c755f", "#bab0ab"];

function blendTreemapColor(hex, opacity = TREEMAP_FILL_OPACITY, surface = TREEMAP_SURFACE) {
    const parse = (value) => {
        const h = value.replace("#", "");
        return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
    };
    const [r, g, b] = parse(hex);
    const [sr, sg, sb] = parse(surface);
    const mix = (c, s) => Math.round(c * opacity + s * (1 - opacity));
    return `rgb(${mix(r, sr)}, ${mix(g, sg)}, ${mix(b, sb)})`;
}

const TREEMAP_COLORS = TREEMAP_BASE_COLORS.map((hex) => blendTreemapColor(hex));

function byTreemapValue(a, b) {
    return b.value - a.value || a.name.localeCompare(b.name);
}

function limitNodes(nodes, max) {
    if (nodes.length <= max) return nodes;
    const kept = nodes.slice(0, max);
    const otherValue = nodes.slice(max).reduce((sum, item) => sum + item.value, 0);
    if (otherValue > 0) {
        kept.push({ name: "Other", value: otherValue, children: [{ name: "Other", value: otherValue }] });
    }
    return kept;
}

function limitClasses(classes) {
    if (classes.length <= TREEMAP_MAX_CLASSES) return classes;
    const kept = classes.slice(0, TREEMAP_MAX_CLASSES);
    const otherValue = classes.slice(TREEMAP_MAX_CLASSES).reduce((sum, item) => sum + item.value, 0);
    if (otherValue > 0) kept.push({ name: "Other", value: otherValue });
    return kept;
}

function phylumClassTree(root) {
    const phyla = [];
    for (const phylum of root?.children || []) {
        if (!phylum?.name) continue;
        const classes = [];
        for (const child of phylum.children || []) {
            const value = Number(child?.value) || 0;
            if (value > 0 && child?.name) classes.push({ name: child.name, value });
        }
        const classSum = classes.reduce((sum, item) => sum + item.value, 0);
        const phylumValue = Number(phylum.value) || 0;
        const leftover = Math.max(0, phylumValue - classSum);
        // Records identified only to phylum (no class) — show as their own tile.
        if (leftover > 0) classes.push({ name: phylum.name, value: leftover });
        if (!classes.length && phylumValue > 0) {
            classes.push({ name: phylum.name, value: phylumValue });
        }
        if (!classes.length) continue;
        classes.sort(byTreemapValue);
        const limited = limitClasses(classes);
        phyla.push({
            name: phylum.name,
            value: limited.reduce((sum, item) => sum + item.value, 0),
            children: limited,
        });
    }
    phyla.sort(byTreemapValue);
    if (!phyla.length) return null;
    return { name: "Records", children: limitNodes(phyla, TREEMAP_MAX_PHYLA) };
}

function tileBinary(parent, x0, y0, x1, y1) {
    const nodes = parent.children;
    const n = nodes.length;
    const sums = new Array(n + 1);
    sums[0] = 0;
    let sum = 0;
    for (let i = 0; i < n; i++) {
        sum += nodes[i].value;
        sums[i + 1] = sum;
    }

    partition(0, n, parent.value, x0, y0, x1, y1);

    function partition(i, j, value, left, top, right, bottom) {
        if (i >= j - 1) {
            const node = nodes[i];
            node.x0 = left;
            node.y0 = top;
            node.x1 = right;
            node.y1 = bottom;
            return;
        }

        const valueOffset = sums[i];
        const valueTarget = value / 2 + valueOffset;
        let k = i + 1;
        let hi = j - 1;
        while (k < hi) {
            const mid = (k + hi) >>> 1;
            if (sums[mid] < valueTarget) k = mid + 1;
            else hi = mid;
        }
        if (valueTarget - sums[k - 1] < sums[k] - valueTarget && i + 1 < k) k -= 1;

        const valueLeft = sums[k] - valueOffset;
        const valueRight = value - valueLeft;
        if (right - left > bottom - top) {
            const xk = value ? (left * valueRight + right * valueLeft) / value : right;
            partition(i, k, valueLeft, left, top, xk, bottom);
            partition(k, j, valueRight, xk, top, right, bottom);
        } else {
            const yk = value ? (top * valueRight + bottom * valueLeft) / value : bottom;
            partition(i, k, valueLeft, left, top, right, yk);
            partition(k, j, valueRight, left, yk, right, bottom);
        }
    }
}

function treemapSidePadding(depth) {
    return depth === 0 ? TREEMAP_GAP : 0;
}

function treemapTopPadding(depth) {
    if (depth === 0) return TREEMAP_GAP;
    if (depth === 1) return TREEMAP_HEADER + TREEMAP_GAP;
    return 0;
}

function positionTreemap(node, depth, paddingStack) {
    let pad = paddingStack[depth] || 0;
    let x0 = node.x0 + pad;
    let y0 = node.y0 + pad;
    let x1 = node.x1 - pad;
    let y1 = node.y1 - pad;
    if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
    if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
    node.x0 = x0;
    node.y0 = y0;
    node.x1 = x1;
    node.y1 = y1;
    if (!node.children?.length) return;

  pad = paddingStack[depth + 1] = TREEMAP_GAP / 2;
  // Header padding is top-only; using it on y1 left empty bands under every phylum.
  x0 += treemapSidePadding(depth) - pad;
  y0 += treemapTopPadding(depth) - pad;
  x1 -= treemapSidePadding(depth) - pad;
  y1 -= treemapSidePadding(depth) - pad;
  if (x1 < x0) x0 = x1 = (x0 + x1) / 2;
  if (y1 < y0) y0 = y1 = (y0 + y1) / 2;
  tileBinary(node, x0, y0, x1, y1);
    for (const child of node.children) positionTreemap(child, depth + 1, paddingStack);
}

function roundTreemapNode(node) {
    node.x0 = Math.round(node.x0);
    node.y0 = Math.round(node.y0);
    node.x1 = Math.round(node.x1);
    node.y1 = Math.round(node.y1);
    for (const child of node.children || []) roundTreemapNode(child);
}

function layoutTreemap(tree, width, height) {
    if (!tree?.children?.length || width < 40 || height < 40) return [];
    const root = {
        name: tree.name,
        value: tree.children.reduce((sum, item) => sum + item.value, 0),
        x0: 0,
        y0: 0,
        x1: width,
        y1: height,
        children: tree.children.map((phylum, index) => ({
            name: phylum.name,
            value: phylum.value,
            color: TREEMAP_COLORS[index % TREEMAP_COLORS.length],
            children: phylum.children.map((item) => ({ name: item.name, value: item.value })),
        })),
    };
    positionTreemap(root, 0, [0]);
    roundTreemapNode(root);
    return root.children.map((phylum) => ({
        name: phylum.name,
        value: phylum.value,
        color: phylum.color,
        x: phylum.x0,
        y: phylum.y0,
        width: Math.max(0, phylum.x1 - phylum.x0),
        height: Math.max(0, phylum.y1 - phylum.y0),
        classes: (phylum.children || []).map((item) => ({
            name: item.name,
            value: item.value,
            phylum: phylum.name,
            x: item.x0,
            y: item.y0,
            width: Math.max(0, item.x1 - item.x0),
            height: Math.max(0, item.y1 - item.y0),
        })),
    }));
}

function formatTreemapNumber(value) {
    if (value == null || value === "" || Number.isNaN(Number(value))) return "";
    return new Intl.NumberFormat("en-US").format(value);
}

function truncateSvgText(node, text, available) {
    if (!text || available < 28) {
        node.textContent = "";
        return;
    }
    let label = text;
    node.textContent = label;
    const length = () => (typeof node.getComputedTextLength === "function" ? node.getComputedTextLength() : label.length * 6);
    while (label.length > 3 && length() > available) {
        label = label.slice(0, -1);
        node.textContent = `${label}…`;
    }
}

function recordsLabel(count) {
    return count === 1 ? "1 record" : `${formatTreemapNumber(count)} records`;
}

function fitsTreemapLabel(cell) {
    return cell.width >= 36 && cell.height >= 14;
}

function mountTaxonomyTreemap(container, tree) {
    container.classList.add("taxonomy-treemap");
    container.setAttribute("role", "img");
    container.setAttribute("aria-label", "Records by phylum and class");
    container.innerHTML = "";

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    container.appendChild(svg);

    let tooltip = document.querySelector(".taxonomy-treemap-tooltip");
    if (!tooltip) {
        tooltip = document.createElement("div");
        tooltip.className = "taxonomy-treemap-tooltip";
        tooltip.hidden = true;
        document.body.appendChild(tooltip);
    }

    function showTip(event, text) {
        tooltip.hidden = false;
        tooltip.textContent = text;
        tooltip.style.left = `${Math.min(event.clientX + 12, window.innerWidth - 220)}px`;
        tooltip.style.top = `${Math.min(event.clientY + 12, window.innerHeight - 36)}px`;
    }

    function hideTip() {
        tooltip.hidden = true;
    }

    function render() {
        const width = container.clientWidth;
        const height = container.clientHeight;
        svg.setAttribute("width", width);
        svg.setAttribute("height", height);
        svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
        svg.replaceChildren();

        if (width < 40 || height < 40) return;

        function paintRect(x, y, w, h, fill, onMove, onLeave) {
            const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
            rect.setAttribute("x", x);
            rect.setAttribute("y", y);
            rect.setAttribute("width", Math.max(0, w));
            rect.setAttribute("height", Math.max(0, h));
            rect.setAttribute("fill", fill);
            rect.addEventListener("mousemove", onMove);
            rect.addEventListener("mouseleave", onLeave);
            svg.appendChild(rect);
            return rect;
        }

        const nodes = layoutTreemap(tree, width, height);
        for (const phylum of nodes) {
            const showHeader = phylum.height >= TREEMAP_HEADER + 4;
            const tipText = `${phylum.name} — ${recordsLabel(phylum.value)}`;
            const visibleClasses = phylum.classes.filter((cell) => cell.width > 0 && cell.height > 0);

            // Fill the whole cell only when class tiles collapsed — avoids large empty voids
            // while keeping normal 1px hairlines between header/class tiles.
            if (!visibleClasses.length) {
                paintRect(phylum.x, phylum.y, phylum.width, phylum.height, phylum.color,
                    (event) => showTip(event, tipText), hideTip);
            }

            if (showHeader) {
                paintRect(phylum.x, phylum.y, phylum.width, Math.min(TREEMAP_HEADER, phylum.height), phylum.color,
                    (event) => showTip(event, tipText), hideTip);

                const phylumLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
                phylumLabel.setAttribute("class", "taxonomy-phylum-label");
                phylumLabel.setAttribute("x", phylum.x + 4);
                phylumLabel.setAttribute("y", phylum.y + 14);
                svg.appendChild(phylumLabel);
                truncateSvgText(phylumLabel, phylum.name, phylum.width - 8);
            }

            for (const cell of visibleClasses) {
                paintRect(cell.x, cell.y, cell.width, cell.height, phylum.color,
                    (event) => showTip(event, `${cell.phylum} · ${cell.name} — ${recordsLabel(cell.value)}`), hideTip);

                if (!fitsTreemapLabel(cell)) continue;

                const classLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
                classLabel.setAttribute("class", "taxonomy-class-label");

                const nameSpan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
                nameSpan.setAttribute("x", cell.x + 4);
                nameSpan.setAttribute("y", cell.y + 13);
                classLabel.appendChild(nameSpan);

                if (cell.height >= 28) {
                    const valueSpan = document.createElementNS("http://www.w3.org/2000/svg", "tspan");
                    valueSpan.setAttribute("class", "taxonomy-class-value");
                    valueSpan.setAttribute("x", cell.x + 4);
                    valueSpan.setAttribute("dy", "1.1em");
                    valueSpan.textContent = formatTreemapNumber(cell.value);
                    classLabel.appendChild(valueSpan);
                }

                svg.appendChild(classLabel);
                truncateSvgText(nameSpan, cell.name, cell.width - 8);
            }
        }
    }

    render();
    const observer = new ResizeObserver(render);
    observer.observe(container);
    return () => {
        observer.disconnect();
        hideTip();
    };
}

function renderTable(element, results, totalResults, skip, pageSize, renderItem, onPageChange) {
    const resultsDiv = document.getElementById(element);
    
    const content = document.createElement('div');
    
    results.forEach(item => {
        const div = document.createElement("div");
        div.className = "result";
        div.innerHTML = renderItem(item);
        content.appendChild(div);
    });

    const totalPages = Math.ceil(totalResults / pageSize);
    const currentPage = Math.floor(skip / pageSize) + 1;
    
    const paginationDiv = document.createElement("div");
    paginationDiv.id = "pagination";
    paginationDiv.className = "mt-3";

    let paginationHtml = `<div class="d-flex flex-column flex-md-row align-items-center mt-4">`;
    paginationHtml += `<div class="d-flex mb-2 mb-md-0">`;
    paginationHtml += `<button class="btn btn-sm me-2 pagination-prev" ${skip === 0 ? 'disabled' : ''}>Previous</button>`;
    paginationHtml += `<button class="btn btn-sm pagination-next" ${skip + pageSize >= totalResults ? 'disabled' : ''}>Next</button>`;
    paginationHtml += `</div>`;
    paginationHtml += `<div class="ms-3">Showing ${skip + 1}-${Math.min(skip + pageSize, totalResults)} of ${totalResults.toLocaleString("en-US")} results</div>`;
    paginationHtml += `</div>`;
    paginationDiv.innerHTML = paginationHtml;

    content.appendChild(paginationDiv);

    resultsDiv.innerHTML = '';
    resultsDiv.appendChild(content);

    const prevButton = paginationDiv.querySelector('.pagination-prev');
    const nextButton = paginationDiv.querySelector('.pagination-next');
    
    if (prevButton && !prevButton.disabled) {
        prevButton.addEventListener('click', () => onPageChange(skip - pageSize));
    }
    if (nextButton && !nextButton.disabled) {
        nextButton.addEventListener('click', () => onPageChange(skip + pageSize));
    }
}

function renderDatasetItem(item) {
    const recordCount = item.records || (item.statistics && item.statistics.Occurrence);
    return `
        <div class="d-flex align-items-center gap-2">
            <a href="/dataset/${item.id}"><strong>${item.title}</strong></a>
            <span class="badge bg-light text-dark">${recordCount.toLocaleString("en-US")} records</span>
        </div>
        <p>${item.url}</p>
    `;
}

function renderTaxonItem(item) {
    const lineage = [];
    if (item.kingdom) lineage.push(item.kingdom);
    if (item.phylum) lineage.push(item.phylum);
    if (item.class) lineage.push(item.class);
    if (item.order) lineage.push(item.order);
    if (item.family) lineage.push(item.family);
    if (item.genus) lineage.push(item.genus);
    
    return `
        <div class="taxon-result">
            <div class="d-flex align-items-center gap-2">
                ${item.commonName ? `<span>${item.commonName}</span>` : ``}
                <a href="/taxon/${item.taxonID}"><strong>${item.scientificName}</strong></a>
                ${item.scientificNameAuthorship ? `<span class="text-muted">${item.scientificNameAuthorship}</span>` : ''}
                ${item.taxonomicStatus !== 'accepted' ? `<span class="badge bg-warning">${item.taxonomicStatus}</span>` : ''}
                ${item.taxonRank ? `<span class="badge bg-light text-dark">${item.taxonRank}</span>` : ''}
                ${item.category ? renderRedListBadge(item.category) : ''}
            </div>
            <p>
                ${lineage.length > 0 ? lineage.join(' > ') : ''}
                ${item.acceptedNameUsage && item.taxonomicStatus !== 'accepted' ? 
                    `<br>Accepted name: <a href="/taxon/${item.acceptedNameUsageID}">${item.acceptedNameUsage}</a>` : 
                    ''}
            </p>
        </div>
    `;
}

function renderAreaItem(item) {
    return `
        <div class="area-result">
            <div class="d-flex align-items-center gap-2 mb-2">
                <a href="/area/${item.id}"><strong>${item.name}</strong></a>
                ${item.type && item.type != 'obis' ? `<span class="badge bg-light text-dark">${item.type.toUpperCase()}</span>` : ''}
            </div>
        </div>
    `;
}

function renderCountryItem(item) {
    return `
        <div class="area-result">
            <div class="d-flex align-items-center gap-2 mb-2">
                <a href="/country/${item.id}"><strong>${item.country}</strong></a>
            </div>
        </div>
    `;
}

function renderPublisherItem(item) {
    return `
        <div class="area-result">
            <div class="d-flex align-items-center gap-2 mb-3">
                <a href="/organization/${item.id}"><strong>${item.name}</strong></a>
                <span class="badge bg-light text-dark">${item.records.toLocaleString("en-US")} records</span>
            </div>
        </div>
    `;
}

async function renderTimeplot(element, query) {
    const params = new URLSearchParams(query);
    const url = `https://api.obis.org/statistics/years?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const results = await response.json();
    
    const years = results.map(d => d.year);
    let minYear = Math.min(...years);
    let maxYear = Math.max(...years);

    let startYear = 1950;
    let endYear = new Date().getFullYear();

    if (maxYear && maxYear < 1950) {
        startYear = minYear - 5;
    }
    
    const filteredResults = results.filter(r => r.year >= startYear);
    
    if (filteredResults.length === 0) {
        document.getElementById(element).innerHTML = '<div style="display: flex; align-items: center; justify-content: center; height: 350px;">No date information available</div>';
        return;
    }
    
    const yearMap = new Map();
    for (let year = startYear; year <= endYear; year++) {
        yearMap.set(year, 0);
    }
    
    filteredResults.forEach(r => yearMap.set(r.year, r.records));
    
    const data = [{
        type: 'bar',
        x: Array.from(yearMap.keys()),
        y: Array.from(yearMap.values()),
        marker: {
            color: '#B1B695'
        }
    }];

    const layout = {
        xaxis: {
            title: 'Year',
            type: 'linear',
            tickformat: 'd',
            fixedrange: true
        },
        yaxis: {
            automargin: true,
            title: {
                text: 'Records',
                standoff: 10
            },
            fixedrange: true,
            range: [0, null]
        },
        margin: {
            l: 50,
            r: 20,
            b: 50,
            t: 50,
            pad: 4
        },
        height: 350
    };

    Plotly.newPlot(document.getElementById(element), data, layout, {
        responsive: true,
        displayModeBar: false
    });
}

async function renderEnvironmentPlots(element, query) {
    const params = new URLSearchParams(query);
    const url = `https://api.obis.org/statistics/env?${params.toString()}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const data = await response.json();

    const sstData = [{
        type: 'bar',
        x: data.sst.map(d => `${d.sst}-${d.sst + 5}`),
        y: data.sst.map(d => d.records),
        name: 'SST',
        marker: {
            color: '#B1B695'
        }
    }];

    const sssData = [{
        type: 'bar',
        x: data.sss.map(d => `${d.sss}-${d.sss + 5}`),
        y: data.sss.map(d => d.records),
        name: 'SSS',
        marker: {
            color: '#B1B695'
        }
    }];

    const depthData = [{
        type: 'bar',
        x: data.depth.map((d, i) => {
            const nextDepth = i < data.depth.length - 1 ? data.depth[i + 1].from : d.from + 1000;
            return `${d.from}-${nextDepth}`;
        }),
        y: data.depth.map(d => d.records),
        name: 'Depth',
        marker: {
            color: '#B1B695'
        }
    }];

    const sstLayout = {
        xaxis: {
            title: {
                text: 'Sea surface temperature (°C)',
                standoff: 10
            },
            type: 'category',
            fixedrange: true
        },
        yaxis: {
            title: {
                text: "Records",
                standoff: 10
            },
            fixedrange: true
        },
        margin: {
            l: 50,
            r: 20,
            b: 50,
            t: 0,
            pad: 4
        },
        height: 150
    };

    const sssLayout = {
        xaxis: {
            title: {
                text: 'Sea surface salinity (PSU)',
                standoff: 10
            },
            type: 'category',
            fixedrange: true
        },
        yaxis: {
            title: {
                text: "Records",
                standoff: 10
            },
            fixedrange: true
        },
        margin: {
            l: 50,
            r: 20,
            b: 50,
            t: 0,
            pad: 4
        },
        height: 150
    };

    const depthLayout = {
        xaxis: {
            title: {
                text: 'Sample depth (m)',
                standoff: 10
            },
            type: 'category',
            tickangle: -45,
            tickfont: {
                size: 10
            },
            fixedrange: true
        },
        yaxis: {
            title: {
                text: "Records",
                standoff: 10
            },
            fixedrange: true
        },
        margin: {
            l: 50,
            r: 20,
            b: 100,
            t: 0,
            pad: 4
        },
        height: 170
    };

    const config = {
        responsive: true,
        displayModeBar: false
    };

    const container = document.createElement('div');
    container.style.display = 'flex';
    container.style.flexDirection = 'column';
    container.style.gap = '20px';
    document.getElementById(element).appendChild(container);

    const sstContainer = document.createElement('div');
    const sssContainer = document.createElement('div');
    const depthContainer = document.createElement('div');

    container.appendChild(sstContainer);
    container.appendChild(sssContainer);
    container.appendChild(depthContainer);

    Plotly.newPlot(sstContainer, sstData, sstLayout, config);
    Plotly.newPlot(sssContainer, sssData, sssLayout, config);
    Plotly.newPlot(depthContainer, depthData, depthLayout, config);
}

function renderDatasetTable(containerId, filter, pageSize = 10) {
    let currentSkip = 0;

    async function fetchDatasets(skip = 0) {
        currentSkip = skip;
        
        const params = new URLSearchParams({
            size: pageSize,
            skip: skip,
            ...filter
        });
        
        const url = `https://api.obis.org/dataset?${params}`;
        const resultsDiv = document.getElementById(containerId);

        // fix height
        if (Array.from(resultsDiv.children).some(child => child.tagName === 'DIV')) {
            const height = resultsDiv.offsetHeight;
            resultsDiv.style.height = height + "px";
        }

        resultsDiv.innerHTML = "<p>Searching...</p>";

        try {
            const response = await fetch(url);
            const data = await response.json();

            if (data && data.results && data.results.length > 0) {
                renderTable(containerId, data.results, data.total, skip, pageSize, renderDatasetItem, fetchDatasets);
            } else {
                resultsDiv.innerHTML = "<p>No results found.</p>";
            }
        } catch (error) {
            resultsDiv.innerHTML = "<p>Error fetching results.</p>";
            console.error(error);
        }

        // reset height
        requestAnimationFrame(() => {
            resultsDiv.style.height = "";
        });

    }

    fetchDatasets();
        
}

function renderPublisherTable(containerId, filter, pageSize = 10) {
    let currentSkip = 0;

    async function fetchPublishers(skip = 0) {
        currentSkip = skip;
        
        const params = new URLSearchParams({
            size: pageSize,
            skip: skip,
            ...filter
        });
        
        const url = `https://api.obis.org/institute?${params}`;
        const resultsDiv = document.getElementById(containerId);

        // fix height
        if (Array.from(resultsDiv.children).some(child => child.tagName === 'DIV')) {
            const height = resultsDiv.offsetHeight;
            resultsDiv.style.height = height + "px";
        }

        resultsDiv.innerHTML = "<p>Searching...</p>";

        try {
            const response = await fetch(url);
            const data = await response.json();

            if (data && data.results && data.results.length > 0) {
                renderTable(containerId, data.results, data.total, skip, pageSize, renderPublisherItem, fetchPublishers);
            } else {
                resultsDiv.innerHTML = "<p>No results found.</p>";
            }
        } catch (error) {
            resultsDiv.innerHTML = "<p>Error fetching results.</p>";
            console.error(error);
        }

        // reset height
        requestAnimationFrame(() => {
            resultsDiv.style.height = "";
        });

    }

    fetchPublishers();
        
}

function renderTaxonTable(containerId, endpoint, filter, pageSize = 10) {
    let currentSkip = 0;

    async function fetchTaxa(skip = 0) {
        currentSkip = skip;
        
        const params = new URLSearchParams({
            size: pageSize,
            skip: skip,
            ...filter
        });
        
        const url = `https://api.obis.org${endpoint}?${params}`;
        const resultsDiv = document.getElementById(containerId);

        // fix height
        if (Array.from(resultsDiv.children).some(child => child.tagName === 'DIV')) {
            const height = resultsDiv.offsetHeight;
            resultsDiv.style.height = height + "px";
        }

        resultsDiv.innerHTML = "<p>Searching...</p>";

        try {
            const response = await fetch(url);
            const data = await response.json();

            if (data && data.results && data.results.length > 0) {
                renderTable(containerId, data.results, data.total, skip, pageSize, renderTaxonItem, fetchTaxa);
            } else {
                resultsDiv.innerHTML = "<p>No results found.</p>";
            }
        } catch (error) {
            resultsDiv.innerHTML = "<p>Error fetching results.</p>";
            console.error(error);
        }

        // reset height
        requestAnimationFrame(() => {
            resultsDiv.style.height = "";
        });

    }

    fetchTaxa();
        
}

function renderOccurrenceTable(containerId, endpoint, filter, pageSize = 10) {

    const fields = [
        "phylum",
        "class",
        "order",
        "scientificName",
        "verbatimIdentification",
        "eventDate",
        "decimalLongitude",
        "decimalLatitude",
        "dataset_id",
        "occurrenceID",
        "institutionID",
        "collectionID",
        "datasetID",
        "institutionCode",
        "collectionCode", 
        "ownerInstitutionCode",
        "catalogNumber",
        "recordNumber", 
        "materialEntityID",
        "associatedSequences",
        "materialSampleID",
        "eventID", 
        "parentEventID",
        "fieldNumber",
        "taxonConceptID"
    ];

    let afterStack = [null];
    let currentPage = 0;
    let totalResults = 0;

    async function fetchOccurrences(page) {
        let after = afterStack[page] || null;
        currentPage = page;

        const paramsObj = {
            size: pageSize,
            ...filter
        };
        if (after) paramsObj.after = after;

        const params = new URLSearchParams(paramsObj);
        const url = `https://api.obis.org${endpoint}?${params}`;
        const resultsDiv = document.getElementById(containerId);

        // fix height
        if (Array.from(resultsDiv.children).some(child => child.tagName === 'DIV')) {
            const height = resultsDiv.offsetHeight;
            resultsDiv.style.height = height + "px";
        }

        resultsDiv.innerHTML = "";

        try {
            const response = await fetch(url);
            const data = await response.json();

            totalResults = data.total || 0;

            if (data && data.results && data.results.length > 0) {
                let html = `<div style='overflow-x:auto;'><table class=\"table\"><thead><tr>`;
                html += `<th></th>`;
                for (const field of fields) {
                    html += `<th style='white-space:nowrap;'>${field}</th>`;
                }
                html += `</tr></thead><tbody>`;

                for (const row of data.results) {
                    html += `<tr>`;
                    html += `<td><a href="/occurrence/${row.id}" target="_blank"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.35-4.35"></path></svg></a></td>`
                    for (const field of fields) {
                        if (field === 'dataset_id') {
                            html += `<td style='white-space:nowrap;'><a href="/dataset/${row[field]}" target="_blank">${row[field] ? row[field] : ''}</a></td>`;
                        } else {
                            html += `<td style='white-space:nowrap;'>${row[field] ? row[field] : ''}</td>`;
                        }
                    }
                    html += `</tr>`;
                }
                html += '</tbody></table></div>';

                const start = currentPage * pageSize + 1;
                const end = start + data.results.length - 1;
                html += `<div class=\"d-flex flex-column flex-md-row align-items-center mt-4\">`;
                html += `<div class=\"d-flex mb-2 mb-md-0\">`;
                html += `<button class=\"btn btn-sm me-2 pagination-prev\" ${currentPage === 0 ? 'disabled' : ''}>Previous</button>`;
                html += `<button class=\"btn btn-sm pagination-next\" ${data.results.length < pageSize ? 'disabled' : ''}>Next</button>`;
                html += `</div>`;
                html += `<div class=\"ms-3\">Showing ${start}-${end} of ${totalResults.toLocaleString("en-US") } results</div>`;
                html += `</div>`;

                resultsDiv.innerHTML = html;

                const prevButton = resultsDiv.querySelector(".pagination-prev");
                const nextButton = resultsDiv.querySelector(".pagination-next");
                if (prevButton && !prevButton.disabled) {
                    prevButton.addEventListener("click", () => {
                        if (currentPage > 0) {
                            afterStack.pop();
                            fetchOccurrences(currentPage - 1);
                        }
                    });
                }
                if (nextButton && !nextButton.disabled) {
                    nextButton.addEventListener("click", () => {
                        const last = data.results[data.results.length - 1];
                        afterStack.push(last.id || last.occurrenceID);
                        fetchOccurrences(currentPage + 1);
                    });
                }
            } else {
                resultsDiv.innerHTML = "<p>No results found.</p>";
            }
        } catch (error) {
            resultsDiv.innerHTML = "<p>Error fetching results.</p>";
            console.error(error);
        }

        // reset height
        requestAnimationFrame(() => {
            resultsDiv.style.height = "";
        });
    }

    afterStack = [null];
    fetchOccurrences(0);
}

async function renderMeasurementTypes(element, filter) {
    const params = new URLSearchParams({
        facets: 'measurementTypeCombination',
        dropped: 'include',
        absence: 'include',
        size: 100,
        ...filter
    });
    
    const url = `https://api.obis.org/facet?${params}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const data = await response.json();
    
    const resultsDiv = document.getElementById(element);
    if (!data.results.measurementTypeCombination || 
        !Array.isArray(data.results.measurementTypeCombination) || 
        data.results.measurementTypeCombination.length === 0) {
        resultsDiv.innerHTML = "<p>No measurement types found.</p>";
        return;
    }

    let tableHtml = `
        <table class="table">
            <thead>
                <tr>
                    <th>Measurement type</th>
                    <th>Measurement type ID</th>
                    <th>Records</th>
                </tr>
            </thead>
            <tbody>
    `;

    data.results.measurementTypeCombination.forEach(item => {
        const [name, uri] = item.key.split('|');
        tableHtml += `
            <tr>
                <td>${name}</td>
                <td><a href="${uri}" target="_blank">${uri}</a></td>
                <td>${item.records.toLocaleString("en-US")}</td>
            </tr>
        `;
    });

    tableHtml += `
            </tbody>
        </table>
    `;

    resultsDiv.innerHTML = tableHtml;
}

async function renderDNATable(element, filter) {
    const params = new URLSearchParams({
        composite: true,
        facets: 'pcr_primer_name_forward,pcr_primer_name_reverse,target_gene,pcr_primer_forward,pcr_primer_reverse,seq_meth,pcr_primer_reference',
        ...filter
    });
    
    const url = `https://api.obis.org/facet?${params}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const data = await response.json();
    
    const resultsDiv = document.getElementById(element);
    if (!data.results || data.results.length === 0) {
        resultsDiv.innerHTML = "<p>No sequence related metadata found.</p>";
        return;
    }

    let html = '';
    data.results.forEach((item, index) => {
        const key = item.key;
        html += `
            <div class="mb-4">
                <h4 class="d-flex justify-content-between align-items-center">
                    Primer set ${index + 1}
                </h4>
                <p>${item.records.toLocaleString("en-US")} records</p>
                <table class="table table-sm">
                    <tbody>
                        <tr>
                            <th>Target gene</th>
                            <td>${key.target_gene || '-'}</td>
                        </tr>
                        <tr>
                            <th style="width: 200px;">Forward primer name</th>
                            <td>${key.pcr_primer_name_forward || '-'}</td>
                        </tr>
                        <tr>
                            <th>Reverse primer name</th>
                            <td>${key.pcr_primer_name_reverse || '-'}</td>
                        </tr>
                        <tr>
                            <th>Forward primer</th>
                            <td>${key.pcr_primer_forward || '-'}</td>
                        </tr>
                        <tr>
                            <th>Reverse primer</th>
                            <td>${key.pcr_primer_reverse || '-'}</td>
                        </tr>
                        <tr>
                            <th>Sequencing method</th>
                            <td>${key.seq_meth || '-'}</td>
                        </tr>
                        <tr>
                            <th>Reference</th>
                            <td>${key.pcr_primer_reference || '-'}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
    });

    resultsDiv.innerHTML = html;
}

async function renderPublications(element, defaultYear = new Date().getFullYear()) {
    const container = document.getElementById(element);
    container.innerHTML = `
        <div class="row">
            <div class="col-12 mt-4">
                <div id="publications-graph"></div>
            </div>
            <div class="col-12 mt-4">
                <div id="publications-table"></div>
            </div>
        </div>
    `;

    const graphResponse = await fetch('https://api.obis.org/publications/graph');
    if (!graphResponse.ok) {
        throw new Error(`HTTP error ${graphResponse.status}`);
    }
    const graphData = await graphResponse.json();

    const plotlyData = [{
        type: 'bar',
        x: graphData.results.map(d => d.year),
        y: graphData.results.map(d => d.publications),
        marker: {
            color: '#B1B695'
        }
    }];

    const layout = {
        xaxis: {
            title: 'Year',
            type: 'linear',
            tickformat: 'd'
        },
        yaxis: {
            title: {
                text: 'Publications',
                standoff: 10
            }
        },
        margin: {
            l: 50,
            r: 20,
            b: 50,
            t: 20,
            pad: 4
        },
        height: 200
    };

    Plotly.newPlot('publications-graph', plotlyData, layout, {
        responsive: true,
        displayModeBar: false
    });

    function fixUnclosedBoldTags(html) {
        const openTags = (html.match(/<b>/g) || []).length;
        const closeTags = (html.match(/<\/b>/g) || []).length;
        let fixed = html;
        for (let i = 0; i < openTags - closeTags; i++) {
            fixed += '</b>';
        }
        return fixed;
    }

    async function renderYearPublications(year) {
        const tableDiv = document.getElementById('publications-table');
        tableDiv.innerHTML = '<p>Loading publications...</p>';

        try {
            const response = await fetch(`https://api.obis.org/publications/${year}`);
            if (!response.ok) {
                throw new Error(`HTTP error ${response.status}`);
            }
            const data = await response.json();

            if (!data.results || data.results.length === 0) {
                tableDiv.innerHTML = `<p>No publications found for ${year}.</p>`;
                return;
            }

            let html = `
                <h4>Publications in ${year}</h4>
                <ul class="list-unstyled mt-4">
            `;

            data.results.forEach(pub => {
                html += `
                    <li class="mb-3">
                        ${fixUnclosedBoldTags(pub.rr)}
                        ${pub.pubinst ? `<a href="https://www.vliz.be/imisdocs/publications/${pub.pubinst}" class="badge badge-download ms-2">download publication</a>` : ''}
                    </li>
                `;
            });

            html += `</ul>`;

            tableDiv.innerHTML = html;
        } catch (error) {
            tableDiv.innerHTML = '<p>Error loading publications.</p>';
            console.error(error);
        }
    }

    document.getElementById('publications-graph').on('plotly_click', function(data) {
        const year = data.points[0].x;
        renderYearPublications(year);
    });

    renderYearPublications(defaultYear);
}

function formatDate(dateStr) {
    const date = new Date(dateStr);
    const options = { day: 'numeric', month: 'long' };
    return date.toLocaleDateString('en-US', options);
}

async function renderEvents(element) {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 0);
    const startDate = lastMonth.toISOString().split('T')[0];
    const endDate = new Date(now.getFullYear(), now.getMonth() + 12, 0).toISOString().split('T')[0];

    const url = `https://www.oceanexpert.org/api/v1/getEventCalendar/269.json?start=${startDate}&end=${endDate}`;
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const data = await response.json();
    
    const container = document.getElementById(element);
    if (!data.events || Object.keys(data.events).length === 0) {
        container.innerHTML = '<p>No upcoming events found.</p>';
        return;
    }

    let html = '';
    Object.entries(data.events).forEach(([month, events]) => {
        html += `
            <div class="mb-4">
                <h5>${month}</h5>
                <ul class="list-unstyled">
        `;

        events.forEach(event => {
            const location = event.city ? `${event.city}${event.country ? `, ${event.country}` : ''}` : event.country || '';
            const startDate = formatDate(event.startOn);
            const endDate = formatDate(event.endOn);
            const dateStr = startDate === endDate ? startDate : `${startDate} - ${endDate}`;
            
            html += `
                <li class="mb-3">
                    <div class="row">
                        <div class="col-3">
                            ${dateStr}
                        </div>
                        <div class="col-9">
                            <div class="fw-bold"><a href="https://www.oceanexpert.org/event/${event.idEvent}" target="_blank">${event.title}</a></div>
                            ${event.shorttitle ? `<div>${event.shorttitle}</div>` : ''}
                            ${location ? `<div>${location}</div>` : ''}
                            ${event.isOpen ? `<div>${event.isOpen}</div>` : ''}
                        </div>
                    </div>
                </li>
            `;
        });

        html += `
                </ul>
            </div>
        `;
    });

    container.innerHTML = html;
}

function renderTaxonomyTreemap(element, filter) {
    const container = typeof element === "string" ? document.getElementById(element) : element;
    if (!container) return;
    container.style.height = `${TREEMAP_HEIGHT}px`;
    container.innerHTML = '<p class="taxonomy-treemap-loading">Loading taxonomy…</p>';

    fetchTaxonomy(filter).then((data) => {
        const tree = phylumClassTree(data);
        if (!tree) {
            container.innerHTML = '<p class="taxonomy-treemap-loading">No taxonomy data available</p>';
            return;
        }
        mountTaxonomyTreemap(container, tree);
    }).catch((error) => {
        container.innerHTML = '<p class="taxonomy-treemap-loading">Error loading taxonomy</p>';
        console.error(error);
    });
}

function renderTaxonomySunburst(element, filter) {
    const container = typeof element === "string" ? document.getElementById(element) : element;
    if (!container) return;
    container.style.height = `${SUNBURST_HEIGHT}px`;

    fetchTaxonomy(filter).then(convertToSunburst).then((data) => {
        const layout = {
            margin: { l: 0, r: 0, b: 30, t: 30 },
            sunburstcolorway: ["#a6cee3", "#1f78b4", "#b2df8a", "#33a02c", "#fb9a99", "#e31a1c", "#fdbf6f", "#ff7f00", "#cab2d6", "#6a3d9a", "#ffff99", "#b15928"]
            // sunburstcolorway: ["#54bebe", "#76c8c8", "#98d1d1", "#badbdb", "#dedad2", "#e4bcad", "#df979e", "#d7658b", "#c80064"]
        };
        Plotly.newPlot(container, data, layout);
    }).catch((error) => {
        console.error(error);
    });
}

function renderSunburst(element, filter) {
    if (TAXONOMY_CHART === "treemap") {
        renderTaxonomyTreemap(element, filter);
        return;
    }
    renderTaxonomySunburst(element, filter);
}

function renderRedListBadge(category) {
    if (category === "EX" || category == "EW" || category == "CR" || category == "EN" || category == "VU") {
        const colors = {
            "EX": "#000000",
            "EW": "#880000",
            "CR": "#d1001c",
            "EN": "#e67e22",
            "VU": "#f7b731",
            "NT": "#3fa535",
            "LC": "#1e90a2",
            "DD": "#aaaaaa",
            "NE": "#cccccc"
        };
        const color = colors[category] || "#aaaaaa";
        let textColor = "#fff";
        if (category === "VU" || category === "NE") textColor = "#222";
        return `<span class="badge" style="background-color: ${color}; color: ${textColor}; font-weight: 600;" title="IUCN Red List: ${category}">${category}</span>`;
    }
    return "";
}

const EDNA_DATASET_TAG = "https://rs.obis.org/obis/vocabulary/DatasetType/EnvironmentalDna";
const CITIZEN_SCIENCE_DATASET_TAG = "https://rs.obis.org/obis/vocabulary/DatasetType/CitizenScience";

function applyExcludeTag(tags, enabled, tag) {
    if (enabled) {
        if (!tags.includes(tag)) {
            tags.push(tag);
        }
        return tags;
    }
    return tags.filter((t) => t !== tag);
}

function buildMapQueryParams(baseFilter, mapFilterState) {
    const active = Object.assign({}, baseFilter || {});
    let tags = active.exclude_tags
        ? String(active.exclude_tags).split(",").map((t) => t.trim()).filter(Boolean)
        : [];

    tags = applyExcludeTag(tags, mapFilterState.excludeEdna, EDNA_DATASET_TAG);
    tags = applyExcludeTag(tags, mapFilterState.excludeCitizenScience, CITIZEN_SCIENCE_DATASET_TAG);

    if (tags.length) {
        active.exclude_tags = tags.join(",");
    } else {
        delete active.exclude_tags;
    }

    if (mapFilterState.excludeDropped) {
        delete active.dropped;
    } else {
        active.dropped = "include";
    }

    if (mapFilterState.excludeAbsence) {
        delete active.absence;
    } else {
        active.absence = "include";
    }

    return active;
}

function renderMap(element, filter) {
    let container = (typeof element === "string") ? document.getElementById(element) : element;
    if (!container) return;

    const uniqueId = "map_" + Math.random().toString(36).substr(2, 9);
    const mapId = uniqueId + "_map";
    const legendId = uniqueId + "_legend";
    const occurrenceLayerId = "obis-occurrence-layer-" + uniqueId;
    const numbersLayerId = "numbers-layer-" + uniqueId;

    const initialTags = filter && filter.exclude_tags
        ? String(filter.exclude_tags).split(",").map((t) => t.trim())
        : [];
    const mapFilterState = {
        excludeEdna: initialTags.includes(EDNA_DATASET_TAG),
        excludeCitizenScience: initialTags.includes(CITIZEN_SCIENCE_DATASET_TAG),
        // Default: exclude dropped/absence (API default). Dataset/node pages pass include.
        excludeDropped: !(filter && filter.dropped === "include"),
        excludeAbsence: !(filter && filter.absence === "include")
    };
    const mapFilterDefaults = Object.assign({}, mapFilterState);
    let pointsMode = false;
    const POINTS_CELLSPERTILE = 256;
    const POINT_COLOR = "#8c0862"; // mapper Hawaii scheme point color
    const countColorExpression = [
        "interpolate",
        ["linear"],
        ["get", "doc_count"],
        0, "#2c7bb6",
        10, "#abd9e9",
        100, "#ffffbf",
        1000, "#fdae61",
        10000, "#d7191c"
    ];

    container.innerHTML = `
        <div class="map-container my-5" style="height: 500px; width: 100%; position: relative;">
            <div id="${mapId}" style="height: 100%; width: 100%"></div>
            <div id="${legendId}" class="map-legend">
                <p>Records</p>
                <div><span style="background:#2c7bb6;margin-right:6px;"></span>1</div>
                <div><span style="background:#abd9e9;margin-right:6px;"></span>10</div>
                <div><span style="background:#ffffbf;margin-right:6px;"></span>100</div>
                <div><span style="background:#fdae61;margin-right:6px;"></span>1,000</div>
                <div><span style="background:#d7191c;margin-right:6px;"></span>&gt;10,000</div>
            </div>
            <div id="${uniqueId}_click-message" class="map-click-message">
                Click the map to<br/>start interacting
            </div>
            <div id="${uniqueId}_filter-panel" class="map-filter-panel" hidden>
                <p>Filters</p>
                <div class="map-filter-option">
                    <span class="map-filter-option-label">Exclude eDNA datasets</span>
                    <button type="button" class="map-filter-switch map-filter-exclude-edna${mapFilterState.excludeEdna ? " is-on" : ""}" role="switch" aria-checked="${mapFilterState.excludeEdna ? "true" : "false"}" aria-label="Exclude eDNA datasets">
                        <span class="map-filter-switch-thumb"></span>
                    </button>
                </div>
                <div class="map-filter-option">
                    <span class="map-filter-option-label">Exclude citizen science datasets</span>
                    <button type="button" class="map-filter-switch map-filter-exclude-citizen-science${mapFilterState.excludeCitizenScience ? " is-on" : ""}" role="switch" aria-checked="${mapFilterState.excludeCitizenScience ? "true" : "false"}" aria-label="Exclude citizen science datasets">
                        <span class="map-filter-switch-thumb"></span>
                    </button>
                </div>
                <div class="map-filter-option">
                    <span class="map-filter-option-label">Exclude dropped records</span>
                    <button type="button" class="map-filter-switch map-filter-exclude-dropped${mapFilterState.excludeDropped ? " is-on" : ""}" role="switch" aria-checked="${mapFilterState.excludeDropped ? "true" : "false"}" aria-label="Exclude dropped records">
                        <span class="map-filter-switch-thumb"></span>
                    </button>
                </div>
                <div class="map-filter-option">
                    <span class="map-filter-option-label">Exclude absence records</span>
                    <button type="button" class="map-filter-switch map-filter-exclude-absence${mapFilterState.excludeAbsence ? " is-on" : ""}" role="switch" aria-checked="${mapFilterState.excludeAbsence ? "true" : "false"}" aria-label="Exclude absence records">
                        <span class="map-filter-switch-thumb"></span>
                    </button>
                </div>
            </div>
        </div>
    `;

    const map = new maplibregl.Map({
        container: mapId,
        center: [0, 25],
        zoom: 0,
        style: {
            version: 8,
            glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
            sources: {
                // coastlines: {
                //     type: "vector",
                //     tiles: ["https://tiles.obis.org/coastlines_tiles/{z}/{x}/{y}.pbf"],
                //     minzoom: 0,
                //     maxzoom: 14
                // },
                land_polygons: {
                    type: "vector",
                    tiles: ["https://tiles.obis.org/land_tiles/{z}/{x}/{y}.pbf"],
                    minzoom: 0,
                    maxzoom: 14
                },
                gebco_filtered: {
                    type: "vector",
                    tiles: ["https://tiles.obis.org/gebco_filtered_tiles/{z}/{x}/{y}.pbf"],
                    minzoom: 0,
                    maxzoom: 14
                }
            },
            layers: [
                {
                    id: "background",
                    type: "background",
                    paint: {
                        "background-color": "#dbdbdc"
                    }
                },
                {
                    id: "land_polygons",
                    type: "fill",
                    source: "land_polygons",
                    "source-layer": "land",
                    paint: {
                        "fill-color": "#fcfcfd",
                        "fill-opacity": 1.0
                    }
                },
                {
                    id: "contours",
                    type: "line",
                    source: "gebco_filtered",
                    "source-layer": "gebco_filtered",
                    paint: {
                        "line-color": "#044062",
                        "line-width": 0.2,
                        "line-opacity": 0.33
                    }
                },
                {
                    id: "contour-labels",
                    type: "symbol",
                    source: "gebco_filtered",
                    "source-layer": "gebco_filtered",
                    minzoom: 6,
                    layout: {
                        "text-field": ["to-string", ["abs", ["get", "DEPTH"]]],
                        "text-font": ["Open Sans Regular", "Arial Unicode MS Regular"],
                        "text-size": 10,
                        "symbol-placement": "line",
                        "symbol-spacing": 100,
                        "text-rotation-alignment": "map",
                        "text-pitch-alignment": "viewport",
                        "text-allow-overlap": false,
                        "text-ignore-placement": false,
                        "text-optional": false
                    },
                    paint: {
                        "text-color": "#044062",
                        "text-halo-color": "#ffffff",
                        "text-halo-width": 1.5,
                        "text-halo-blur": 1
                    }
                }
                // {
                //     id: "coastlines",
                //     type: "line",
                //     source: "coastlines",
                //     "source-layer": "coastlines",
                //     paint: {
                //         "line-color": "#000000",
                //         "line-width": 0.5,
                //         "line-opacity": 0.3
                //     }
                // }
            ]
        },
        projection: "mercator",
        attributionControl: false,
        scrollZoom: false,
        dragPan: false
    });

    function getTileParams() {
        const params = new URLSearchParams(buildMapQueryParams(filter, mapFilterState));
        if (pointsMode) {
            params.set("tiletype", "point");
            params.set("cellspertile", String(POINTS_CELLSPERTILE));
        }
        return params.toString();
    }

    function occurrenceTileUrls(params) {
        return [`https://api.obis.org/occurrence/tile/{x}/{y}/{z}.mvt?${params}`];
    }

    function syncLegendVisibility() {
        const legend = document.getElementById(legendId);
        if (legend) {
            legend.hidden = pointsMode;
        }
    }

    function removeOccurrenceLayers() {
        if (map.getLayer(numbersLayerId)) map.removeLayer(numbersLayerId);
        if (map.getLayer(occurrenceLayerId)) map.removeLayer(occurrenceLayerId);
    }

    function refreshOccurrenceSource(options) {
        const rebuildLayers = options && options.rebuildLayers;
        const tiles = occurrenceTileUrls(getTileParams());
        const source = map.getSource("occurrence");

        if (!rebuildLayers && source && typeof source.setTiles === "function") {
            source.setTiles(tiles);
            return;
        }

        removeOccurrenceLayers();
        if (source) map.removeSource("occurrence");
        map.addSource("occurrence", {
            type: "vector",
            tiles: tiles,
            scheme: "xyz"
        });
        addOccurrenceLayers();
    }

    function addOccurrenceLayers() {
        if (pointsMode) {
            map.addLayer({
                id: occurrenceLayerId,
                type: "circle",
                source: "occurrence",
                "source-layer": "grid",
                paint: {
                    "circle-radius": 3.5,
                    "circle-color": POINT_COLOR,
                    "circle-opacity": 0.4,
                    "circle-stroke-width": 1,
                    "circle-stroke-color": "#ffffff",
                    "circle-stroke-opacity": 0.9
                }
            });
            return;
        }

        map.addLayer({
            id: occurrenceLayerId,
            type: "fill",
            source: "occurrence",
            "source-layer": "grid",
            paint: {
                "fill-color": countColorExpression,
                "fill-opacity": 0.8
            }
        });

        map.addLayer({
            id: numbersLayerId,
            type: "symbol",
            source: "occurrence",
            "source-layer": "grid",
            layout: {
                "text-field": ["to-string", ["get", "doc_count"]],
                "text-size": 10,
                "text-anchor": "center"
            },
            paint: {
                "text-color": "#000000",
                "text-halo-color": "rgba(255, 255, 255, 1)",
                "text-halo-width": 1,
                "text-halo-blur": 0
            }
        });
    }

    map.on("load", function() {
        map.addSource("occurrence", {
            type: "vector",
            tiles: occurrenceTileUrls(getTileParams()),
            scheme: "xyz"
        });

        addOccurrenceLayers();

        map.addControl(new maplibregl.ScaleControl({
            maxWidth: 100,
            unit: "metric"
        }), 'bottom-left');

        map.addControl(new maplibregl.FullscreenControl(), 'bottom-left');

        map.addControl(new maplibregl.GlobeControl(), 'bottom-left');

        map.once("click", function() {
            map.scrollZoom.enable();
            map.dragPan.enable();
            const clickMessage = document.getElementById(`${uniqueId}_click-message`);
            if (clickMessage) {
                clickMessage.style.display = 'none';
            }
        });

        class FilterControl {
            onAdd(mapInstance) {
                this.map = mapInstance;
                this.container = document.createElement("div");
                this.container.className = "maplibregl-ctrl maplibregl-ctrl-group map-filter-control";
                this.container.innerHTML = '<button type="button" title="Filters" aria-label="Filters" aria-expanded="false"></button>';

                const button = this.container.querySelector("button");
                const panel = document.getElementById(`${uniqueId}_filter-panel`);
                const mapContainer = panel.closest(".map-container");
                const ednaToggle = panel.querySelector(".map-filter-exclude-edna");
                const citizenScienceToggle = panel.querySelector(".map-filter-exclude-citizen-science");
                const droppedToggle = panel.querySelector(".map-filter-exclude-dropped");
                const absenceToggle = panel.querySelector(".map-filter-exclude-absence");

                const syncToggle = (toggle, on) => {
                    toggle.setAttribute("aria-checked", on ? "true" : "false");
                    toggle.classList.toggle("is-on", on);
                };

                const hasNonDefaultFilters = () => (
                    mapFilterState.excludeEdna !== mapFilterDefaults.excludeEdna ||
                    mapFilterState.excludeCitizenScience !== mapFilterDefaults.excludeCitizenScience ||
                    mapFilterState.excludeDropped !== mapFilterDefaults.excludeDropped ||
                    mapFilterState.excludeAbsence !== mapFilterDefaults.excludeAbsence
                );

                const syncActiveState = () => {
                    button.classList.toggle("is-active", hasNonDefaultFilters());
                    syncToggle(ednaToggle, mapFilterState.excludeEdna);
                    syncToggle(citizenScienceToggle, mapFilterState.excludeCitizenScience);
                    syncToggle(droppedToggle, mapFilterState.excludeDropped);
                    syncToggle(absenceToggle, mapFilterState.excludeAbsence);
                };
                syncActiveState();

                const positionPanel = () => {
                    const btnRect = button.getBoundingClientRect();
                    const containerRect = mapContainer.getBoundingClientRect();
                    const gap = 8;
                    panel.style.left = `${btnRect.right - containerRect.left + gap}px`;
                    panel.style.bottom = `${containerRect.bottom - btnRect.bottom}px`;
                    panel.style.top = "auto";
                };

                button.addEventListener("click", (event) => {
                    event.stopPropagation();
                    const open = panel.hasAttribute("hidden");
                    if (open) {
                        panel.removeAttribute("hidden");
                        positionPanel();
                    } else {
                        panel.setAttribute("hidden", "");
                    }
                    button.setAttribute("aria-expanded", open ? "true" : "false");
                });

                ednaToggle.addEventListener("click", (event) => {
                    event.stopPropagation();
                    mapFilterState.excludeEdna = !mapFilterState.excludeEdna;
                    syncActiveState();
                    refreshOccurrenceSource();
                });

                citizenScienceToggle.addEventListener("click", (event) => {
                    event.stopPropagation();
                    mapFilterState.excludeCitizenScience = !mapFilterState.excludeCitizenScience;
                    syncActiveState();
                    refreshOccurrenceSource();
                });

                droppedToggle.addEventListener("click", (event) => {
                    event.stopPropagation();
                    mapFilterState.excludeDropped = !mapFilterState.excludeDropped;
                    syncActiveState();
                    refreshOccurrenceSource();
                });

                absenceToggle.addEventListener("click", (event) => {
                    event.stopPropagation();
                    mapFilterState.excludeAbsence = !mapFilterState.excludeAbsence;
                    syncActiveState();
                    refreshOccurrenceSource();
                });

                this._onDocClick = (event) => {
                    if (!this.container.contains(event.target) && !panel.contains(event.target)) {
                        panel.setAttribute("hidden", "");
                        button.setAttribute("aria-expanded", "false");
                    }
                };
                document.addEventListener("click", this._onDocClick);

                this._onResize = () => {
                    if (!panel.hasAttribute("hidden")) {
                        positionPanel();
                    }
                };
                window.addEventListener("resize", this._onResize);

                return this.container;
            }

            onRemove() {
                if (this._onDocClick) {
                    document.removeEventListener("click", this._onDocClick);
                }
                if (this._onResize) {
                    window.removeEventListener("resize", this._onResize);
                }
                this.container.parentNode.removeChild(this.container);
                this.map = undefined;
            }
        }

        class ExploreControl {
            onAdd(mapInstance) {
                this.map = mapInstance;
                this.container = document.createElement('div');
                this.container.className = 'maplibregl-ctrl maplibregl-ctrl-group explore-control';
                this.container.innerHTML = '<button type="button" title="Explore this area" aria-label="Explore this area"></button>';
                this.container.querySelector('button').addEventListener('click', () => {
                    const bounds = this.map.getBounds();
                    const wkt = `POLYGON((${bounds.getWest().toFixed(5)} ${bounds.getSouth().toFixed(5)}, ${bounds.getEast().toFixed(5)} ${bounds.getSouth().toFixed(5)}, ${bounds.getEast().toFixed(5)} ${bounds.getNorth().toFixed(5)}, ${bounds.getWest().toFixed(5)} ${bounds.getNorth().toFixed(5)}, ${bounds.getWest().toFixed(5)} ${bounds.getSouth().toFixed(5)}))`;
                    const explore_filter = Object.assign({}, buildMapQueryParams(filter, mapFilterState), { geometry: wkt });
                    const explore_params = new URLSearchParams(explore_filter).toString();
                    window.open(`/explore?${explore_params}`, '_blank');
                });
                return this.container;
            }

            onRemove() {
                this.container.parentNode.removeChild(this.container);
                this.map = undefined;
            }
        }

        class PointsModeControl {
            onAdd(mapInstance) {
                this.map = mapInstance;
                this.container = document.createElement("div");
                this.container.className = "maplibregl-ctrl maplibregl-ctrl-group map-points-control";
                this.container.innerHTML = '<button type="button" title="Show points" aria-label="Show points" aria-pressed="false"></button>';

                const button = this.container.querySelector("button");
                const syncButton = () => {
                    button.classList.toggle("is-active", pointsMode);
                    button.setAttribute("aria-pressed", pointsMode ? "true" : "false");
                    button.title = pointsMode ? "Show grid" : "Show points";
                    button.setAttribute("aria-label", button.title);
                };
                syncButton();

                button.addEventListener("click", (event) => {
                    event.stopPropagation();
                    pointsMode = !pointsMode;
                    syncButton();
                    syncLegendVisibility();
                    refreshOccurrenceSource({ rebuildLayers: true });
                });

                return this.container;
            }

            onRemove() {
                this.container.parentNode.removeChild(this.container);
                this.map = undefined;
            }
        }

        map.addControl(new ExploreControl(), 'bottom-left');
        map.addControl(new FilterControl(), 'bottom-left');
        map.addControl(new PointsModeControl(), 'bottom-left');
    });
}
const TITILER_URL = "https://titiler.geo.obis.org";
const MODEL_RANGE_RGB = [8, 81, 156]; // dark blue from the Blues scale, apart from the thermal --mof
const MODEL_THERMAL_RGB = [100, 141, 179]; // --mof
const MODEL_OCEAN_RGB = [219, 219, 220]; // map background, so the mask reads as "not modelled"
const MODEL_FIT_REGION_BAND = 3;
const MODEL_UNCERTAINTY_MAX = 20; // the uncertainty is the standard deviation of the suitability (0 to 100), which is rarely above this
const MODEL_MESS_COLORS = [[217, 95, 2], [117, 112, 179], [231, 41, 138], [102, 166, 30], [230, 171, 2], [166, 118, 29], [102, 102, 102]]; // 1 to 7 variables; 0 (no extrapolation) is transparent
const MODEL_CLASS_COLORS = [[158, 202, 225], [66, 146, 198], [33, 113, 181], [8, 48, 107]]; // Blues
const MODEL_HELP = {
    method: { title: "Model", text: "The method used to make the prediction. Maxent, random forest and XGBoost are different algorithms. The ensemble combines them (it takes the median)." },
    display: { title: "Display", text: "Range shows the areas above the threshold. Classes divides that range in four equal classes of suitability. Continuous shows the suitability itself, from 0 (low) to 100 (high)." },
    uncertainty: { title: "Uncertainty", text: "The model is run many times on random samples of the records (bootstrap). The uncertainty shows how much the predicted suitability varies between those runs: the darker the colour, the less reliable the prediction in that area. It does not use the threshold." },
    extrapolation: { title: "Extrapolation", text: "Shows where the model predicts under environmental conditions that are unlike those of the records used to fit it, so the prediction is less reliable. SHAPE is a statistic of how much the model extrapolates: the higher the value, the stronger the extrapolation. MESS shows how many variables are outside the range of the records: 0 (not coloured) means no extrapolation." },
    threshold: { title: "Threshold", text: "The minimum suitability for an area to be part of the range. P10 leaves out the 10% of the records with the lowest suitability, which removes marginal areas. MTP (minimum training presence) uses the lowest suitability found at any record, which gives a wider range. MSS (maximum sensitivity plus specificity) balances correctly predicted presences and absences." },
    mask: { title: "Mask", text: "A mask hides the areas outside a chosen region, where the model is not meant to be used. The fit region is the area used to fit the model. Other options limit the map to the places where the species was recorded, or to its depth range." },
    scenario: { title: "Climate scenario", text: "Scenarios (SSPs, Shared Socioeconomic Pathways) describe how greenhouse gas emissions could change. The number after the dash is the extra energy trapped in the atmosphere by 2100, in watts per square metre: the higher it is, the stronger the warming." },
    period: { title: "Year", text: "The decade of the forecast: 2050 is the period 2040 to 2050, and 2100 is the period 2090 to 2100." },
    obisRecords: { title: "OBIS records", text: "All the records of this taxon in OBIS. Use the filters to leave out some types of records." },
    trainingRecords: { title: "Training records", text: "The records used to fit the model, after quality control and filtering." },
    metrics: { title: "Model metrics", text: "Metrics describe how well the model predicts records that were not used to fit it. They are averages of a cross-validation, in which parts of the data are left out and predicted in turn." },
    respcurves: { title: "Partial response curves", text: "A partial response curve shows how the suitability changes along one environmental variable, while the others are kept fixed. Use it to check whether the model responds as expected for the species. Use the menu to change the variable." },
    thermlimits: { title: "Thermal limits", text: "The lowest and highest sea temperature at which the species was recorded. They are the 5th and 95th percentiles of the temperature at its records, so a few extreme records are ignored." },
    thermdensity: { title: "Thermal range", text: "The curve shows how the temperature at the records is distributed. Dashed lines mark the limits, and solid lines mark the median temperature now and in 2100 under each scenario." },
    depth: { title: "Depth layers", text: "The environmental layers depend on the mode of life of the species. Benthic and demersal species use layers of the mean depth, and pelagic species use layers of the sea surface." }
};

function modelHelp(key) {
    const help = MODEL_HELP[key];
    const escape = (text) => text.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
    return `<button type="button" class="model-help" data-bs-toggle="popover" data-bs-trigger="hover focus" data-bs-placement="top" data-bs-title="${escape(help.title)}" data-bs-content="${escape(help.text)}" aria-label="What is this? ${escape(help.title)}">?</button>`;
}

function initModelHelp(root) {
    root.querySelectorAll("[data-model-help]").forEach((placeholder) => {
        placeholder.outerHTML = modelHelp(placeholder.dataset.modelHelp);
    });
    root.querySelectorAll(".model-help").forEach((button) => {
        bootstrap.Popover.getOrCreateInstance(button, { container: "body", customClass: "model-popover" });
    });
}

const MODEL_LEARN_URL = "https://iobis.github.io/mpaeu_docs/understanding.html";

const MODEL_INTROS = {
    sdm: "Species distribution models (SDMs) relate the locations where a species has been recorded to environmental conditions such as temperature, salinity and depth. The model then estimates how suitable each part of the ocean is for the species, which can be shown as a range or as a continuous suitability, now and under future climate scenarios. The maps show the potential range: the areas where conditions are suitable, which does not mean that the species occurs everywhere within them.",
    thermal: "The thermal range shows where the sea temperature is within the limits at which the species has been recorded. It is a simple, temperature-only view of where the species could live, and it does not account for other factors such as depth, salinity or food.",
};

const MODEL_SCENARIOS = {
    ssp126: "SSP1-2.6 (low emissions)",
    ssp245: "SSP2-4.5 (intermediate emissions)",
    ssp370: "SSP3-7.0 (high emissions)",
    ssp460: "SSP4-6.0 (intermediate, unequal development)",
    ssp585: "SSP5-8.5 (very high emissions)"
};

const MODEL_PERIODS = { dec50: "2050", dec100: "2100" };

const MODEL_THRESHOLDS = {
    p10: { label: "P10", field: "p10", description: "10th percentile training presence" },
    mtp: { label: "MTP", field: "mtp", description: "minimum training presence" },
    mss: { label: "MSS", field: "max_spec_sens", description: "maximum sensitivity plus specificity", advanced: true }
};

// the index is the band in the mask file
const MODEL_MASKS = [
    { label: "No mask", description: "Predictions are shown everywhere, including areas outside the region used to fit the model." },
    { label: "Native ecoregions", description: "Limited to the marine realms where the species has documented occurrence records." },
    { label: "Fit ecoregions", description: "Native ecoregions plus their immediate neighbours: the area the model was trained over." },
    { label: "Fit region", description: "The geographic extent of the environmental data used to fit the model." },
    { label: "Fit region (max depth)", description: "Fit region, further limited to the depth range of the species records." },
    { label: "Convex hull", description: "The smallest convex polygon enclosing every record used to fit the model." },
    { label: "Min. bounding circle", description: "The smallest circle enclosing every record used to fit the model." },
    { label: "Buffer 100 km", description: "A 100 km buffer around every record used to fit the model." }
];

const MODEL_BASIC_METRICS = [
    {
        column: "cbi",
        short: "CBI",
        name: "Continuous Boyce index",
        text: "Checks that the areas rated as more suitable really hold more records. Above 0 is better than random, 1 is perfect."
    },
    {
        column: "auc",
        short: "AUC",
        name: "Area under the curve",
        text: "How well the model tells places where the species occurs from places where it does not. 0.5 is no better than chance, 1 is perfect."
    },
    {
        column: "tss_p10",
        short: "TSS",
        name: "True skill statistic",
        text: "Balance between correctly predicting presences and absences, using the P10 threshold. Above 0 is better than random, 1 is perfect."
    }
];

const MODEL_VARIABLES = {
    thetao: "sea temperature",
    tas: "air temperature",
    siconc: "sea ice concentration",
    bathymetry: "bathymetry",
    so: "salinity",
    o2: "oxygen concentration",
    sws: "sea water speed",
    par: "photosynthetically available radiation",
    no3: "nitrate concentration",
    po4: "phosphate concentration",
    si: "silicate concentration",
    rugosity: "seafloor rugosity",
    distcoast: "distance to coast",
    wavefetch: "wave fetch",
    chl: "chlorophyll concentration"
};

async function fetchParquet(url) {
    const { parquetReadObjects } = await import("https://cdn.jsdelivr.net/npm/hyparquet@1.34.3/+esm");
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    return await parquetReadObjects({ file: await response.arrayBuffer() });
}

// one scale for all bands (scenarios), so that the maps can be compared; the 98th percentile leaves out extreme cells
async function fetchModelShapeMax(shapeUrl) {
    try {
        const response = await fetch(`${TITILER_URL}/cog/statistics?${new URLSearchParams({ url: shapeUrl })}`);
        if (!response.ok) return null;
        const bands = Object.values(await response.json());
        return Math.max(...bands.map((band) => band.percentile_98)) || null;
    } catch (error) {
        return null;
    }
}

function modelTileUrl(cogUrl, params) {
    const query = new URLSearchParams(Object.assign({ url: cogUrl }, params));
    return `${TITILER_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?${query.toString()}`;
}

// titiler renders values outside the colormap intervals as transparent
function modelClasses(threshold) {
    const width = (100 - threshold) / MODEL_CLASS_COLORS.length;
    return MODEL_CLASS_COLORS.map((rgb, index) => {
        const lower = Math.round(threshold + index * width);
        const upper = index === MODEL_CLASS_COLORS.length - 1 ? 101 : Math.round(threshold + (index + 1) * width);
        return { lower: lower, upper: upper, rgb: rgb };
    }).filter((modelClass) => modelClass.upper > modelClass.lower);
}

function modelClassTileUrl(cogUrl, threshold) {
    const colormap = modelClasses(threshold).map((modelClass) => [[modelClass.lower, modelClass.upper], [...modelClass.rgb, 255]]);
    return modelTileUrl(cogUrl, { bidx: 1, colormap: JSON.stringify(colormap), resampling: "nearest" });
}

function modelRangeTileUrl(cogUrl, threshold) {
    const colormap = [[[threshold, 101], [...MODEL_RANGE_RGB, 255]]];
    return modelTileUrl(cogUrl, { bidx: 1, colormap: JSON.stringify(colormap), resampling: "nearest" });
}

function modelVariableName(variable) {
    const match = variable.match(/^(.*)_(mean|min|max|range)$/);
    const prefixes = { mean: "Mean", min: "Minimum", max: "Maximum", range: "Range of" };
    if (match && MODEL_VARIABLES[match[1]]) return `${prefixes[match[2]]} ${MODEL_VARIABLES[match[1]]}`;
    return MODEL_VARIABLES[variable] || variable;
}

// the models are only drawn when their tab is opened, since a map cannot be sized inside a hidden tab
function initTaxonTabs(taxonId, layers) {
    const dataTab = document.getElementById("data-tab");
    const modelsTab = document.getElementById("models-tab");
    document.querySelectorAll("[data-variable]").forEach((element) => {
        element.textContent = modelVariableName(element.dataset.variable);
    });
    initModelHelp(document.getElementById("models-pane"));
    let initialized = false;

    modelsTab.addEventListener("shown.bs.tab", () => {
        if (!initialized) {
            initialized = true;
            renderModelViewer("model-viewer", { taxonid: taxonId }, layers);
            renderModelMetrics("model-metrics", layers.cvmetrics);
            renderResponseCurves("model-respcurves", layers.respcurves, layers.varimportance);
            if (layers.thermal) renderThermalInfo("model-thermlimits", "model-thermdensity", layers.thermmetrics);
        }
        history.replaceState(null, "", "#models");
    });
    dataTab.addEventListener("shown.bs.tab", () => {
        history.replaceState(null, "", location.pathname + location.search);
    });

    if (location.hash === "#models") {
        bootstrap.Tab.getOrCreateInstance(modelsTab).show();
    }
}

async function renderModelViewer(element, filter, layers) {
    const container = document.getElementById(element);
    if (!container) return;

    const hasSdm = layers.methods.length > 0;
    const hasThermal = Boolean(layers.thermal);
    const hasForecasts = layers.methods.some((method) => Object.keys(method.forecasts).length > 0) || hasThermal;
    const state = {
        model: hasSdm ? "sdm" : "thermal",
        view: "range",
        method: (layers.methods.find((method) => method.id === "ensemble") || layers.methods[0] || {}).id,
        threshold: "p10",
        mask: MODEL_FIT_REGION_BAND,
        advanced: false,
        compare: false,
        display: "range",
        uncertainty: false,
        extrapolation: "none",
        scenario: "ssp245",
        period: "dec50",
        opacity: 0.8,
        obisRecords: false,
        trainingRecords: false
    };
    const mapFilterState = { excludeEdna: false, excludeCitizenScience: false, excludeDropped: true, excludeAbsence: true };

    const options = (values) => Object.entries(values).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
    const switchButton = (attributes) => `<button type="button" class="map-filter-switch" role="switch" aria-checked="false" ${attributes}><span class="map-filter-switch-thumb"></span></button>`;
    const filterRow = (name, label) => `
        <div class="map-filter-option">
            <span class="map-filter-option-label">${label}</span>
            ${switchButton(`data-filter="${name}" aria-label="${label}"`)}
        </div>`;

    container.innerHTML = `
        <div class="d-flex flex-wrap align-items-center row-gap-2 mt-4 mb-3 model-toolbar">
            <div class="model-segmented model-views">
                <button type="button" data-view="range">Range</button>
                <button type="button" disabled title="No abundance model is available for this species">Abundance</button>
                <button type="button" data-view="forecast"${hasForecasts ? "" : " disabled"}>Forecasts</button>
            </div>
            <div class="model-toolbar-end ms-auto">
                <a href="${MODEL_LEARN_URL}" target="_blank">Learn about models <i class="bi bi-box-arrow-up-right small"></i></a>
                <a href="https://iobis.github.io/mpaeu_docs/" target="_blank">Documentation <i class="bi bi-box-arrow-up-right small"></i></a>
                <div class="model-advanced model-advanced-inline">
                    <span>Advanced options</span>
                    ${switchButton('data-advanced="toggle" aria-label="Show advanced options"')}
                </div>
            </div>
        </div>
        <div class="d-flex flex-wrap align-items-center row-gap-2 mb-3">
            <div class="model-segmented model-types"${hasSdm && hasThermal ? "" : " hidden"}>
                <button type="button" class="model-type" data-model="sdm">Species distribution model</button>
                <button type="button" class="model-type" data-model="thermal">Thermal range</button>
            </div>
            <div class="model-version ms-auto" hidden>
                <span>Version</span>
                <a href="#" target="_blank" class="badge badge-mapper" title="Documentation of this version on GitHub"><span class="model-version-name"></span> <i class="bi bi-github"></i></a>
            </div>
        </div>
        <p class="model-intro">
            <span class="model-intro-text"></span>
            <a href="${MODEL_LEARN_URL}" target="_blank">Learn how to read model predictions.</a>
        </p>
        <div class="row g-0">
            <div class="col-12 col-lg-8">
                <div class="map-container model-map" style="width: 100%; position: relative;">
                    <div id="${element}_map" style="position: absolute; inset: 0;"></div>
                    <div id="${element}_map_compare" style="position: absolute; inset: 0;" hidden></div>
                    <div class="model-compare-divider" hidden>
                        <div class="model-compare-grip" title="Drag to compare"><span class="model-compare-handle"><i class="bi bi-arrow-left-right"></i></span></div>
                        <span class="model-compare-label model-compare-label-left">Current</span>
                        <span class="model-compare-label model-compare-label-right"></span>
                    </div>
                    <div id="${element}_click-message" class="map-click-message">
                        Click the map to<br/>start interacting
                    </div>
                </div>
            </div>
            <div class="col-12 col-lg-4">
                <div class="model-panel">
                    <div class="model-section">
                        <h3 class="model-title"></h3>
                        <p class="model-description"></p>
                        <div class="model-legend"></div>
                        <dl class="model-stats" hidden></dl>
                    </div>
                    <div class="model-section">
                        <div class="model-field" data-field="method">
                            <label class="model-label" for="${element}_method"><span>Model ${modelHelp("method")}</span></label>
                            <select id="${element}_method" class="form-select form-select-sm">
                                ${layers.methods.map((method) => `<option value="${method.id}">${method.label}</option>`).join("")}
                            </select>
                        </div>
                        <div class="model-field" data-field="uncertainty">
                            <div class="model-switch-row">
                                <span>Show uncertainty ${modelHelp("uncertainty")}</span>
                                ${switchButton('data-uncertainty="toggle" aria-label="Show uncertainty"')}
                            </div>
                        </div>
                        <div class="model-field" data-field="extrapolation" hidden>
                            <span class="model-label"><span>Extrapolation ${modelHelp("extrapolation")}</span></span>
                            <div class="model-segmented">
                                <button type="button" data-extrapolation="none">Off</button>
                                <button type="button" data-extrapolation="shape">SHAPE</button>
                                <button type="button" data-extrapolation="mess">MESS</button>
                            </div>
                        </div>
                        <div class="model-field" data-field="display">
                            <span class="model-label"><span>Display ${modelHelp("display")}</span></span>
                            <div class="model-segmented">
                                <button type="button" data-display="range">Range</button>
                                <button type="button" data-display="classes">Classes</button>
                                <button type="button" data-display="continuous">Continuous</button>
                            </div>
                        </div>
                        <div class="model-field" data-field="threshold">
                            <span class="model-label"><span>Threshold ${modelHelp("threshold")}</span></span>
                            <div class="model-segmented">
                                ${Object.entries(MODEL_THRESHOLDS).map(([key, threshold]) => `
                                <button type="button" data-threshold="${key}" title="${threshold.description}"${threshold.advanced ? " hidden" : ""}>${threshold.label}</button>`).join("")}
                            </div>
                        </div>
                        <div class="model-field" data-field="mask" hidden>
                            <label class="model-label" for="${element}_mask"><span>Mask ${modelHelp("mask")}</span></label>
                            <select id="${element}_mask" class="form-select form-select-sm">
                                ${MODEL_MASKS.map((mask, band) => `<option value="${band}">${mask.label}</option>`).join("")}
                            </select>
                            <p class="model-hint"></p>
                        </div>
                        <div class="model-field" data-field="forecast">
                            <label class="model-label" for="${element}_scenario"><span>Climate scenario ${modelHelp("scenario")}</span></label>
                            <select id="${element}_scenario" class="form-select form-select-sm mb-3">${options(MODEL_SCENARIOS)}</select>
                            <label class="model-label" for="${element}_period"><span>Year ${modelHelp("period")}</span></label>
                            <select id="${element}_period" class="form-select form-select-sm">${options(MODEL_PERIODS)}</select>
                            <div class="model-switch-row mt-2">
                                <span>Compare with current</span>
                                ${switchButton('data-compare="toggle" aria-label="Compare with current"')}
                            </div>
                        </div>
                        <div class="model-field">
                            <label class="model-label" for="${element}_opacity">Layer opacity <span class="model-opacity-value"></span></label>
                            <input id="${element}_opacity" type="range" class="model-slider" min="0" max="1" step="0.05" value="${state.opacity}">
                        </div>
                    </div>
                    <div class="model-section">
                        <span class="model-label">Records</span>
                        <div class="model-switch-row">
                            <span class="model-dot" style="background: var(--taxon);"></span>
                            <span>OBIS records ${modelHelp("obisRecords")}</span>
                            ${switchButton('data-record="obis" aria-label="OBIS records"')}
                        </div>
                        <div class="model-filters" hidden>
                            ${filterRow("excludeEdna", "Exclude eDNA datasets")}
                            ${filterRow("excludeCitizenScience", "Exclude citizen science datasets")}
                            ${filterRow("excludeDropped", "Exclude dropped records")}
                            ${filterRow("excludeAbsence", "Exclude absence records")}
                        </div>
                        <div class="model-switch-row" data-field="training">
                            <span class="model-dot" style="background: var(--black);"></span>
                            <span>Training records ${modelHelp("trainingRecords")}</span>
                            <span class="model-count"></span>
                            ${switchButton('data-record="training" aria-label="Training records"')}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    initModelHelp(container);

    const panel = container.querySelector(".model-panel");
    const field = (name) => panel.querySelector(`[data-field="${name}"]`);
    const methodSelect = document.getElementById(`${element}_method`);
    const scenarioSelect = document.getElementById(`${element}_scenario`);
    const periodSelect = document.getElementById(`${element}_period`);
    const maskSelect = document.getElementById(`${element}_mask`);
    const opacitySlider = document.getElementById(`${element}_opacity`);
    scenarioSelect.value = state.scenario;
    periodSelect.value = state.period;
    methodSelect.value = state.method;
    maskSelect.value = state.mask;

    let thresholds = [];
    let records = [];
    let thermalMetrics = null;
    let shapeMax = null;
    try {
        [thresholds, records, thermalMetrics, shapeMax] = await Promise.all([
            hasSdm ? fetchParquet(layers.thresholds) : [],
            layers.fitocc ? fetchParquet(layers.fitocc) : [],
            layers.thermmetrics ? fetch(layers.thermmetrics).then((response) => response.ok ? response.json() : null).catch(() => null) : null,
            hasSdm && layers.shape && layers.mess ? fetchModelShapeMax(layers.shape) : null
        ]);
    } catch (error) {
        container.innerHTML = "<p>Error loading the model.</p>";
        console.error(error);
        return;
    }

    const currentMethod = () => layers.methods.find((method) => method.id === state.method);

    const thresholdValue = () => {
        const row = thresholds.find((r) => r.model === currentMethod().thresholdModel) || thresholds.find((r) => r.model === "ensemble");
        return Math.round(row[MODEL_THRESHOLDS[state.threshold].field] * 100);
    };

    function canShowUncertainty() {
        if (state.model !== "sdm") return false;
        const method = currentMethod();
        return Boolean(method.uncertainty) && (state.view !== "forecast" || Boolean(method.uncertaintyForecasts[`${state.scenario}_${state.period}`]));
    }

    const canShowExtrapolation = () => state.model === "sdm" && state.advanced && Boolean(shapeMax);
    const showExtrapolation = () => canShowExtrapolation() && state.extrapolation !== "none";
    const showUncertainty = () => state.uncertainty && canShowUncertainty() && !showExtrapolation();
    const forecastBand = () => 2 + Object.keys(MODEL_SCENARIOS).indexOf(state.scenario) * 2 + Object.keys(MODEL_PERIODS).indexOf(state.period);

    function tileUrl(view) {
        if (state.model === "thermal") {
            return modelTileUrl(layers.thermal, { bidx: view === "range" ? 1 : forecastBand(), colormap: JSON.stringify({ 1: [...MODEL_THERMAL_RGB, 255] }), resampling: "nearest" });
        }
        const method = currentMethod();
        const forecastKey = `${state.scenario}_${state.period}`;
        if (showExtrapolation()) {
            const bidx = view === "range" ? 1 : forecastBand();
            if (state.extrapolation === "shape") {
                return modelTileUrl(layers.shape, { bidx: bidx, rescale: `0,${shapeMax}`, colormap_name: "viridis", resampling: "nearest" });
            }
            const colormap = Object.fromEntries(MODEL_MESS_COLORS.map((rgb, index) => [index + 1, [...rgb, 255]]));
            return modelTileUrl(layers.mess, { bidx: bidx, colormap: JSON.stringify(colormap), resampling: "nearest" });
        }
        if (showUncertainty()) {
            const uncertaintyUrl = view === "range" ? method.uncertainty : method.uncertaintyForecasts[forecastKey];
            return modelTileUrl(uncertaintyUrl, { bidx: 1, rescale: `0,${MODEL_UNCERTAINTY_MAX}`, colormap_name: "oranges", resampling: "nearest" });
        }
        const cogUrl = view === "range" ? method.current : method.forecasts[forecastKey];
        if (state.display === "continuous") {
            return modelTileUrl(cogUrl, { bidx: 1, rescale: "0,100", colormap_name: "blues" });
        }
        return state.display === "classes"
            ? modelClassTileUrl(cogUrl, thresholdValue())
            : modelRangeTileUrl(cogUrl, thresholdValue());
    }

    const maskTileUrl = () => modelTileUrl(layers.mask, {
        bidx: state.mask || MODEL_FIT_REGION_BAND,
        colormap: JSON.stringify({ 0: [...MODEL_OCEAN_RGB, 255] }),
        resampling: "nearest"
    });

    function obisTileUrl() {
        const params = new URLSearchParams(buildMapQueryParams(filter, mapFilterState));
        params.set("tiletype", "point");
        params.set("cellspertile", "256");
        return `https://api.obis.org/occurrence/tile/{x}/{y}/{z}.mvt?${params.toString()}`;
    }

    const mapContainer = container.querySelector(".model-map");
    const dividerElement = mapContainer.querySelector(".model-compare-divider");
    let primary, secondary;
    let interactive = false;
    let compareRatio = 0.5;

    const comparing = () => state.view === "forecast" && state.compare;
    const viewFor = (instance) => instance.role === "secondary" ? "forecast" : (comparing() ? "range" : state.view);

    function enableInteraction() {
        interactive = true;
        [primary, secondary].filter(Boolean).forEach((instance) => {
            instance.map.scrollZoom.enable();
            instance.map.dragPan.enable();
        });
        document.getElementById(`${element}_click-message`).style.display = "none";
    }

    function syncRecords(instance) {
        if (!instance.ready) return;
        const map = instance.map;
        if (state.obisRecords && !map.getSource("obis-records")) {
            map.addSource("obis-records", { type: "vector", tiles: [obisTileUrl()], scheme: "xyz" });
            map.addLayer({
                id: "obis-records",
                type: "circle",
                source: "obis-records",
                "source-layer": "grid",
                paint: { "circle-radius": 3.5, "circle-color": "#BA487F", "circle-opacity": 0.6, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1, "circle-stroke-opacity": 0.9 }
            }, "training-records");
        }
        if (map.getLayer("obis-records")) {
            map.setLayoutProperty("obis-records", "visibility", state.obisRecords ? "visible" : "none");
        }
        map.setLayoutProperty("training-records", "visibility", state.trainingRecords ? "visible" : "none");
    }

    function buildMap(containerId, role, camera) {
        const instance = { role: role, ready: false, loadedMask: state.mask };
        instance.map = new maplibregl.Map(Object.assign({
            container: containerId,
            center: [0, 25],
            zoom: 1,
            projection: "mercator",
            attributionControl: false,
            scrollZoom: interactive,
            dragPan: interactive,
            style: {
                version: 8,
                sources: {
                    land_polygons: { type: "vector", tiles: ["https://tiles.obis.org/land_tiles/{z}/{x}/{y}.pbf"], maxzoom: 14 },
                    gebco_filtered: { type: "vector", tiles: ["https://tiles.obis.org/gebco_filtered_tiles/{z}/{x}/{y}.pbf"], maxzoom: 14 },
                    prediction: { type: "raster", tiles: [tileUrl(viewFor(instance))], tileSize: 256, maxzoom: 7 },
                    mask: { type: "raster", tiles: [maskTileUrl()], tileSize: 256, maxzoom: 7 }
                },
                layers: [
                    { id: "background", type: "background", paint: { "background-color": `rgb(${MODEL_OCEAN_RGB.join(",")})` } },
                    { id: "prediction", type: "raster", source: "prediction", paint: { "raster-opacity": state.opacity, "raster-resampling": "nearest" } },
                    { id: "mask", type: "raster", source: "mask", paint: { "raster-resampling": "nearest" } },
                    { id: "land_polygons", type: "fill", source: "land_polygons", "source-layer": "land", paint: { "fill-color": "#fcfcfd", "fill-outline-color": "#6c757d" } },
                    { id: "contours", type: "line", source: "gebco_filtered", "source-layer": "gebco_filtered", paint: { "line-color": "#044062", "line-width": 0.2, "line-opacity": 0.33 } }
                ]
            }
        }, camera));
        const map = instance.map;

        map.once("click", enableInteraction);

        map.on("load", function() {
            if (role === "primary") {
                map.addControl(new maplibregl.NavigationControl(), "top-left");
                map.addControl(new maplibregl.FullscreenControl(), "top-left");
                map.addControl(new maplibregl.GlobeControl(), "top-left");
                map.addControl(new maplibregl.ScaleControl(), "bottom-left");
            }
            map.addSource("training-records", {
                type: "geojson",
                data: {
                    type: "FeatureCollection",
                    features: records.map((record) => ({
                        type: "Feature",
                        geometry: { type: "Point", coordinates: [record.decimalLongitude, record.decimalLatitude] }
                    }))
                }
            });
            map.addLayer({
                id: "training-records",
                type: "circle",
                source: "training-records",
                layout: { visibility: "none" },
                paint: { "circle-radius": 3, "circle-color": "#212529", "circle-stroke-color": "#ffffff", "circle-stroke-width": 0.5 }
            });
            instance.ready = true;
            syncRecords(instance);
        });

        return instance;
    }

    function refreshMap(instance) {
        const map = instance.map;
        map.getSource("prediction")?.setTiles([tileUrl(viewFor(instance))]);
        if (state.mask !== 0 && state.mask !== instance.loadedMask) {
            map.getSource("mask")?.setTiles([maskTileUrl()]);
            instance.loadedMask = state.mask;
        }
        if (map.getLayer("mask")) {
            map.setLayoutProperty("mask", "visibility", state.mask === 0 ? "none" : "visible");
        }
        syncRecords(instance);
    }

    const cameraOf = (map) => ({ center: map.getCenter(), zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() });

    function layoutCompare() {
        const width = mapContainer.clientWidth;
        const position = Math.min(Math.max(compareRatio * width, 70), width - 20);
        primary.map.getContainer().style.clipPath = comparing() ? `inset(0 ${width - position}px 0 0)` : "";
        if (secondary) {
            secondary.map.getContainer().style.clipPath = `inset(0 0 0 ${position}px)`;
        }
        dividerElement.style.left = `${position}px`;
    }

    function updateCompare() {
        const active = comparing();
        document.getElementById(`${element}_map_compare`).hidden = !active;
        dividerElement.hidden = !active;

        if (active && !secondary) {
            secondary = buildMap(`${element}_map_compare`, "secondary", Object.assign(cameraOf(primary.map), { projection: (primary.map.getProjection() || {}).type || "mercator" }));

            // each map mirrors the other, and the flag stops them from echoing forever
            let mirroring = false;
            [[primary.map, secondary.map], [secondary.map, primary.map]].forEach(([from, to]) => {
                from.on("move", () => {
                    if (mirroring || !comparing()) return;
                    mirroring = true;
                    to.jumpTo(cameraOf(from));
                    mirroring = false;
                });
            });
            primary.map.on("projectiontransition", (event) => {
                secondary.map.setProjection({ type: event.newProjection });
            });
        } else if (active) {
            secondary.map.resize();
            secondary.map.jumpTo(cameraOf(primary.map));
        }
        layoutCompare();
    }

    primary = buildMap(`${element}_map`, "primary");

    // trim outlying records so that a few of them do not set the initial extent
    if (records.length > 0) {
        const quantiles = (name) => {
            const values = records.map((record) => record[name]).sort((a, b) => a - b);
            return [values[Math.floor(values.length * 0.02)], values[Math.floor((values.length - 1) * 0.98)]];
        };
        const [west, east] = quantiles("decimalLongitude");
        const [south, north] = quantiles("decimalLatitude");
        primary.map.fitBounds([[west, south], [east, north]], { padding: 20, animate: false });
    }

    new ResizeObserver(() => layoutCompare()).observe(mapContainer);

    const grip = dividerElement.querySelector(".model-compare-grip");
    const moveDivider = (event) => {
        const bounds = mapContainer.getBoundingClientRect();
        compareRatio = (event.clientX - bounds.left) / bounds.width;
        layoutCompare();
    };
    grip.addEventListener("pointerdown", (event) => {
        grip.setPointerCapture(event.pointerId);
        grip.addEventListener("pointermove", moveDivider);
    });
    grip.addEventListener("pointerup", (event) => {
        grip.releasePointerCapture(event.pointerId);
        grip.removeEventListener("pointermove", moveDivider);
    });

    function thermalStats() {
        if (!thermalMetrics) return null;
        const scenario = state.view === "range" ? "current" : state.scenario;
        const period = state.view === "range" ? undefined : state.period;
        const limits = thermalMetrics.limits.find((row) => row.scenario === scenario && row.period === period);
        const area = thermalMetrics.areas.find((row) => row.scenario === scenario && row.year === period);
        return limits && area ? { limits, area } : null;
    }

    function updatePanel() {
        const isSdm = state.model === "sdm";
        const isForecast = state.view === "forecast";
        const canForecast = !isSdm || Object.keys(currentMethod().forecasts).length > 0;
        if (!canForecast) state.view = "range";

        const when = isForecast
            ? `in ${MODEL_PERIODS[state.period]} under ${MODEL_SCENARIOS[state.scenario]}`
            : "under current conditions";
        let description;
        if (showExtrapolation()) {
            description = state.extrapolation === "shape"
                ? `SHAPE extrapolation statistic ${when}: how much the model extrapolates beyond the conditions of the records used to fit it. The higher the value, the less reliable the prediction.`
                : `MESS extrapolation ${when}: the number of environmental variables outside the range of the records used to fit the model. Areas without colour are not extrapolating.`;
        } else if (showUncertainty()) {
            description = `Uncertainty of the suitability predicted by the ${currentMethod().label.toLowerCase()} model ${when}: how much the prediction varies between repeated runs of the model. Darker areas are less reliable.`;
        } else if (!isSdm) {
            description = `Areas where the sea temperature is within the thermal range of the species ${when}, estimated from the temperature at its occurrence records.`;
        } else if (state.display === "continuous") {
            description = `Relative habitat suitability predicted by the ${currentMethod().label.toLowerCase()} model ${when}.`;
        } else if (state.display === "classes") {
            description = `Areas predicted as suitable for the species ${when}, in four equal classes of suitability from the threshold to the maximum.`;
        } else {
            description = `Areas predicted as suitable for the species ${when} after applying a threshold (${MODEL_THRESHOLDS[state.threshold].description}).`;
            //description = `Areas predicted as suitable for the species ${when}: suitability of at least ${thresholdValue()} out of 100 (${MODEL_THRESHOLDS[state.threshold].description}).`;
        }

        if (comparing()) description += " Drag the divider to compare with current conditions.";

        container.querySelector(".model-intro-text").textContent = MODEL_INTROS[state.model];
        const version = (layers.versions || {})[state.model];
        const versionElement = container.querySelector(".model-version");
        versionElement.hidden = !version;
        if (version) {
            versionElement.querySelector(".model-version-name").textContent = version.version;
            versionElement.querySelector("a").href = version.url;
        }
        document.querySelectorAll("[data-model-info]").forEach((element) => {
            element.hidden = element.dataset.modelInfo !== state.model;
        });
        panel.querySelector(".model-title").textContent = showExtrapolation() ? `Extrapolation (${state.extrapolation.toUpperCase()})` : showUncertainty() ? "Uncertainty" : isForecast ? "Forecast" : "Range";
        panel.querySelector(".model-description").textContent = description;
        container.querySelector(".model-compare-label-right").textContent = `${MODEL_PERIODS[state.period]} · ${MODEL_SCENARIOS[state.scenario].split(" (")[0]}`;
        panel.querySelector(".model-legend").innerHTML = showExtrapolation()
            ? (state.extrapolation === "shape"
                ? `<div class="model-legend-ramp model-legend-ramp-shape"></div>
                   <div class="d-flex justify-content-between small text-secondary"><span>Low</span><span>High</span></div>
                   <div class="small text-secondary mt-1">SHAPE statistic</div>`
                : `<div class="model-legend-classes">${MODEL_MESS_COLORS.map((rgb, index) => `
                       <div><span style="background-color: rgb(${rgb.join(",")});"></span>${index + 1}</div>`).join("")}
                   </div>
                   <div class="small text-secondary mt-1">Variables outside the range of the records</div>`)
            : showUncertainty()
            ? `<div class="model-legend-ramp model-legend-ramp-uncertainty"></div>
               <div class="d-flex justify-content-between small text-secondary"><span>Low</span><span>High</span></div>
               <div class="small text-secondary mt-1">Uncertainty</div>`
            : isSdm && state.display === "continuous"
            ? `<div class="model-legend-ramp"></div>
               <div class="d-flex justify-content-between small text-secondary"><span>low</span><span>high</span></div>`
            : isSdm && state.display === "classes"
            ? `<div class="model-legend-classes">${modelClasses(thresholdValue()).map((modelClass, index, all) => `
                   <div><span style="background-color: rgb(${modelClass.rgb.join(",")});"></span>${index === 0 ? "low" : index === all.length - 1 ? "high" : ""}</div>`).join("")}
               </div>
               <div class="small text-secondary mt-1">Suitability</div>`
            : `<span class="model-legend-swatch" style="background-color: rgb(${(isSdm ? MODEL_RANGE_RGB : MODEL_THERMAL_RGB).join(",")});"></span>${comparing() ? "Range" : isForecast ? "Forecast range" : "Current range"}`;

        const stats = isSdm ? null : thermalStats();
        const statsElement = panel.querySelector(".model-stats");
        statsElement.hidden = !stats;
        if (stats) {
            statsElement.innerHTML = `
                <div><dt>Area within range</dt><dd>${(stats.area.area / 1e6).toFixed(1)} million km²</dd></div>
            `;
        }

        field("method").hidden = !isSdm || layers.methods.length < 2;
        field("uncertainty").hidden = !canShowUncertainty() || showExtrapolation();
        field("extrapolation").hidden = !canShowExtrapolation();
        field("display").hidden = !isSdm || showUncertainty() || showExtrapolation();
        field("threshold").hidden = !isSdm || showUncertainty() || showExtrapolation() || state.display === "continuous";
        field("forecast").hidden = !isForecast;
        panel.querySelector('[data-field="mask"] .model-hint').textContent = MODEL_MASKS[state.mask].description;
        maskSelect.value = state.mask;
        document.querySelectorAll(".model-advanced-only").forEach((element) => {
            element.hidden = !state.advanced;
        });
        panel.querySelector('[data-field="mask"]').hidden = !state.advanced;
        panel.querySelectorAll("[data-threshold]").forEach((button) => {
            button.hidden = MODEL_THRESHOLDS[button.dataset.threshold].advanced && !state.advanced;
        });
        field("training").hidden = records.length === 0;
        panel.querySelector(".model-count").textContent = `(${records.length.toLocaleString("en-US")})`;
        panel.querySelector(".model-filters").hidden = !state.obisRecords;
        panel.querySelector(".model-opacity-value").textContent = `${Math.round(state.opacity * 100)}%`;
        opacitySlider.style.setProperty("--fill", `${state.opacity * 100}%`);

        const setActive = (selector, active) => panel.querySelectorAll(selector).forEach((button) => {
            button.classList.toggle("is-active", active(button));
        });
        const setSwitch = (button, on) => {
            button.classList.toggle("is-on", on);
            button.setAttribute("aria-checked", on ? "true" : "false");
        };
        setActive("[data-extrapolation]", (button) => button.dataset.extrapolation === state.extrapolation);
        setActive("[data-display]", (button) => button.dataset.display === state.display);
        setActive("[data-threshold]", (button) => button.dataset.threshold === state.threshold);
        panel.querySelectorAll("[data-record]").forEach((button) => {
            setSwitch(button, state[`${button.dataset.record}Records`]);
        });
        panel.querySelectorAll("[data-filter]").forEach((button) => setSwitch(button, mapFilterState[button.dataset.filter]));
        setSwitch(container.querySelector("[data-advanced]"), state.advanced);
        setSwitch(panel.querySelector("[data-compare]"), state.compare);
        setSwitch(panel.querySelector("[data-uncertainty]"), showUncertainty());

        container.querySelectorAll(".model-type").forEach((button) => {
            button.classList.toggle("is-active", button.dataset.model === state.model);
        });
        container.querySelectorAll(".model-views [data-view]").forEach((button) => {
            button.classList.toggle("is-active", button.dataset.view === state.view);
            button.setAttribute("aria-pressed", button.dataset.view === state.view);
        });
        container.querySelector('.model-views [data-view="forecast"]').disabled = !hasForecasts || !canForecast;
    }

    function update() {
        updatePanel();
        updateCompare();
        [primary, comparing() ? secondary : null].filter(Boolean).forEach(refreshMap);
    }

    container.querySelectorAll(".model-views [data-view]").forEach((button) => {
        button.addEventListener("click", () => {
            state.view = button.dataset.view;
            update();
        });
    });
    container.querySelectorAll(".model-type").forEach((button) => {
        button.addEventListener("click", () => {
            state.model = button.dataset.model;
            update();
            // plots drawn while hidden need to pick up their real width
            window.dispatchEvent(new Event("resize"));
        });
    });
    methodSelect.addEventListener("change", () => {
        state.method = methodSelect.value;
        update();
    });
    scenarioSelect.addEventListener("change", () => {
        state.scenario = scenarioSelect.value;
        update();
    });
    periodSelect.addEventListener("change", () => {
        state.period = periodSelect.value;
        update();
    });
    maskSelect.addEventListener("change", () => {
        state.mask = Number(maskSelect.value);
        update();
    });
    container.querySelector("[data-advanced]").addEventListener("click", () => {
        state.advanced = !state.advanced;
        if (!state.advanced) {
            if (MODEL_THRESHOLDS[state.threshold].advanced) state.threshold = "p10";
            state.mask = MODEL_FIT_REGION_BAND;
            state.extrapolation = "none";
        }
        update();
        document.dispatchEvent(new CustomEvent("model-advanced-change", { detail: { advanced: state.advanced } }));
    });
    panel.querySelector("[data-compare]").addEventListener("click", () => {
        state.compare = !state.compare;
        update();
    });
    panel.querySelector("[data-uncertainty]").addEventListener("click", () => {
        state.uncertainty = !state.uncertainty;
        update();
    });
    panel.querySelectorAll("[data-extrapolation]").forEach((button) => {
        button.addEventListener("click", () => {
            state.extrapolation = button.dataset.extrapolation;
            if (state.extrapolation !== "none") state.uncertainty = false;
            update();
        });
    });
    panel.querySelectorAll("[data-display]").forEach((button) => {
        button.addEventListener("click", () => {
            state.display = button.dataset.display;
            update();
        });
    });
    panel.querySelectorAll("[data-threshold]").forEach((button) => {
        button.addEventListener("click", () => {
            state.threshold = button.dataset.threshold;
            update();
        });
    });
    panel.querySelectorAll("[data-record]").forEach((button) => {
        button.addEventListener("click", () => {
            const key = `${button.dataset.record}Records`;
            state[key] = !state[key];
            update();
        });
    });
    panel.querySelectorAll("[data-filter]").forEach((button) => {
        button.addEventListener("click", () => {
            mapFilterState[button.dataset.filter] = !mapFilterState[button.dataset.filter];
            updatePanel();
            [primary, secondary].filter(Boolean).forEach((instance) => {
                instance.map.getSource("obis-records")?.setTiles([obisTileUrl()]);
            });
        });
    });
    opacitySlider.addEventListener("input", (event) => {
        state.opacity = Number(event.target.value);
        updatePanel();
        [primary, secondary].filter(Boolean).forEach((instance) => {
            if (instance.map.getLayer("prediction")) {
                instance.map.setPaintProperty("prediction", "raster-opacity", state.opacity);
            }
        });
    });

    updatePanel();
}

async function renderModelMetrics(element, url) {
    const container = document.getElementById(element);
    if (!url) {
        container.innerHTML = "<p>No model metrics available.</p>";
        return;
    }
    container.innerHTML = "<p>Loading...</p>";

    const thresholds = { maxsss: "Max. sensitivity + specificity", mtp: "Minimum training presence", p10: "10th percentile training presence" };
    const columns = [
        ...["auc", "cbi", "pr", "prg"].map((metric) => [metric, metric, "–"]),
        ...["tss", "spec", "sens", "kap", "fmeas", "opr", "upr"].flatMap((metric) =>
            Object.entries(thresholds).map(([key, label]) => [`${metric}_${key}`, metric, label]))
    ];

    let folds;
    try {
        // the ensemble file also holds full-data, SD and independent evaluation rows
        folds = (await fetchParquet(url)).filter((row) => row.what === "mean" && row.origin === "avg_fit");
    } catch (error) {
        container.innerHTML = "<p>Error fetching model metrics.</p>";
        console.error(error);
        return;
    }

    const summarize = (column) => {
        const values = folds.map((fold) => fold[column]).filter((value) => Number.isFinite(value));
        if (values.length === 0) return null;
        const mean = values.reduce((a, b) => a + b, 0) / values.length;
        const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(values.length - 1, 1);
        return { mean: mean, sd: Math.sqrt(variance) };
    };

    function drawBasic() {
        const tiles = MODEL_BASIC_METRICS.map((metric) => {
            const summary = summarize(metric.column);
            if (!summary) return "";
            return `
                <div class="col-12 col-sm-4">
                    <div class="model-metric-value">${summary.mean.toFixed(2)}</div>
                    <div class="model-metric-name">${metric.short}<span>${metric.name}</span></div>
                    <p class="model-metric-text">${metric.text}</p>
                </div>`;
        }).join("");

        container.innerHTML = tiles
            ? `<div class="row g-3">${tiles}</div><p class="model-curve-note">Averages over ${folds.length} cross-validation folds of the ensemble model. Turn on the advanced options for all the metrics.</p>`
            : "<p>No model metrics available.</p>";
    }

    function drawAdvanced() {
        const rows = columns.map(([column, metric, threshold]) => {
            const summary = summarize(column);
            return summary
                ? `<tr><td>${metric.toUpperCase()}</td><td>${threshold}</td><td>${summary.mean.toFixed(3)}</td><td>${summary.sd.toFixed(3)}</td></tr>`
                : "";
        }).join("");

        container.innerHTML = rows
            ? `<div class="model-metrics-scroll">
                <table class="table table-sm table-striped small">
                    <thead><tr><th>Metric</th><th>Threshold</th><th>Mean of ${folds.length} folds</th><th>SD</th></tr></thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>`
            : "<p>No model metrics available.</p>";
    }

    drawBasic();
    document.addEventListener("model-advanced-change", (event) => {
        if (event.detail.advanced) {
            drawAdvanced();
        } else {
            drawBasic();
        }
    });
}

async function renderThermalInfo(limitsElement, densityElement, url) {
    const limitsContainer = document.getElementById(limitsElement);
    const densityContainer = document.getElementById(densityElement);
    const showMessage = (message) => {
        limitsContainer.innerHTML = `<p>${message}</p>`;
        densityContainer.innerHTML = "";
    };
    if (!url) {
        showMessage("No thermal metrics available.");
        return;
    }
    limitsContainer.innerHTML = "<p>Loading...</p>";

    let metrics;
    try {
        const response = await fetch(url);
        if (!response.ok) {
            throw new Error(`HTTP error ${response.status}`);
        }
        metrics = await response.json();
    } catch (error) {
        showMessage("Error fetching thermal metrics.");
        console.error(error);
        return;
    }

    const current = metrics.limits.find((row) => row.scenario === "current");
    if (!current) {
        showMessage("No thermal metrics available.");
        return;
    }
    const temperature = [].concat(metrics.sst_depth)[0] === "depthsurf" ? "Sea surface temperature" : "Sea temperature";
    const limit = (value, name, text) => `
        <div class="col-6">
            <div class="model-metric-value">${value.toFixed(1)} °C</div>
            <div class="model-metric-name">${name}</div>
            <p class="model-metric-text">${text}</p>
        </div>`;

    limitsContainer.innerHTML = `
        <div class="row g-3">
            ${limit(current["q_0.05"], "Lower limit", "5th percentile of the temperature at the occurrence records.")}
            ${limit(current["q_0.95"], "Upper limit", "95th percentile of the temperature at the occurrence records.")}
        </div>
        <p class="model-curve-note"><span>${temperature} from <a href="https://www.bio-oracle.org/" target="_blank">Bio-ORACLE</a> at the occurrence records, following the method of the <a href="https://github.com/iobis/speedy" target="_blank">speedy</a> package. The thermal range covers the areas where the temperature is between these limits.</span></p>`;

    const gaussian = (x) => Math.exp(-((x - current.mean_v) ** 2) / (2 * current.sd_v ** 2)) / (current.sd_v * Math.sqrt(2 * Math.PI));
    const futureColors = { ssp126: "#9ecae1", ssp245: "#6baed6", ssp370: "#4292c6", ssp460: "#2171b5", ssp585: "#084594" };
    const futures = Object.keys(futureColors)
        .map((scenario) => metrics.limits.find((row) => row.scenario === scenario && row.period === "dec100"))
        .filter(Boolean);

    const marks = [current.mean_v - 3.5 * current.sd_v, current.mean_v + 3.5 * current.sd_v, current["q_0.05"], current["q_0.95"], ...futures.map((row) => row["q_0.5"])];
    const xMin = Math.min(...marks);
    const xMax = Math.max(...marks);
    const x = Array.from({ length: 121 }, (_, i) => xMin + (xMax - xMin) * i / 120);
    const peak = gaussian(current.mean_v);

    const rule = (value, name, color, options = {}) => ({
        x: Array(21).fill(value),
        y: Array.from({ length: 21 }, (_, i) => peak * 1.1 * i / 20),
        mode: "lines",
        name: name,
        line: { color: color, width: 1.5, dash: options.dash || "solid" },
        legendgroup: options.group,
        showlegend: options.showlegend !== false,
        hovertemplate: `${options.hover || name}: ${value.toFixed(1)} °C<extra></extra>`
    });

    const data = [
        { x: x, y: x.map(gaussian), mode: "lines", fill: "tozeroy", fillcolor: "#f1f5f9", line: { color: "#64748b", width: 1.5 }, showlegend: false, hovertemplate: "%{x:.1f} °C<extra></extra>" },
        rule(current["q_0.05"], "5% and 95% (current)", "#94a3b8", { dash: "dash", group: "limits", hover: "5% (current)" }),
        rule(current["q_0.95"], "5% and 95% (current)", "#94a3b8", { dash: "dash", group: "limits", showlegend: false, hover: "95% (current)" }),
        rule(current["q_0.5"], "Median current", "#BA487F"),
        ...futures.map((row) => rule(row["q_0.5"], `Median ${MODEL_SCENARIOS[row.scenario].split(" (")[0]} 2100`, futureColors[row.scenario]))
    ];

    densityContainer.innerHTML = `
        <div style="height: 340px;"></div>
        <p class="model-curve-note">Curve approximated from the mean and standard deviation of the current temperature at the occurrence records. Future lines show the median temperature at the same locations in 2100.</p>`;

    Plotly.newPlot(densityContainer.firstElementChild, data, {
        height: 340,
        margin: { l: 10, r: 10, b: 40, t: 10, pad: 0 },
        xaxis: { title: { text: `${temperature} (°C)`, standoff: 10 }, fixedrange: true, zeroline: false, automargin: true },
        yaxis: { visible: false, fixedrange: true, range: [0, peak * 1.15] },
        legend: { orientation: "h", x: 0, y: -0.25, font: { size: 11 } },
        hovermode: "closest"
    }, { responsive: true, displayModeBar: false });
}

// temporary local copy; the final file is served from s3://obis-maps/sdm/index/model-taxa.parquet
const MODEL_TAXA_URL = "/assets/data/model-taxa.parquet";

async function renderModelSearch(element, url = MODEL_TAXA_URL) {
    const container = document.getElementById(element);
    container.classList.add("model-search");
    container.innerHTML = `
        <div class="input-group">
            <span class="input-group-text"><i class="bi bi-search"></i></span>
            <input type="search" class="form-control" placeholder="Search species with models, by scientific or common name" aria-label="Search species with models" autocomplete="off" disabled>
        </div>
        <ul class="model-search-results list-group" hidden></ul>
        <p class="model-search-status text-secondary small mt-2 mb-0">Loading species...</p>`;
    const input = container.querySelector("input");
    const list = container.querySelector("ul");
    const status = container.querySelector(".model-search-status");

    let taxa;
    try {
        taxa = (await fetchParquet(url)).map((taxon) => Object.assign(taxon, {
            searchText: `${taxon.scientificName}; ${taxon.commonNames}`.toLowerCase()
        }));
    } catch (error) {
        status.textContent = "The list of species with models could not be loaded.";
        console.error(error);
        return;
    }
    input.disabled = false;
    status.textContent = `${taxa.length.toLocaleString("en-US")} species have models.`;

    let matches = [];
    let active = -1;

    function search(query) {
        const phrase = query.trim().toLowerCase();
        if (phrase.length < 2) return [];
        const terms = phrase.split(/\s+/);
        const found = [];
        for (const taxon of taxa) {
            if (!terms.every((term) => taxon.searchText.includes(term))) continue;
            const names = taxon.searchText.split("; ");
            const rank = names.includes(phrase) ? 0
                : names.some((name) => name.startsWith(phrase)) ? 1
                : terms.every((term) => taxon.searchText.startsWith(term) || taxon.searchText.includes(` ${term}`)) ? 2
                : 3;
            found.push({ taxon: taxon, rank: rank });
        }
        return found.sort((a, b) => a.rank - b.rank).slice(0, 8).map((match) => match.taxon);
    }

    function select(taxon) {
        window.location.href = `/models/taxon/${taxon.taxonID}`;
    }

    function highlight() {
        Array.from(list.children).forEach((item, index) => item.classList.toggle("active", index === active));
    }

    function draw() {
        matches = search(input.value);
        active = matches.length ? 0 : -1;
        list.replaceChildren(...matches.map((taxon) => {
            const item = document.createElement("li");
            item.className = "list-group-item list-group-item-action";
            item.setAttribute("role", "option");
            const name = document.createElement("em");
            name.textContent = taxon.scientificName;
            item.append(name);
            if (taxon.commonNames) {
                const common = document.createElement("span");
                common.className = "text-secondary ms-2";
                common.textContent = taxon.commonNames.split("; ").slice(0, 3).join(", ");
                item.append(common);
            }
            item.addEventListener("mousedown", (event) => {
                event.preventDefault();
                select(taxon);
            });
            return item;
        }));
        if (input.value.trim().length >= 2 && matches.length === 0) {
            const empty = document.createElement("li");
            empty.className = "list-group-item text-secondary";
            empty.textContent = "No species with models found.";
            list.append(empty);
        }
        list.hidden = list.children.length === 0;
        highlight();
    }

    input.addEventListener("input", draw);
    input.addEventListener("focus", draw);
    input.addEventListener("blur", () => { list.hidden = true; });
    input.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            if (matches.length === 0) return;
            active = (active + (event.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length;
            highlight();
        } else if (event.key === "Enter" && matches[active]) {
            event.preventDefault();
            select(matches[active]);
        } else if (event.key === "Escape") {
            list.hidden = true;
        }
    });
}

async function renderResponseCurves(element, curvesUrl, importanceUrl) {
    const container = document.getElementById(element);
    if (!curvesUrl || !importanceUrl) {
        container.innerHTML = "<p>No response curves available.</p>";
        return;
    }
    container.innerHTML = "<p>Loading...</p>";

    try {
        const [curves, importance] = await Promise.all([fetchParquet(curvesUrl), fetchParquet(importanceUrl)]);
        importance.sort((a, b) => b.mean - a.mean);

        container.innerHTML = `
            <select class="form-select form-select-sm" aria-label="Variable">
                ${importance.map((row) => `<option value="${row.variable}">${modelVariableName(row.variable)}</option>`).join("")}
            </select>
            <div id="${element}_plot" style="height: 300px;"></div>
            <p class="model-curve-note"><span class="model-curve-swatch"></span>Shaded region: outside the training data's observed range for this variable.</p>
        `;
        const select = container.querySelector("select");
        const mof = getComputedStyle(document.documentElement).getPropertyValue("--mof").trim();

        const plot = (variable) => {
            const points = curves.filter((row) => row.variable === variable).sort((a, b) => a.base - b.base);
            const shapes = [];
            let start = null;
            points.forEach((point, i) => {
                const outside = !point.in_range;
                if (outside && start === null) start = point.base;
                if (start !== null && (!outside || i === points.length - 1)) {
                    shapes.push({ type: "rect", yref: "paper", x0: start, x1: point.base, y0: 0, y1: 1, fillcolor: mof, opacity: 0.18, line: { width: 0 }, layer: "below" });
                    start = null;
                }
            });

            const data = [{
                x: points.map((point) => point.base),
                y: points.map((point) => point.response),
                type: "scatter",
                mode: "lines",
                line: { color: mof, width: 2 },
                hovertemplate: "%{x:.3~f}<br>Response: %{y:.3f}<extra></extra>"
            }];
            const layout = {
                shapes: shapes,
                height: 300,
                margin: { l: 50, r: 10, b: 40, t: 20, pad: 0 },
                xaxis: { fixedrange: true, zeroline: false },
                yaxis: { fixedrange: true, title: { text: "Response", standoff: 10 }, rangemode: "tozero", automargin: true }
            };
            Plotly.newPlot(`${element}_plot`, data, layout, { responsive: true, displayModeBar: false });
        };

        select.addEventListener("change", () => plot(select.value));
        plot(select.value);
    } catch (error) {
        container.innerHTML = "<p>Error fetching response curves.</p>";
        console.error(error);
    }
}
