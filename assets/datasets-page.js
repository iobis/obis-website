// /data/datasets: keyword search, filters, and cards that load as the visitor
// scrolls. The search and the filters are two plain GET forms: every view has its
// own URL that can be shared, and using one form clears the other, as the API
// cannot combine a keyword with filters.
//
// The API has three lists:
// - /dataset/search2: keyword search, ignores filters
// - /dataset: accepts filters, always puts the largest first
// - /dataset/published: sorted by publication date, ignores filters, incomplete
// Without keyword or filters, the page goes through /dataset/published, then
// through /dataset for the datasets that were not in the first list.
(function () {
  const API = "https://api.obis.org";
  const PAGE_SIZE = 24;
  const AREA_GROUPS = [
    ["obis", "Countries and territories"],
    ["abnj", "High seas (ABNJ)"],
    ["iho", "Seas and oceans"],
    ["lme", "Large marine ecosystems"]
  ];

  const form = document.getElementById("dataset-filters");
  const status = document.getElementById("datasets-status");
  const cards = document.getElementById("datasets");
  const more = document.getElementById("datasets-more");
  const params = new URLSearchParams(location.search);

  const keyword = (params.get("q") || "").trim();
  const query = keyword ? new URLSearchParams({ q: keyword }) : apiFilters();
  const browsing = query.toString() === "";
  const lists = browsing ? ["dataset/published", "dataset"] : [keyword ? "dataset/search2" : "dataset"];
  const shown = new Set();
  let skip = 0;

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
    restoreFields([form.nodeid, form.areaid]);
  }

  // Show the search or the filters of the URL in the forms
  function restoreFields(fields) {
    fields.forEach(field => {
      if (params.has(field.name)) field.value = params.get(field.name);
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

  function summary(total) {
    const matching = keyword ? ` matching “${keyword}”` : "";
    if (!total) return `No datasets found${matching}.`;
    const order = keyword ? "most relevant first" : "largest first";
    return `${total.toLocaleString("en-US")} dataset${total === 1 ? "" : "s"}${matching}, ${order}`;
  }

  async function loadMore() {
    observer.unobserve(more);
    try {
      query.set("size", PAGE_SIZE);
      query.set("skip", skip);
      const data = await getJSON(`${lists[0]}?${query}`);
      const datasets = data.results.filter(dataset => !shown.has(dataset.id));
      datasets.forEach(dataset => shown.add(dataset.id));
      appendDatasetCards(cards, datasets, true);

      if (!browsing) {
        status.textContent = summary(data.total);
        status.hidden = false;
      }

      skip += PAGE_SIZE;
      // The total of /dataset/published is only the size of the page
      if (lists[0] === "dataset/published" ? data.results.length < PAGE_SIZE : skip >= data.total) {
        lists.shift();
        skip = 0;
      }
      more.hidden = !lists.length;
      // Observing again loads the next datasets straight away if there is still room
      if (lists.length) observer.observe(more);
    } catch (error) {
      console.error("Error loading datasets:", error);
      more.textContent = "The datasets could not be loaded. Please try again later.";
    }
  }

  const observer = new IntersectionObserver(
    entries => entries.some(entry => entry.isIntersecting) && loadMore(),
    { rootMargin: "600px" }
  );

  // Leave empty filters out of the URL
  form.addEventListener("formdata", event => {
    [...event.formData].forEach(([name, value]) => {
      if (!value) event.formData.delete(name);
    });
  });

  restoreFields(document.querySelectorAll("form [name]"));
  loadFilters().catch(error => console.error("Error loading filters:", error));
  observer.observe(more);
})();
