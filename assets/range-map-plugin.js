// Species range map: the potential range from the MPA Europe ensemble model, shown where
// suitability is at or above the P10 threshold. Needs maplibre-gl.js loaded before use.
// Usage: renderRangeMap("range-map") or renderRangeMap("range-map", { species: [{ id, name, common }], recordToggles: false })

// default for the "OBIS records" and "Training records" switches next to the legend; the recordToggles option overrides it
const RANGE_MAP_RECORD_TOGGLES = true;

const RANGE_MAP_STAC_URL = "https://obis-maps.s3.us-east-1.amazonaws.com/sdm/stac/species-catalog/species-mpaeu/species-mpaeu-collection/taxonid={id}/taxonid={id}.json";
const RANGE_MAP_TITILER_URL = "https://titiler.geo.obis.org";
const RANGE_MAP_MODEL_URL = "https://iobis.github.io/mpaeu_map_plat_static/taxon/{id}"; // to become the models page on this website
const RANGE_MAP_OCEAN_RGB = [219, 219, 220];
const RANGE_MAP_FIT_REGION_BAND = 3;
const RANGE_MAP_COLORS = [[158, 202, 225], [49, 130, 189], [8, 48, 107]]; // light to dark blue, low to high suitability
const RANGE_MAP_MAX_STEPS = 8;
const RANGE_MAP_OBIS_RECORDS_COLOR = "#BA487F";
const RANGE_MAP_TRAINING_RECORDS_COLOR = "#212529";

const RANGE_MAP_SPECIES = [
    { id: 151324, name: "Sebastes norvegicus", common: "golden redfish"},
    { id: 140480, name: "Mytilus edulis", common: "blue mussel" },
    // { id: 126436, name: "Gadus morhua", common: "Atlantic cod" },
    { id: 126417, name: "Clupea harengus", common: "Atlantic herring" },
    // { id: 127186, name: "Salmo salar", common: "Atlantic salmon" },
    // { id: 126822, name: "Trachurus trachurus", common: "Atlantic horse mackerel" },
    { id: 127160, name: "Solea solea", common: "common sole" },
    // { id: 105814, name: "Scyliorhinus canicula", common: "small-spotted catshark" },
    // { id: 126983, name: "Mugil cephalus", common: "flathead grey mullet" },
    { id: 137094, name: "Delphinus delphis", common: "common dolphin" },
    // { id: 107381, name: "Carcinus maenas", common: "European green crab" }
];

async function fetchRangeMapLayers(taxonId) {
    const response = await fetch(RANGE_MAP_STAC_URL.replaceAll("{id}", taxonId));
    if (response.status === 404 || response.status === 403) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    const assets = (await response.json()).assets;
    const prediction = assets["method=ensemble_scen=current_what=prediction"];
    const mask = assets["what=mask"];
    const thresholds = assets["what=thresholds"];
    const fitocc = assets["what=fitocc"];
    if (!prediction || !mask || !thresholds) {
        return null;
    }
    return { prediction: prediction.href, mask: mask.href, thresholds: thresholds.href, fitocc: fitocc ? fitocc.href : null };
}

async function fetchRangeMapParquet(url) {
    const { parquetReadObjects } = await import("https://cdn.jsdelivr.net/npm/hyparquet@1.34.3/+esm");
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`HTTP error ${response.status}`);
    }
    return await parquetReadObjects({ file: await response.arrayBuffer() });
}

async function fetchRangeMapThreshold(url) {
    const rows = await fetchRangeMapParquet(url);
    return Math.round(rows.find((row) => row.model === "ensemble").p10 * 100);
}

async function fetchRangeMapTrainingRecords(url) {
    const rows = await fetchRangeMapParquet(url);
    return {
        type: "FeatureCollection",
        features: rows.map((row) => ({
            type: "Feature",
            geometry: { type: "Point", coordinates: [row.decimalLongitude, row.decimalLatitude] }
        }))
    };
}

function rangeMapOccurrenceTileUrl(taxonId) {
    return `https://api.obis.org/occurrence/tile/{x}/{y}/{z}.mvt?taxonid=${taxonId}&tiletype=point&cellspertile=256`;
}

function rangeMapTileUrl(cogUrl, params) {
    const query = new URLSearchParams(Object.assign({ url: cogUrl }, params));
    return `${RANGE_MAP_TITILER_URL}/cog/tiles/WebMercatorQuad/{z}/{x}/{y}?${query.toString()}`;
}

function rangeMapColor(position) {
    const scaled = position * (RANGE_MAP_COLORS.length - 1);
    const index = Math.min(Math.floor(scaled), RANGE_MAP_COLORS.length - 2);
    const share = scaled - index;
    return RANGE_MAP_COLORS[index].map((value, i) => Math.round(value + (RANGE_MAP_COLORS[index + 1][i] - value) * share));
}

