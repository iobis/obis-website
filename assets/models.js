// Javascript code for the models tab and model related pages
// separated for easier maintainance

const TITILER_URL = "https://titiler.geo.obis.org";
const MODEL_RANGE_RGB = [8, 81, 156]; // dark blue from the Blues scale, apart from the thermal --mof
const MODEL_THERMAL_RGB = [100, 141, 179]; // --mof
const MODEL_OCEAN_RGB = [219, 219, 220]; // map background, so the mask reads as "not modelled"
const MODEL_FIT_REGION_BAND = 3;
const MODEL_UNCERTAINTY_MAX = 20; // the uncertainty is the standard deviation of the suitability (0 to 100), which is rarely above this
const MODEL_MESS_COLORS = [[217, 95, 2], [117, 112, 179], [231, 41, 138], [102, 166, 30], [230, 171, 2], [166, 118, 29], [102, 102, 102]]; // 1 to 7 variables; 0 (no extrapolation) is transparent
const MODEL_CLASS_COLORS = [[158, 202, 225], [66, 146, 198], [33, 113, 181], [8, 48, 107]]; // Blues
const MODEL_REVIEW_LEVELS = {
    none: { label: "Not reviewed", icon: "bi-exclamation-circle", title: "Nobody has reviewed this model: use it with caution" },
    modeller: { label: "Checked by the modeller", icon: "bi-person-check", title: "Reviewed by the modeller, not by a specialist in this taxon" },
    expert: { label: "Evaluated by experts", icon: "bi-patch-check-fill", title: "Evaluated by specialists in this taxon" }
};
const MODEL_HELP = {
    method: { title: "Model", text: "The method used to make the prediction. Maxent, random forest and XGBoost are different algorithms. The ensemble combines them (it takes the median)." },
    display: { title: "Display", text: "Range shows the areas above the threshold. Classes divides that range in four equal classes of suitability. Continuous shows the suitability itself, from 0 (low) to 100 (high)." },
    uncertainty: { title: "Uncertainty", text: "The model is run many times on random samples of the records (bootstrap). The uncertainty shows how much the predicted suitability varies between those runs: the darker the colour, the less reliable the prediction in that area. It does not use the threshold." },
    extrapolation: { title: "Extrapolation", text: "Shows where the model predicts under environmental conditions that are unlike those of the records used to fit it, so the prediction is less reliable. SHAPE is a statistic of how much the model extrapolates: the higher the value, the stronger the extrapolation. MESS shows how many variables are outside the range of the records: 0 (not coloured) means no extrapolation." },
    threshold: { title: "Threshold", text: "The minimum suitability for an area to be part of the range. P10 leaves out the 10% of the records with the lowest suitability, which removes marginal areas. MTP (minimum training presence) uses the lowest suitability found at any record, which gives a wider range. MSS (maximum sensitivity plus specificity) balances correctly predicted presences and absences." },
    mask: { title: "Mask", text: "A mask hides the areas outside a chosen region, where the model is not meant to be used. The fit region is the area used to fit the model. Other options limit the map to the places where the species was recorded, or to its depth range." },
    scenario: { title: "Climate scenario", text: "Scenarios (SSPs, Shared Socioeconomic Pathways) describe how greenhouse gas emissions could change. The number after the dash is the extra energy trapped in the atmosphere by 2100, in watts per square metre: the higher it is, the stronger the warming." },
    period: { title: "Year", text: "The decade of the forecast: 2050 is the period 2040 to 2050, and 2100 is the period 2090 to 2100." },
    compareWith: { title: "Compare with", text: "The map on the left side of the divider. By default it is the current conditions, but you can compare two forecasts, for example the same year under two scenarios, or two years under the same scenario." },
    obisRecords: { title: "OBIS records", text: "All the records of this taxon in OBIS. Use the filters to leave out some types of records." },
    trainingRecords: { title: "Training records", text: "The records used to fit the model, after quality control and filtering." },
    metrics: { title: "Model metrics", text: "Metrics describe how well the model predicts records that were not used to fit it. They are averages of a cross-validation, in which parts of the data are left out and predicted in turn." },
    respcurves: { title: "Partial response curves", text: "A partial response curve shows how the suitability changes along one environmental variable, while the others are kept fixed. Use it to check whether the model responds as expected for the species. Use the menu to change the variable." },
    thermlimits: { title: "Thermal limits", text: "The lowest and highest sea temperature at which the species was recorded. They are the 5th and 95th percentiles of the temperature at its records, so a few extreme records are ignored." },
    review: { title: "Review", text: "How the model was checked. Not reviewed: the model was generated by an automated workflow and nobody has checked it, so treat the maps with special caution. Checked by the modeller: the modeller reviewed it, but not a specialist in this taxon. Evaluated by experts: specialists in the taxon judged the records and the predicted range against their knowledge of the distribution. For each aspect, more dots mean better agreement." },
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

// the viewer state that goes in the link to the report, and comes back from it
const MODEL_STATE_FLAGS = { advanced: "advanced", compare: "compare", uncertainty: "uncertainty", obisRecords: "obis", trainingRecords: "training" };
const MODEL_STATE_VALUES = { model: "model", view: "view", method: "method", threshold: "threshold", display: "display", extrapolation: "extrapolation", mask: "mask", compareWith: "compareWith", scenario: "scenario", period: "period" };

function modelStateToParams(state) {
    const params = new URLSearchParams();
    Object.entries(MODEL_STATE_VALUES).forEach(([key, name]) => params.set(name, state[key]));
    Object.entries(MODEL_STATE_FLAGS).forEach(([key, name]) => state[key] && params.set(name, "1"));
    return params;
}

function modelStateFromParams(params, layers) {
    const state = {};
    const pick = (name, allowed) => allowed.includes(params.get(name)) ? params.get(name) : undefined;
    const choices = {
        model: pick("model", [layers.methods.length ? "sdm" : null, layers.thermal ? "thermal" : null].filter(Boolean)),
        view: pick("view", ["range", "forecast"]),
        method: pick("method", layers.methods.map((method) => method.id)),
        threshold: pick("threshold", Object.keys(MODEL_THRESHOLDS)),
        display: pick("display", ["range", "classes", "continuous"]),
        extrapolation: pick("extrapolation", ["none", "shape", "mess"]),
        mask: pick("mask", MODEL_MASKS.map((mask, band) => String(band))),
        scenario: pick("scenario", Object.keys(MODEL_SCENARIOS)),
        period: pick("period", Object.keys(MODEL_PERIODS)),
        compareWith: /^(current|ssp\d+_dec\d+)$/.test(params.get("compareWith") || "") ? params.get("compareWith") : undefined
    };
    Object.entries(choices).forEach(([key, value]) => value !== undefined && (state[key] = key === "mask" ? Number(value) : value));
    Object.entries(MODEL_STATE_FLAGS).forEach(([key, name]) => params.has(name) && (state[key] = params.get(name) === "1"));
    return state;
}

// options.state: the state to start from; options.report: a version made to be printed; options.onReady: called when the map is drawn
async function renderModelViewer(element, filter, layers, options = {}) {
    const container = document.getElementById(element);
    if (!container) return;
    const report = Boolean(options.report);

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
        compareWith: "current",
        display: "range",
        uncertainty: false,
        extrapolation: "none",
        scenario: "ssp245",
        period: "dec50",
        opacity: 0.8,
        obisRecords: false,
        trainingRecords: false
    };
    Object.assign(state, options.state);
    const mapFilterState = { excludeEdna: false, excludeCitizenScience: false, excludeDropped: true, excludeAbsence: true };

    const optionTags = (values) => Object.entries(values).map(([value, label]) => `<option value="${value}">${label}</option>`).join("");
    const switchButton = (attributes) => `<button type="button" class="map-filter-switch" role="switch" aria-checked="false" ${attributes}><span class="map-filter-switch-thumb"></span></button>`;
    const filterRow = (name, label) => `
        <div class="map-filter-option">
            <span class="map-filter-option-label">${label}</span>
            ${switchButton(`data-filter="${name}" aria-label="${label}"`)}
        </div>`;

    container.innerHTML = `
        <div class="model-viewer-controls"${report ? " hidden" : ""}>
        <div class="d-flex flex-wrap align-items-center row-gap-2 mt-4 mb-3 model-toolbar">
            <div class="model-segmented model-views">
                <button type="button" data-view="range">Range</button>
                <button type="button" disabled title="No abundance model is available for this species">Abundance</button>
                <button type="button" data-view="forecast"${hasForecasts ? "" : " disabled"}>Forecasts</button>
            </div>
            <div class="model-toolbar-end ms-auto">
                <a href="${MODEL_LEARN_URL}" target="_blank">Learn about models <i class="bi bi-box-arrow-up-right small"></i></a>
                <a href="https://iobis.github.io/mpaeu_docs/" target="_blank">Documentation <i class="bi bi-box-arrow-up-right small"></i></a>
                <a href="#" target="_blank" data-report-link title="A version of this page to save as PDF, with what you are looking at">Generate report <i class="bi bi-file-earmark-pdf small"></i></a>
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
            <div class="ms-auto d-flex align-items-center gap-3">
                <a href="#model-review" class="model-review-chip" data-review-chip hidden></a>
                <div class="model-version" hidden>
                    <span>Version</span>
                    <a href="#" target="_blank" class="badge badge-mapper" title="Documentation of this version on GitHub"><span class="model-version-name"></span> <i class="bi bi-github"></i></a>
                </div>
            </div>
        </div>
        <p class="model-intro">
            <span class="model-intro-text"></span>
            <a href="${MODEL_LEARN_URL}" target="_blank">Learn how to read model predictions.</a>
        </p>
        </div>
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
                        <dl class="model-settings" hidden></dl>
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
                            <select id="${element}_scenario" class="form-select form-select-sm mb-3">${optionTags(MODEL_SCENARIOS)}</select>
                            <label class="model-label" for="${element}_period"><span>Year ${modelHelp("period")}</span></label>
                            <select id="${element}_period" class="form-select form-select-sm">${optionTags(MODEL_PERIODS)}</select>
                            <div class="model-switch-row mt-2">
                                <span>Compare side by side</span>
                                ${switchButton('data-compare="toggle" aria-label="Compare side by side"')}
                            </div>
                            <div data-field="compare-with" class="mt-2" hidden>
                                <label class="model-label" for="${element}_compare_with"><span>Compare with ${modelHelp("compareWith")}</span></label>
                                <select id="${element}_compare_with" class="form-select form-select-sm"></select>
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
    const compareWithSelect = document.getElementById(`${element}_compare_with`);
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

    const forecastKey = () => `${state.scenario}_${state.period}`;
    const keyLabel = (key) => {
        if (key === "current") return "Current conditions";
        const [scenario, period] = key.split("_");
        return `${MODEL_SCENARIOS[scenario].split(" (")[0]} · ${MODEL_PERIODS[period]}`;
    };
    const bandOf = (key) => {
        if (key === "current") return 1;
        const [scenario, period] = key.split("_");
        return 2 + Object.keys(MODEL_SCENARIOS).indexOf(scenario) * 2 + Object.keys(MODEL_PERIODS).indexOf(period);
    };
    const forecastKeys = () => Object.keys(MODEL_SCENARIOS).flatMap((scenario) => Object.keys(MODEL_PERIODS).map((period) => `${scenario}_${period}`))
        .filter((key) => state.model !== "sdm" || key in currentMethod().forecasts);
    const displayedKeys = () => comparing() ? [state.compareWith, forecastKey()] : [state.view === "forecast" ? forecastKey() : "current"];

    function canShowUncertainty() {
        if (state.model !== "sdm") return false;
        const method = currentMethod();
        return displayedKeys().every((key) => Boolean(key === "current" ? method.uncertainty : method.uncertaintyForecasts[key]));
    }

    const canShowExtrapolation = () => state.model === "sdm" && state.advanced && Boolean(shapeMax);
    const showExtrapolation = () => canShowExtrapolation() && state.extrapolation !== "none";
    const showUncertainty = () => state.uncertainty && canShowUncertainty() && !showExtrapolation();

    function tileUrl(key) {
        if (state.model === "thermal") {
            return modelTileUrl(layers.thermal, { bidx: bandOf(key), colormap: JSON.stringify({ 1: [...MODEL_THERMAL_RGB, 255] }), resampling: "nearest" });
        }
        const method = currentMethod();
        if (showExtrapolation()) {
            const bidx = bandOf(key);
            if (state.extrapolation === "shape") {
                return modelTileUrl(layers.shape, { bidx: bidx, rescale: `0,${shapeMax}`, colormap_name: "viridis", resampling: "nearest" });
            }
            const colormap = Object.fromEntries(MODEL_MESS_COLORS.map((rgb, index) => [index + 1, [...rgb, 255]]));
            return modelTileUrl(layers.mess, { bidx: bidx, colormap: JSON.stringify(colormap), resampling: "nearest" });
        }
        if (showUncertainty()) {
            const uncertaintyUrl = key === "current" ? method.uncertainty : method.uncertaintyForecasts[key];
            return modelTileUrl(uncertaintyUrl, { bidx: 1, rescale: `0,${MODEL_UNCERTAINTY_MAX}`, colormap_name: "oranges", resampling: "nearest" });
        }
        const cogUrl = key === "current" ? method.current : method.forecasts[key];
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
    const keyFor = (instance) => instance.role === "secondary" ? forecastKey() : (comparing() ? state.compareWith : displayedKeys()[0]);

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
            preserveDrawingBuffer: report,
            canvasContextAttributes: { preserveDrawingBuffer: report },
            scrollZoom: interactive,
            dragPan: interactive,
            style: {
                version: 8,
                sources: {
                    land_polygons: { type: "vector", tiles: ["https://tiles.obis.org/land_tiles/{z}/{x}/{y}.pbf"], maxzoom: 14 },
                    gebco_filtered: { type: "vector", tiles: ["https://tiles.obis.org/gebco_filtered_tiles/{z}/{x}/{y}.pbf"], maxzoom: 14 },
                    prediction: { type: "raster", tiles: [tileUrl(keyFor(instance))], tileSize: 256, maxzoom: 7 },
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
        map.getSource("prediction")?.setTiles([tileUrl(keyFor(instance))]);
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
                // a map that has not loaded its style yet takes the projection from its options
                if (secondary.map.isStyleLoaded()) secondary.map.setProjection({ type: event.newProjection });
            });
        } else if (active) {
            secondary.map.resize();
            secondary.map.jumpTo(cameraOf(primary.map));
        }
        layoutCompare();
    }

    primary = buildMap(`${element}_map`, "primary");
    if (options.onReady) primary.map.once("idle", options.onReady);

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

        if (comparing()) description += ` Drag the divider to compare with ${state.compareWith === "current" ? "current conditions" : keyLabel(state.compareWith)}.`;

        container.querySelector(".model-intro-text").textContent = MODEL_INTROS[state.model];
        const version = (layers.versions || {})[state.model];
        const versionElement = container.querySelector(".model-version");
        versionElement.hidden = !version;
        if (version) {
            versionElement.querySelector(".model-version-name").textContent = version.version;
            versionElement.querySelector("a").href = version.url;
        }
        const reviewChip = container.querySelector("[data-review-chip]");
        const reviewLevel = MODEL_REVIEW_LEVELS[layers.reviewLevel];
        reviewChip.hidden = !isSdm || !reviewLevel;
        if (reviewLevel) {
            reviewChip.className = `model-review-chip is-${layers.reviewLevel}`;
            reviewChip.innerHTML = `<i class="bi ${reviewLevel.icon}"></i> ${reviewLevel.label}`;
            reviewChip.title = reviewLevel.title;
        }
        document.querySelectorAll("[data-model-cite-type]").forEach((element) => {
            element.textContent = isSdm ? "Species distribution model" : "Thermal range";
        });
        document.querySelectorAll("[data-model-info]").forEach((element) => {
            element.hidden = element.dataset.modelInfo !== state.model;
        });
        panel.querySelector(".model-title").textContent = showExtrapolation() ? `Extrapolation (${state.extrapolation.toUpperCase()})` : showUncertainty() ? "Uncertainty" : isForecast ? "Forecast" : "Range";
        panel.querySelector(".model-description").textContent = description;
        container.querySelector(".model-compare-label-left").textContent = state.compareWith === "current" ? "Current" : keyLabel(state.compareWith);
        container.querySelector(".model-compare-label-right").textContent = keyLabel(forecastKey());
        const compareOptions = ["current", ...forecastKeys().filter((key) => key !== forecastKey())];
        if (!compareOptions.includes(state.compareWith)) state.compareWith = "current";
        compareWithSelect.innerHTML = compareOptions.map((key) => `<option value="${key}">${keyLabel(key)}</option>`).join("");
        compareWithSelect.value = state.compareWith;
        field("compare-with").hidden = !state.compare;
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

        container.querySelector("[data-report-link]").href = `/models/taxon/${filter.taxonid}/report?${modelStateToParams(state)}`;

        const settingsElement = panel.querySelector(".model-settings");
        settingsElement.hidden = !report;
        if (report) {
            const layer = showExtrapolation() ? `Extrapolation (${state.extrapolation.toUpperCase()})`
                : showUncertainty() ? "Uncertainty"
                : !isSdm ? "Thermal range"
                : { range: "Range", classes: "Range in four classes", continuous: "Continuous suitability" }[state.display];
            const usesThreshold = isSdm && !showUncertainty() && !showExtrapolation() && state.display !== "continuous";
            const recordsShown = [state.obisRecords && "OBIS records", state.trainingRecords && "Training records"].filter(Boolean);
            const settings = [
                ["Model", isSdm ? "Species distribution model" : "Thermal range"],
                isSdm && layers.methods.length > 1 ? ["Algorithm", currentMethod().label] : null,
                ["Layer", layer],
                usesThreshold ? ["Threshold", `${MODEL_THRESHOLDS[state.threshold].label} (${thresholdValue()} out of 100)`] : null,
                ["Mask", MODEL_MASKS[state.mask].label],
                ["Conditions", comparing() ? `${keyLabel(forecastKey())}, compared with ${state.compareWith === "current" ? "current conditions" : keyLabel(state.compareWith)}` : keyLabel(displayedKeys()[0])],
                ["Records shown", recordsShown.length ? recordsShown.join(", ") : "None"]
            ].filter(Boolean);
            settingsElement.innerHTML = settings.map(([name, value]) => `<div><dt>${name}</dt><dd>${value}</dd></div>`).join("");
        }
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
    compareWithSelect.addEventListener("change", () => {
        state.compareWith = compareWithSelect.value;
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
    updateCompare(); // when it starts in compare mode, as in a report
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

// options.top: instead of a menu, draw the curves of that many of the most important variables
async function renderResponseCurves(element, curvesUrl, importanceUrl, options = {}) {
    const container = document.getElementById(element);
    if (!curvesUrl || !importanceUrl) {
        container.innerHTML = "<p>No response curves available.</p>";
        return;
    }
    container.innerHTML = "<p>Loading...</p>";

    try {
        const [curves, importance] = await Promise.all([fetchParquet(curvesUrl), fetchParquet(importanceUrl)]);
        importance.sort((a, b) => b.mean - a.mean);

        const top = options.top ? importance.slice(0, options.top) : [];
        container.innerHTML = `
            ${top.length ? `<div class="row g-3">${top.map((row, index) => `
                <div class="col-6 model-curve-panel">
                    <div class="small fw-semibold">${modelVariableName(row.variable)}</div>
                    <div id="${element}_plot_${index}" style="height: 220px;"></div>
                </div>`).join("")}</div>` : `
            <select class="form-select form-select-sm" aria-label="Variable">
                ${importance.map((row) => `<option value="${row.variable}">${modelVariableName(row.variable)}</option>`).join("")}
            </select>
            <div id="${element}_plot" style="height: 300px;"></div>`}
            <p class="model-curve-note"><span class="model-curve-swatch"></span>Shaded region: outside the training data's observed range for this variable.</p>
        `;
        const select = container.querySelector("select");
        const mof = getComputedStyle(document.documentElement).getPropertyValue("--mof").trim();

        const plot = (variable, target = `${element}_plot`, height = 300) => {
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
                height: height,
                margin: { l: 50, r: 10, b: 40, t: 20, pad: 0 },
                xaxis: { fixedrange: true, zeroline: false },
                yaxis: { fixedrange: true, title: { text: "Response", standoff: 10 }, rangemode: "tozero", automargin: true }
            };
            Plotly.newPlot(target, data, layout, { responsive: true, displayModeBar: false });
        };

        if (top.length) {
            top.forEach((row, index) => plot(row.variable, `${element}_plot_${index}`, 220));
        } else {
            select.addEventListener("change", () => plot(select.value));
            plot(select.value);
        }
    } catch (error) {
        container.innerHTML = "<p>Error fetching response curves.</p>";
        console.error(error);
    }
}

// the page made to be printed as a PDF: it opens with what the person was looking at in the viewer
async function initModelReport(taxonId, layers) {
    const state = modelStateFromParams(new URLSearchParams(location.search), layers);
    const printButton = document.getElementById("report-print");
    let enabled = false;
    const enable = () => {
        if (enabled) return;
        enabled = true;
        printButton.disabled = false;
        printButton.textContent = "Generate PDF";
    };
    setTimeout(enable, 20000);

    document.querySelectorAll("[data-variable]").forEach((element) => {
        element.textContent = modelVariableName(element.dataset.variable);
    });

    const curves = renderResponseCurves("model-respcurves", layers.respcurves, layers.varimportance, { top: 4 });
    renderModelMetrics("model-metrics", layers.cvmetrics).then(() => {
        if (state.advanced) document.dispatchEvent(new CustomEvent("model-advanced-change", { detail: { advanced: true } }));
    });
    if (layers.thermal) renderThermalInfo("model-thermlimits", "model-thermdensity", layers.thermmetrics);

    const mapReady = new Promise((resolve) => {
        renderModelViewer("model-viewer", { taxonid: taxonId }, layers, { report: true, state: state, onReady: resolve });
    });
    await Promise.all([mapReady, curves]);
    enable();
}
