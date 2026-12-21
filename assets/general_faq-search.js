(function () {
  var grid = document.getElementById('faq-grid');
  var noResults = document.getElementById('faq-no-results');
  var input = document.getElementById('faq-search');
  if (!grid || !input) return;

  var cols = Array.from(grid.querySelectorAll('.faq-card-col'));

  // Build search corpus from data attributes on the card elements
  var corpus = cols.map(function (el, i) {
    return {
      i: i,
      question:   el.dataset.question   || '',
      also_asked: el.dataset.alsoAsked  || '',
      tags:       el.dataset.tags        || '',
      category:   el.dataset.category   || '',
      teaser:     el.dataset.teaser      || '',
      pinned:     el.dataset.pinned === 'true',
      pin_order:  parseInt(el.dataset.pinOrder || '9999', 10),
      date:       el.dataset.date        || ''
    };
  });

  var fuse = new Fuse(corpus, {
    includeScore: true,
    threshold: 0.35,
    ignoreLocation: true,
    keys: [
      { name: 'question',   weight: 0.5 },
      { name: 'also_asked', weight: 0.25 },
      { name: 'tags',       weight: 0.15 },
      { name: 'category',   weight: 0.05 },
      { name: 'teaser',     weight: 0.05 }
    ]
  });

  function defaultOrder() {
    cols.forEach(function (el) {
      el.style.order = '';
      el.style.display = '';
      clearHighlight(el);
    });
    noResults.style.display = 'none';
    grid.style.display = '';
  }

  function applySearch(query) {
    var results = fuse.search(query);
    if (results.length === 0) {
      cols.forEach(function (el) { el.style.display = 'none'; });
      noResults.style.display = '';
      grid.style.display = '';
      return;
    }
    noResults.style.display = 'none';
    grid.style.display = '';
    var ranked = {};
    results.forEach(function (r, pos) { ranked[r.item.i] = pos; });
    cols.forEach(function (el, i) {
      if (ranked[i] !== undefined) {
        el.style.display = '';
        el.style.order = ranked[i];
        highlightTeaser(el, query);
      } else {
        el.style.display = 'none';
        clearHighlight(el);
      }
    });
  }

  function escapeRe(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function highlightTeaser(col, query) {
    var teaser = col.querySelector('.faq-card-teaser');
    if (!teaser) return;
    var original = col.dataset.teaser || '';
    var words = query.trim().split(/\s+/).filter(Boolean);
    if (!words.length) { teaser.textContent = original; return; }
    var pattern = new RegExp('(' + words.map(escapeRe).join('|') + ')', 'gi');
    teaser.innerHTML = original.replace(pattern, '<mark class="faq-highlight">$1</mark>');
  }

  function clearHighlight(col) {
    var teaser = col.querySelector('.faq-card-teaser');
    if (!teaser) return;
    teaser.textContent = col.dataset.teaser || '';
  }

  input.addEventListener('input', function () {
    var q = input.value.trim();
    if (!q) {
      defaultOrder();
    } else {
      applySearch(q);
    }
  });
})();