// titiler renders values outside the colormap intervals as transparent, which hides everything below the threshold
function rangeMapPredictionUrl(cogUrl, threshold) {
    const values = 101 - threshold;
    const steps = Math.min(RANGE_MAP_MAX_STEPS, values);
    const colormap = Array.from({ length: steps }, (_, i) => {
        const from = threshold + Math.floor(i * values / steps);
        const to = i === steps - 1 ? 101 : threshold + Math.floor((i + 1) * values / steps);
        return [[from, to], [...rangeMapColor(steps === 1 ? 1 : i / (steps - 1)), 255]];
    });
    return rangeMapTileUrl(cogUrl, { bidx: 1, colormap: JSON.stringify(colormap), resampling: "nearest" });
}

function rangeMapMaskUrl(cogUrl) {
    return rangeMapTileUrl(cogUrl, {
        bidx: RANGE_MAP_FIT_REGION_BAND,
        colormap: JSON.stringify({ 0: [...RANGE_MAP_OCEAN_RGB, 255] }),
        resampling: "nearest"
    });
}

function renderRangeMap(elementId, options = {}) {
    const container = document.getElementById(elementId);
    if (!container) return;

    const species = options.species || RANGE_MAP_SPECIES;
    const recordToggles = options.recordToggles ?? RANGE_MAP_RECORD_TOGGLES;
    const uniqueId = "range_" + Math.random().toString(36).substr(2, 9);
    const rgb = (color) => `rgb(${color.join(",")})`;
    const recordSwitch = (key, label, color) => `
                <div class="form-check form-switch mb-0">
                    <input class="form-check-input" type="checkbox" role="switch" id="${uniqueId}_${key}">
                    <label class="form-check-label" for="${uniqueId}_${key}"><span style="display: inline-block; width: 10px; height: 10px; border-radius: 50%; background: ${color}; border: 1px solid #fff; box-shadow: 0 0 0 1px #adb5bd;"></span> ${label}</label>
                </div>`;

    container.innerHTML = `
        <div class="product-controls">
            <div>
                <label for="${uniqueId}_species" class="form-label">Species</label>
                <select id="${uniqueId}_species" class="form-select form-select-sm"></select>
            </div>
        </div>
        <div style="position: relative;">
            <div id="${uniqueId}_map" role="img" aria-label="Map of the predicted range of the selected species" style="height: 440px; width: 100%; border-radius: 6px; border: 1px solid #dee2e6;"></div>
            <div id="${uniqueId}_message" style="display: none; position: absolute; inset: 0; align-items: center; justify-content: center; background: rgba(255, 255, 255, 0.85); border-radius: 6px; z-index: 3;"></div>
        </div>
        <div class="product-legend" aria-label="Legend: habitat suitability">
            <span>Habitat suitability:</span>
            Low
            <span style="display: inline-block; width: 120px; height: 12px; background: linear-gradient(to right, ${RANGE_MAP_COLORS.map(rgb).join(", ")});"></span>
            High
            ${recordToggles ? `<div class="ms-auto d-flex flex-wrap gap-3">${recordSwitch("obis", "OBIS records", RANGE_MAP_OBIS_RECORDS_COLOR)}${recordSwitch("training", "Training records", RANGE_MAP_TRAINING_RECORDS_COLOR)}</div>` : ""}
        </div>
        <p class="product-caption">
            <strong>OBIS Species Distribution Models:</strong> Potential range of <em id="${uniqueId}_name"></em>, estimated by an ensemble of species distribution models from the MPA Europe project, which relate where the species has been recorded to environmental conditions. Predictions are limited to the region used to fit the model. Suitable conditions do not mean the species occurs everywhere within the range. <a id="${uniqueId}_link" href="#">Show the model for this species ›</a>
        </p>`;

    const select = document.getElementById(`${uniqueId}_species`);
    species.forEach((s) => select.add(new Option(`${s.name} (${s.common})`, s.id)));

    const messageElement = document.getElementById(`${uniqueId}_message`);
    const showMessage = (text) => {
        messageElement.textContent = text || "";
        messageElement.style.display = text ? "flex" : "none";
    };

    const map = new maplibregl.Map({
        container: `${uniqueId}_map`,
        style: {
            version: 8,
            sources: {
                land_polygons: { type: "vector", tiles: ["https://tiles.obis.org/land_tiles/{z}/{x}/{y}.pbf"], maxzoom: 14 }
            },
            layers: [
                { id: "background", type: "background", paint: { "background-color": rgb(RANGE_MAP_OCEAN_RGB) } },
                { id: "land_polygons", type: "fill", source: "land_polygons", "source-layer": "land", paint: { "fill-color": "#fcfcfd", "fill-outline-color": "#6c757d" } }
            ]
        },
        bounds: [[-180, -70], [180, 80]],
        renderWorldCopies: false,
        attributionControl: false,
        cooperativeGestures: true
    });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-left");
    map.addControl(new maplibregl.FullscreenControl(), "top-right");
    map.addControl(new maplibregl.ScaleControl(), "bottom-left");

    const loaded = new Promise((resolve) => map.on("load", resolve));

    // raster layers sit under the land, and the mask over the prediction hides it outside the fit region
    function setRaster(id, url) {
        if (!map.getSource(id)) {
            map.addSource(id, { type: "raster", tiles: [url], tileSize: 256, maxzoom: 7 });
            map.addLayer({ id: id, type: "raster", source: id, paint: { "raster-resampling": "nearest" } }, "land_polygons");
        } else {
            map.getSource(id).setTiles([url]);
        }
        map.setLayoutProperty(id, "visibility", "visible");
    }

    function hideRasters() {
        ["prediction", "mask"].forEach((id) => map.getLayer(id) && map.setLayoutProperty(id, "visibility", "none"));
    }
    const layersCache = {};
    const trainingCache = {};
    const records = { obis: false, training: false };
    let currentTaxon = null;
    let currentRequest = 0;

    async function syncRecords() {
        if (!recordToggles) return;
        const taxonId = currentTaxon;
        let layers;
        try {
            layers = await layersCache[taxonId];
        } catch (error) {
            return; // show() reports the failure
        }
        await loaded;
        if (taxonId !== currentTaxon) return;

        if (!map.getSource("obis-records")) {
            map.addSource("obis-records", { type: "vector", tiles: [rangeMapOccurrenceTileUrl(taxonId)] });
            map.addLayer({
                id: "obis-records",
                type: "circle",
                source: "obis-records",
                "source-layer": "grid",
                paint: { "circle-radius": 3.5, "circle-color": RANGE_MAP_OBIS_RECORDS_COLOR, "circle-opacity": 0.6, "circle-stroke-color": "#ffffff", "circle-stroke-width": 1, "circle-stroke-opacity": 0.9 }
            });
        } else {
            map.getSource("obis-records").setTiles([rangeMapOccurrenceTileUrl(taxonId)]);
        }
        map.setLayoutProperty("obis-records", "visibility", records.obis ? "visible" : "none");

        const trainingSwitch = document.getElementById(`${uniqueId}_training`);
        trainingSwitch.disabled = !layers || !layers.fitocc;
        trainingSwitch.title = trainingSwitch.disabled ? "Training records are not available for this species" : "";
        if (!map.getSource("training-records")) {
            map.addSource("training-records", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
            map.addLayer({
                id: "training-records",
                type: "circle",
                source: "training-records",
                paint: { "circle-radius": 3, "circle-color": RANGE_MAP_TRAINING_RECORDS_COLOR, "circle-stroke-color": "#ffffff", "circle-stroke-width": 0.5 }
            });
        }
        // hidden until the points of this species are in, so those of the previous one do not linger
        map.setLayoutProperty("training-records", "visibility", "none");
        if (records.training && !trainingSwitch.disabled) {
            try {
                if (!trainingCache[taxonId]) {
                    trainingCache[taxonId] = fetchRangeMapTrainingRecords(layers.fitocc);
                }
                const data = await trainingCache[taxonId];
                if (taxonId === currentTaxon && records.training) {
                    map.getSource("training-records").setData(data);
                    map.setLayoutProperty("training-records", "visibility", "visible");
                }
            } catch (error) {
                delete trainingCache[taxonId];
                map.setLayoutProperty("training-records", "visibility", "none");
                trainingSwitch.title = "Training records could not be loaded";
                console.error(error);
            }
        }
    }

    async function show(taxonId) {
        const request = ++currentRequest;
        currentTaxon = taxonId;
        const selected = species.find((s) => s.id == taxonId);
        document.getElementById(`${uniqueId}_name`).textContent = `${selected.name} (${selected.common})`;
        document.getElementById(`${uniqueId}_link`).href = RANGE_MAP_MODEL_URL.replaceAll("{id}", selected.id);
        showMessage("Loading model...");
        try {
            if (!layersCache[taxonId]) {
                layersCache[taxonId] = fetchRangeMapLayers(taxonId).then(async (layers) => {
                    if (!layers) return null;
                    return Object.assign(layers, { threshold: await fetchRangeMapThreshold(layers.thresholds) });
                });
            }
            const layers = await layersCache[taxonId];
            await loaded;
            if (request !== currentRequest) return;
            if (!layers) {
                hideRasters();
                showMessage("No range model is available for this species.");
                return;
            }
            setRaster("prediction", rangeMapPredictionUrl(layers.prediction, layers.threshold));
            setRaster("mask", rangeMapMaskUrl(layers.mask));
            showMessage("");
            syncRecords();
        } catch (error) {
            delete layersCache[taxonId];
            if (request !== currentRequest) return;
            showMessage("The model could not be loaded right now. This is usually temporary.");
            console.error(error);
        }
    }

    if (recordToggles) {
        ["obis", "training"].forEach((key) => {
            document.getElementById(`${uniqueId}_${key}`).addEventListener("change", (event) => {
                records[key] = event.target.checked;
                if (currentTaxon !== null) syncRecords();
            });
        });
    }

    select.addEventListener("change", () => show(select.value));
    show(select.value);
    return map;
}
