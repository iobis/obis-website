// /data/datasets: filters, cards and pagination. The filters are a plain GET
// form, so every view has its own URL that can be shared or bookmarked.
//
// The API has two lists: /dataset/published is sorted by publication date but
// ignores filters; /dataset accepts filters but always puts the largest first.
(async function () {
  const API = "https://api.obis.org";
  const PAGE_SIZE = 12;
  const AREA_GROUPS = [
    ["obis", "Countries and territories"],
    ["abnj", "High seas (ABNJ)"],
    ["iho", "Seas and oceans"],
    ["lme", "Large marine ecosystems"]
  ];

  const form = document.getElementById("dataset-filters");
  const status = document.getElementById("datasets-status");
  const cards = document.getElementById("datasets");
  const pagination = document.getElementById("datasets-pagination");
  const params = new URLSearchParams(location.search);
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);

  async function getJSON(path) {
    const response = await fetch(`${API}/${path}`);
    if (!response.ok) throw new Error(`${path}: ${response.status}`);
    return response.json();
  }

  function addOptions(parent, items) {
    items
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(item => parent.append(new Option(item.name, item.id)));
  }

  async function loadFilters() {
    const [nodes, areas] = await Promise.all([getJSON("node"), getJSON("area")]);
    addOptions(form.nodeid, nodes.results);
    AREA_GROUPS.forEach(([type, label]) => {
      const group = document.createElement("optgroup");
      group.label = label;
      addOptions(group, areas.results.filter(area => area.type === type));
      form.areaid.append(group);
    });
    restoreFilters();
  }

  function restoreFilters() {
    [...form.elements].forEach(field => {
      if (field.name && params.has(field.name)) field.value = params.get(field.name);
    });
  }

  function apiFilters() {
    const filters = new URLSearchParams();
    ["nodeid", "areaid", "tags"].forEach(name => {
      if (params.get(name)) filters.set(name, params.get(name));
    });
    if (params.get("from")) filters.set("startdate", `${params.get("from")}-01-01`);
    if (params.get("to")) filters.set("enddate", `${params.get("to")}-12-31`);
    return filters;
  }

  function pageLink(number, label) {
    const target = new URLSearchParams(params);
    target.set("page", number);
    return `<a class="usecase-read-more" href="?${escapeHtml(target.toString())}"><strong>${label}</strong></a>`;
  }

  async function loadDatasets() {
    const query = apiFilters();
    const filtered = query.toString() !== "";
    query.set("size", PAGE_SIZE);
    query.set("skip", (page - 1) * PAGE_SIZE);
    const data = await getJSON(`${filtered ? "dataset" : "dataset/published"}?${query}`);

    renderDatasetCards(cards, data.results, { showUsage: true });
    if (!data.results.length) {
      status.textContent = "No datasets found.";
    } else if (filtered) {
      status.textContent = `${data.total.toLocaleString("en-US")} dataset${data.total === 1 ? "" : "s"}, largest first`;
    } else {
      status.textContent = "Most recently published datasets";
    }

    const hasNext = filtered ? page * PAGE_SIZE < data.total : data.results.length === PAGE_SIZE;
    pagination.innerHTML = [
      page > 1 ? pageLink(page - 1, "‹ Previous") : "",
      page > 1 || hasNext ? `<span>Page ${page}${filtered ? ` of ${Math.ceil(data.total / PAGE_SIZE)}` : ""}</span>` : "",
      hasNext ? pageLink(page + 1, "Next ›") : ""
    ].join("");
  }

  // Leave empty filters out of the URL
  form.addEventListener("formdata", event => {
    [...event.formData].forEach(([name, value]) => {
      if (!value) event.formData.delete(name);
    });
  });

  restoreFilters();
  loadFilters().catch(error => console.error("Error loading filters:", error));
  loadDatasets().catch(error => {
    console.error("Error loading datasets:", error);
    status.textContent = "The datasets could not be loaded. Please try again later.";
  });
})();
