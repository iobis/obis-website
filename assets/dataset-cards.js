// Dataset cards, shared by the home page (Recent datasets) and /data/datasets.
// The detailed cards of /data/datasets also show the records and downloads.

function htmlToText(html) {
  return new DOMParser().parseFromString(html || "", "text/html").body.textContent;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// In UTC, so that the day is the same for all visitors
function formatDate(isoString) {
  return new Date(isoString).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC"
  });
}

// "1,234 records · 56 downloads". The records are the submitted occurrences, as on
// the dataset pages: only some API lists have the "records" field (accepted only).
function datasetUsage(dataset) {
  const downloads = (dataset.downloads || []).reduce((sum, year) => sum + year.downloads, 0);
  const count = (n, unit) => `${n.toLocaleString("en-US")} ${unit}${n === 1 ? "" : "s"}`;
  const records = dataset.metadata_only ? "Metadata only" : count(dataset.statistics?.Occurrence || 0, "record");
  return `${records} · ${count(downloads, "download")}`;
}

function datasetCard(dataset, detailed) {
  const published = dataset.published ? formatDate(dataset.published) : "";
  const details = detailed
    ? datasetUsage(dataset) + (published && `<br>Published on ${published}`)
    : published;
  const url = `/dataset/${dataset.id}`;
  const badges = (dataset.nodes || [])
    .map(node => `<a href="/node/${node.id}"><span class="badge tag">${escapeHtml(node.name)}</span></a>`)
    .join(" ");

  return `
    <div class="col">
      <div class="card dataset-card${detailed ? " dataset-card-detailed" : ""} h-100 border-0">
        <div class="card-body d-flex flex-column">
          <h5 class="card-title"><a href="${url}">${escapeHtml(htmlToText(dataset.title) || "Untitled dataset")}</a></h5>
          <p class="card-text">${details}</p>
          ${badges ? `<p>${badges}</p>` : ""}
          <a href="${url}" class="text-reset text-decoration-none">
            <p class="card-text dataset-card-abstract">${escapeHtml(htmlToText(dataset.abstract))}</p>
          </a>
          <div class="dataset-card-more">
            <a href="${url}" class="usecase-read-more"><strong>Read more ›</strong></a>
          </div>
        </div>
      </div>
    </div>`;
}

function appendDatasetCards(container, datasets, detailed = false) {
  container.insertAdjacentHTML("beforeend", datasets.map(dataset => datasetCard(dataset, detailed)).join(""));
}
