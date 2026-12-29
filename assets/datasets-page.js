// /data/datasets: filters, and cards that load as the visitor scrolls. The filters
// are a plain GET form, so every view has its own URL that can be shared.
//
// The API has two lists: /dataset/published is sorted by publication date but
// ignores filters and is incomplete; /dataset accepts filters but always puts the
// largest first. Without filters, the page goes through the first list, then
// through the second for the datasets that were not in the first.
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

  const query = apiFilters();
  const filtered = query.toString() !== "";
  const lists = filtered ? ["dataset"] : ["dataset/published", "dataset"];
  const shown = new Set();
  let skip = 0;

  async function loadMore() {
    observer.unobserve(more);
    try {
      query.set("size", PAGE_SIZE);
      query.set("skip", skip);
      const data = await getJSON(`${lists[0]}?${query}`);
      const datasets = data.results.filter(dataset => !shown.has(dataset.id));
      datasets.forEach(dataset => shown.add(dataset.id));
      appendDatasetCards(cards, datasets, { showUsage: true });

      if (filtered) {
        status.textContent = data.total
          ? `${data.total.toLocaleString("en-US")} dataset${data.total === 1 ? "" : "s"}, largest first`
          : "No datasets found.";
      }

      skip += PAGE_SIZE;
      if (data.results.length < PAGE_SIZE) {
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

  restoreFilters();
  loadFilters().catch(error => console.error("Error loading filters:", error));
  observer.observe(more);
})();
