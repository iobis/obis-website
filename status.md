---
layout: portal
title: "System status"
permalink: /status/
---

<section class="section-dense">
  <div class="container">
    <h1 class="mb-4">System status</h1>

    <div id="status-error" class="alert alert-danger d-none" role="alert"></div>

    <div class="mb-4">
      <h2 class="h4 mb-3">Queued tasks <span id="status-queue-count"></span></h2>
      <div id="status-queue">
        <p class="text-muted mb-0">Loading queued tasks…</p>
      </div>
    </div>

    <div class="mb-4">
      <h2 class="h4 mb-3">Recently published datasets</h2>
      <div id="status-datasets">
        <p class="text-muted mb-0">Loading datasets…</p>
      </div>
    </div>

    <div class="mb-4">
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <h2 class="h4 mb-0">Feeds</h2>
        <span id="status-feed-summary" class="d-inline-flex flex-wrap gap-1"></span>
      </div>
      <div id="status-feeds">
        <p class="text-muted mb-0">Loading feeds…</p>
      </div>
    </div>
  </div>
</section>

<script>
document.addEventListener("DOMContentLoaded", function () {
  const apiUrl = "https://api.obis.org/status";

  const errorEl = document.getElementById("status-error");
  const queueEl = document.getElementById("status-queue");
  const queueCountEl = document.getElementById("status-queue-count");
  const feedsEl = document.getElementById("status-feeds");
  const feedSummaryEl = document.getElementById("status-feed-summary");
  const datasetsEl = document.getElementById("status-datasets");

  function showError(message) {
    if (!errorEl) return;
    errorEl.textContent = message;
    errorEl.classList.remove("d-none");
  }

  function disposePopovers(root) {
    if (!root || typeof bootstrap === "undefined" || typeof bootstrap.Popover !== "function") return;
    root.querySelectorAll('[data-bs-toggle="popover"]').forEach((el) => {
      const instance = bootstrap.Popover.getInstance(el);
      if (instance) instance.dispose();
    });
  }

  function initPopovers(root) {
    if (!root || typeof bootstrap === "undefined" || typeof bootstrap.Popover !== "function") {
      console.error("Bootstrap Popover is not available");
      return;
    }
    root.querySelectorAll('[data-bs-toggle="popover"]').forEach((el) => {
      const popover = new bootstrap.Popover(el, {
        trigger: "manual",
        animation: false,
        container: "body",
        placement: el.getAttribute("data-bs-placement") || "top"
      });
      const tipOf = () => {
        const tipId = el.getAttribute("aria-describedby");
        return tipId ? document.getElementById(tipId) : null;
      };
      const isWithin = (node) => {
        if (!node) return false;
        const tip = tipOf();
        return node === el || el.contains(node) || (tip && (node === tip || tip.contains(node)));
      };
      el.addEventListener("mouseenter", () => {
        root.querySelectorAll('[data-bs-toggle="popover"]').forEach((other) => {
          if (other === el) return;
          const instance = bootstrap.Popover.getInstance(other);
          if (instance) instance.hide();
        });
        popover.show();
        const tip = tipOf();
        if (tip && !tip.dataset.boundLeave) {
          tip.dataset.boundLeave = "1";
          tip.addEventListener("mouseleave", (event) => {
            if (!isWithin(event.relatedTarget)) popover.hide();
          });
        }
      });
      el.addEventListener("mouseleave", (event) => {
        if (!isWithin(event.relatedTarget)) popover.hide();
      });
    });
  }

  function escapeText(text) {
    const div = document.createElement("div");
    div.textContent = text == null ? "" : String(text);
    return div.innerHTML;
  }

  function escapeAttr(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function timeAgo(value) {
    if (!value) return "";
    const date = new Date(value);
    if (isNaN(date)) return escapeText(value);
    const seconds = Math.max(0, (Date.now() - date) / 1000);
    const [unit, size] = [["day", 86400], ["hour", 3600], ["minute", 60]]
      .find(([, s]) => seconds >= s) || ["second", 1];
    const text = new Intl.RelativeTimeFormat("en").format(-Math.floor(seconds / size), unit);
    const exact = date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "long" });
    return `<time datetime="${escapeAttr(value)}" title="${escapeAttr(exact)}">${text}</time>`;
  }

  function formatSize(value) {
    const n = Number(value);
    if (!Number.isFinite(n) || n < 0) return "";
    return String(n);
  }

  function renderQueue(queue) {
    disposePopovers(queueEl);
    const count = queue ? queue.length : 0;
    if (queueCountEl) {
      queueCountEl.textContent = "(" + count + ")";
    }

    if (!queue || queue.length === 0) {
      queueEl.innerHTML = '<p class="text-muted mb-0">No queued tasks.</p>';
      return;
    }

    const rows = queue.map(task => {
      const payload = task.payload || {};
      const datasetId = payload.dataset_id || "";
      const sizeText = payload.size != null ? formatSize(payload.size) : "";

      let queryBadge = "";
      if (payload.query) {
        const queryText = escapeAttr(JSON.stringify(payload.query));
        queryBadge = `<span class="badge rounded-pill bg-info-subtle text-info-emphasis border border-info-subtle" data-bs-toggle="popover" data-bs-placement="top" data-bs-content="${queryText}">View</span>`;
      }

      return `
        <tr>
          <td>${escapeText(task.id)}</td>
          <td>${escapeText(task.queue)}</td>
          <td>${escapeText(task.priority)}</td>
          <td>${queryBadge}</td>
          <td>${escapeText(datasetId)}</td>
          <td style="white-space: nowrap; text-align: right;">${escapeText(sizeText)}</td>
          <td style="white-space: nowrap;">${timeAgo(task.created_at)}</td>
          <td style="white-space: nowrap;">${timeAgo(task.locked_at)}</td>
        </tr>
      `;
    }).join("");

    queueEl.innerHTML = `
      <div class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Queue</th>
              <th scope="col">Priority</th>
              <th scope="col">Query</th>
              <th scope="col">Dataset ID</th>
              <th scope="col" style="white-space: nowrap; text-align: right;">Size</th>
              <th scope="col" style="white-space: nowrap;">Created</th>
              <th scope="col" style="white-space: nowrap;">Started</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
    initPopovers(queueEl);
  }

  function feedState(feed) {
    if (!feed.active) return "disabled";
    if (feed.error_message) return "offline";
    return "online";
  }

  function renderFeeds(feeds) {
    disposePopovers(feedsEl);
    const counts = { online: 0, offline: 0, disabled: 0 };
    feeds.forEach(feed => {
      counts[feedState(feed)] += 1;
    });

    if (feedSummaryEl) {
      feedSummaryEl.innerHTML = [
        ["online", counts.online, "bg-success-subtle text-success-emphasis border-success-subtle"],
        ["offline", counts.offline, "bg-danger-subtle text-danger-emphasis border-danger-subtle"],
        ["disabled", counts.disabled, "bg-secondary-subtle text-secondary-emphasis border-secondary-subtle"]
      ].map(([label, count, cls]) =>
        `<span class="badge rounded-pill border ${cls}">${count} ${label}</span>`
      ).join("");
    }

    if (!feeds.length) {
      feedsEl.innerHTML = '<p class="text-muted mb-0">No feeds.</p>';
      return;
    }

    const rank = { offline: 0, disabled: 1, online: 2 };
    const ordered = feeds.map((feed, index) => ({ feed, index })).sort((a, b) => {
      const byState = rank[feedState(a.feed)] - rank[feedState(b.feed)];
      return byState || a.index - b.index;
    }).map(item => item.feed);

    const rows = ordered.map(feed => {
      const state = feedState(feed);
      let statusBadge;
      if (state === "disabled") {
        statusBadge = '<span class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle">Disabled</span>';
      } else if (state === "offline") {
        const errorText = feed.error_message ? escapeAttr(feed.error_message) : "No error message available";
        statusBadge = `<span class="badge rounded-pill bg-danger-subtle text-danger-emphasis border border-danger-subtle" data-bs-toggle="popover" data-bs-placement="top" data-bs-content="${errorText}">Offline</span>`;
      } else {
        statusBadge = '<span class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">Online</span>';
      }

      const urlCell = feed.url
        ? `<div class="text-truncate" style="max-width: 36rem;"><a href="${escapeAttr(feed.url)}" title="${escapeAttr(feed.url)}" target="_blank" rel="noopener">${escapeText(feed.url)}</a></div>`
        : '<span class="text-muted">No URL</span>';

      return `
        <tr>
          <td style="white-space: nowrap;">${statusBadge}</td>
          <td style="white-space: nowrap;">${escapeText(feed.node_name)}</td>
          <td>${urlCell}</td>
        </tr>
      `;
    }).join("");

    feedsEl.innerHTML = `
      <div class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Node</th>
              <th scope="col">URL</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
    initPopovers(feedsEl);
  }

  function renderDatasets(datasets) {
    if (!datasets || datasets.length === 0) {
      datasetsEl.innerHTML = '<p class="mb-0">No recent datasets found.</p>';
      return;
    }

    const sorted = datasets.slice().sort((a, b) => {
      const pa = a.published ? Date.parse(a.published) : 0;
      const pb = b.published ? Date.parse(b.published) : 0;
      return pb - pa;
    });

    const rows = sorted.map(d => {
      const hasTitle = !!d.dataset_title;
      const linkLabel = hasTitle ? d.dataset_title : d.id;
      const titleCell = d.id
        ? `<a href="https://obis.org/dataset/${encodeURIComponent(d.id)}" target="_blank" rel="noopener">${escapeText(linkLabel)}</a>`
        : escapeText(linkLabel);

      const nodes = Array.isArray(d.nodes) ? d.nodes : [];
      const nodesCell = nodes.length
        ? escapeText(nodes.join(", "))
        : '<span></span>';

      return `
        <tr>
          <td style="white-space: nowrap;">${timeAgo(d.published)}</td>
          <td style="white-space: nowrap;">${nodesCell}</td>
          <td>${titleCell}</td>
        </tr>
      `;
    }).join("");

    datasetsEl.innerHTML = `
      <div class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th scope="col" style="white-space: nowrap;">Published</th>
              <th scope="col" style="white-space: nowrap;">Nodes</th>
              <th scope="col">Title</th>
            </tr>
          </thead>
          <tbody>
            ${rows}
          </tbody>
        </table>
      </div>
    `;
  }

  function loadStatus() {
    fetch(apiUrl)
      .then(response => {
        if (!response.ok) {
          throw new Error("Request failed with status " + response.status);
        }
        return response.json();
      })
      .then(data => {
        renderQueue(data.queue || []);
        renderFeeds(data.feeds || []);
        renderDatasets(data.datasets || []);
      })
      .catch(error => {
        console.error("Failed to load status:", error);
        showError("Unable to fetch OBIS status at this time.");
        queueEl.innerHTML = '<p class="mb-0">No data.</p>';
        feedsEl.innerHTML = '<p class="mb-0">No data.</p>';
        datasetsEl.innerHTML = '<p class="mb-0">No data.</p>';
      });
  }

  loadStatus();
  setInterval(loadStatus, 10000);
});
</script>

