(function() {
  'use strict';

  const INJECTED_ID = 'cf-problem-pack-injected';
  const BUTTON_ID = 'cf-show-as-list-btn';

  function extractVisibleProblems() {
    const problems = [];
    const seenUrls = new Set();
    const rows = document.querySelectorAll('table tr');

    rows.forEach((row, index) => {
      if (row.querySelector('th') || row.classList.contains('header') || row.classList.contains('head')) {
        return;
      }

      const links = Array.from(row.querySelectorAll('a[href]'));
      const problemLinks = links.filter(a => {
        const href = a.getAttribute('href') || '';
        return /\/problem\/|\/problemset\/problem\//i.test(href) && !href.includes('/status/') && !href.includes('/submissions/');
      });

      if (problemLinks.length === 0) return;

      const rawUrl = new URL(problemLinks[0].href, window.location.origin);
      const url = rawUrl.origin + rawUrl.pathname;

      if (seenUrls.has(url)) return;
      seenUrls.add(url);

      let id = '';
      let title = '';

      const idCell = row.querySelector('td.id, td:first-child');
      if (idCell) {
        id = idCell.textContent.trim();
      }

      problemLinks.forEach(link => {
        const text = link.textContent.trim();
        if (!text) return;
        
        if (!id && text.length <= 6 && /^[A-Z0-9.\-_]+$/i.test(text)) {
          id = text;
        } else if (text.length > title.length) {
          title = text;
        }
      });

      if (!id) {
        const parts = rawUrl.pathname.split('/').filter(Boolean);
        if (parts.length >= 2) {
          id = parts[parts.length - 2] + parts[parts.length - 1];
        } else {
          id = parts[parts.length - 1] || `P${index + 1}`;
        }
      }

      if (!title) {
        title = id;
      }

      title = title.replace(/\r?\n|\r/g, ' ').replace(/\s+/g, ' ').trim();

      let rating = '';
      const ratingEl = row.querySelector('.ProblemRating, span[title*="rating"], td:nth-child(4)');
      if (ratingEl) {
        const match = ratingEl.textContent.match(/\b\d{3,4}\b/);
        if (match) rating = match[0];
      }

      const tags = [];
      const tagLinks = row.querySelectorAll('a[href*="/problemset?tags="], a.notice');
      tagLinks.forEach(tagEl => {
        const tagText = tagEl.textContent.trim();
        if (tagText && !tags.includes(tagText)) {
          tags.push(tagText);
        }
      });

      const isSolved = row.classList.contains('accepted-problem') || 
                       !!row.querySelector('.accepted-problem') ||
                       !!row.querySelector('td[style*="d4edc9"], td[style*="212, 237, 201"]') ||
                       !!row.querySelector('img[title*="solved"], span.verdict-accepted');

      problems.push({
        id: id,
        title: title,
        url: url,
        rating: rating,
        tags: tags,
        solved: isSolved,
        index: problems.length + 1
      });
    });

    return problems;
  }

  function handleShowAsListClick(e) {
    e.preventDefault();

    const currentProblems = extractVisibleProblems();

    if (currentProblems.length === 0) {
      alert("Codeforces Problem Pack: No problem rows detected on this page.");
      return;
    }

    if (!window.chrome || !chrome.runtime || !chrome.runtime.sendMessage) {
      alert("Codeforces Problem Pack: The extension was updated or reloaded in Chrome. Please refresh this webpage (F5 or Ctrl+R) and click [ Show as List ] again.");
      return;
    }

    try {
      chrome.runtime.sendMessage({
        action: 'OPEN_PROBLEM_LIST',
        payload: {
          problems: currentProblems,
          sourceUrl: window.location.href,
          pageTitle: document.title ? document.title.replace(' - Codeforces', '').trim() : 'Problemset',
          totalCount: currentProblems.length
        }
      }, (response) => {
        if (chrome.runtime.lastError || !response || !response.success) {
          const errorMsg = chrome.runtime.lastError ? chrome.runtime.lastError.message : (response?.error || 'Unknown error');
          console.error("Codeforces Problem Pack IPC error:", errorMsg);
          alert("Codeforces Problem Pack: Unable to open problem list. Please refresh this page and try again.");
        }
      });
    } catch (err) {
      console.error("Codeforces Problem Pack sendMessage failed:", err);
      alert("Codeforces Problem Pack: The extension context was disconnected after reloading in Chrome. Please refresh this webpage (F5 or Ctrl+R) and click [ Show as List ] again.");
    }
  }

  function injectControl() {
    if (document.getElementById(INJECTED_ID)) return;

    const problems = extractVisibleProblems();
    if (problems.length === 0) return;

    const controlSpan = document.createElement('span');
    controlSpan.id = INJECTED_ID;
    controlSpan.className = 'cf-problem-pack-action';
    controlSpan.innerHTML = `[ <a href="#" id="${BUTTON_ID}">Show as List</a> ]`;

    const mainContent = document.getElementById('pageContent') || document.body;
    const table = mainContent.querySelector('table.problems') || 
                  Array.from(mainContent.querySelectorAll('table')).find(t => t.querySelector('a[href*="/problem/"], a[href*="/problemset/problem/"]'));

    let attached = false;

    if (table) {
      const datatable = table.closest('.datatable') || table.parentElement;
      if (datatable) {
        const candidates = Array.from(datatable.querySelectorAll('div, span, h1, h2, h3'));
        const headerBar = candidates.find(el => {
          if (el.contains(table) || el.closest('table')) return false;
          const txt = el.textContent.trim().toLowerCase();
          return txt.startsWith('problems') || txt === 'problems';
        });

        if (headerBar) {
          headerBar.appendChild(controlSpan);
          attached = true;
        }
      }
    }

    if (!attached) {
      const possibleCaptions = Array.from(mainContent.querySelectorAll('div.caption, h2.caption, .table-title, th.caption, h2, h1, caption, .second-level-menu li.current, .second-level-menu-list li.current'));
      let targetCaption = possibleCaptions.find(el => {
        if (el.closest('#sidebar, .sidebar')) return false;
        const text = el.textContent.trim().toLowerCase();
        if (text.includes('filter') || text.includes('submit') || text.includes('status') || text.includes('search')) return false;
        return /^\s*(?:->\s*)?problems\b/i.test(text) || text === 'problems';
      });

      if (targetCaption) {
        targetCaption.appendChild(controlSpan);
        attached = true;
      }
    }

    if (!attached && table && table.parentNode) {
      const newCaption = document.createElement('div');
      newCaption.className = 'cf-problem-pack-caption-standalone';
      newCaption.appendChild(controlSpan);
      table.parentNode.insertBefore(newCaption, table);
    } else if (!attached) {
      return;
    }

    const btn = document.getElementById(BUTTON_ID);
    if (btn) {
      btn.addEventListener('click', handleShowAsListClick);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectControl);
  } else {
    injectControl();
  }

  const observer = new MutationObserver((mutations) => {
    if (!document.getElementById(INJECTED_ID)) {
      injectControl();
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });

})();
