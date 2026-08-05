(function() {
  'use strict';

  let queue = null;
  let exporter = null;
  let searcher = null;
  let currentProblems = [];
  let pageTitle = '';
  let focusedIndex = -1;
  let userState = {
    collapsedIds: [],
    scrollTop: 0,
    searchQuery: ''
  };
  let stateSaveTimer = null;

  document.addEventListener('DOMContentLoaded', initialize);

  function initialize() {
    exporter = new window.ProblemExporter('problems-container');
    searcher = new window.ProblemSearch('problems-container', 'search-input', 'search-status');

    bindActionControls();
    setupKeyboardShortcuts();

    if (window.chrome && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(['current_problem_pack', 'cf_user_state'], (result) => {
        if (result.cf_user_state) {
          userState = Object.assign(userState, result.cf_user_state);
        }

        const payload = result.current_problem_pack;
        if (!payload || !payload.problems || payload.problems.length === 0) {
          showEmptyState("No problemset loaded. Please open Codeforces problemset or contest page and click [ Show as List ].");
          return;
        }

        currentProblems = payload.problems;
        pageTitle = payload.pageTitle || 'Codeforces Problem Pack';
        document.title = `${pageTitle} - Show as List`;
        
        startRendering(payload.problems);
      });
    } else {
      showEmptyState("Chrome storage API inaccessible. Please load this page via the extension link.");
    }

    window.addEventListener('scroll', debounce(() => {
      userState.scrollTop = window.scrollY || document.documentElement.scrollTop;
      saveUserState();
      updateFocusedIndexByViewport();
    }, 250));
  }

  function showEmptyState(message) {
    const container = document.getElementById('problems-container');
    if (container) {
      container.innerHTML = `<div class="empty-state">${message}</div>`;
    }
  }

  function bindActionControls() {
    document.getElementById('action-copy')?.addEventListener('click', (e) => {
      e.preventDefault();
      exporter.copyAll(e.target);
    });

    document.getElementById('action-html')?.addEventListener('click', (e) => {
      e.preventDefault();
      exporter.downloadHTML(pageTitle);
    });

    document.getElementById('action-md')?.addEventListener('click', (e) => {
      e.preventDefault();
      exporter.downloadMarkdown(pageTitle);
    });

    document.getElementById('action-txt')?.addEventListener('click', (e) => {
      e.preventDefault();
      exporter.downloadTXT(pageTitle);
    });

    document.getElementById('action-pdf')?.addEventListener('click', (e) => {
      e.preventDefault();
      exporter.printPDF();
    });

    document.getElementById('action-refresh')?.addEventListener('click', async (e) => {
      e.preventDefault();
      if (confirm("Clear downloaded cache and force re-fetch all problem statements from Codeforces?")) {
        if (window.problemDB) {
          await window.problemDB.clearCache();
        }
        window.location.reload();
      }
    });
  }

  function startRendering(problems) {
    const countEl = document.getElementById('problem-count');
    if (countEl) countEl.textContent = `Problems (${problems.length})`;

    const container = document.getElementById('problems-container');
    container.innerHTML = '';

    problems.forEach((prob, idx) => {
      const article = document.createElement('article');
      article.className = 'problem-container';
      article.id = `problem-col-${idx}`;
      article.dataset.index = idx;
      article.dataset.probId = prob.id || `P${idx+1}`;

      const placeholder = document.createElement('div');
      placeholder.className = 'problem-loading-placeholder';
      placeholder.textContent = `Loading ${prob.id ? prob.id + '. ' : ''}${prob.title}...`;
      article.appendChild(placeholder);

      container.appendChild(article);
      if (idx < problems.length - 1) {
        const hr = document.createElement('hr');
        hr.className = 'problem-separator';
        container.appendChild(hr);
      }
    });

    queue = new window.ProblemFetchQueue(5);
    queue.setCallbacks(onQueueProgress, onQueueComplete);

    problems.forEach((prob, idx) => {
      queue.enqueue(
        prob,
        (html, p, isCached) => renderProblemStatement(idx, p, html, isCached),
        (errorMsg, p) => renderProblemError(idx, p, errorMsg)
      );
    });
  }

  function renderProblemStatement(index, prob, statementHtml, isCached) {
    const article = document.getElementById(`problem-col-${index}`);
    if (!article) return;

    article.innerHTML = statementHtml;

    const titleEl = article.querySelector('.problem-statement .header .title');
    if (titleEl && prob) {
      let currentText = titleEl.textContent.trim();
      if (prob.id && !currentText.startsWith(prob.id)) {
        const cleanedName = prob.title || currentText.replace(/^[A-Z0-9]+\.\s*/i, '');
        titleEl.textContent = `${prob.id}. ${cleanedName}`;
      }
      
      const toggleSpan = document.createElement('span');
      toggleSpan.className = 'collapse-toggle';
      toggleSpan.textContent = '[−]';
      toggleSpan.title = "Collapse / Expand shortcut: [ or ]";
      toggleSpan.addEventListener('click', () => toggleProblemCollapse(article));
      titleEl.insertBefore(toggleSpan, titleEl.firstChild);
    }

    const headerEl = article.querySelector('.problem-statement .header');
    if (headerEl && ((prob.tags && prob.tags.length > 0) || prob.rating || prob.solved)) {
      const tagsRow = document.createElement('div');
      tagsRow.className = 'cf-problem-tags-row';
      
      if (prob.tags && prob.tags.length > 0) {
        const label = document.createElement('span');
        label.className = 'tag-label';
        label.textContent = 'Tags: ';
        tagsRow.appendChild(label);
        
        prob.tags.forEach(t => {
          const tSpan = document.createElement('span');
          tSpan.className = 'tag-box';
          tSpan.textContent = t;
          tagsRow.appendChild(tSpan);
        });
      }

      if (prob.rating) {
        const rSpan = document.createElement('span');
        rSpan.className = 'rating-box';
        rSpan.textContent = `*${prob.rating.replace('*', '')}`;
        tagsRow.appendChild(rSpan);
      }

      if (prob.solved) {
        const sSpan = document.createElement('span');
        sSpan.className = 'solved-box';
        sSpan.textContent = '✓ Solved';
        sSpan.title = 'You have already solved this problem on Codeforces';
        tagsRow.appendChild(sSpan);
      }

      headerEl.appendChild(tagsRow);
    }

    const sampleBoxes = article.querySelectorAll('.problem-statement .sample-test > div');
    sampleBoxes.forEach(box => {
      const boxTitle = box.querySelector('.title');
      const boxPre = box.querySelector('pre');
      if (boxTitle && boxPre && !boxTitle.querySelector('.sample-copy-btn')) {
        const copyBtn = document.createElement('span');
        copyBtn.className = 'sample-copy-btn';
        copyBtn.textContent = 'Copy';
        copyBtn.title = 'Copy sample to clipboard';
        copyBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          let textToCopy = '';
          const lines = Array.from(boxPre.querySelectorAll('.test-example-line'));
          if (lines.length > 0) {
            textToCopy = lines.map(l => l.textContent).join('\n');
          } else {
            textToCopy = boxPre.textContent;
          }
          navigator.clipboard.writeText(textToCopy.trim()).then(() => {
            copyBtn.textContent = 'Copied!';
            copyBtn.classList.add('copied');
            setTimeout(() => {
              copyBtn.textContent = 'Copy';
              copyBtn.classList.remove('copied');
            }, 2000);
          }).catch(err => console.error("Copy sample failed:", err));
        });
        boxTitle.appendChild(copyBtn);
      }
    });

    const testLines = article.querySelectorAll('.problem-statement .test-example-line');
    testLines.forEach((line) => {
      line.addEventListener('mouseenter', () => {
        const testIdClass = Array.from(line.classList).find(c => /^test-example-line-(?!(?:even|odd)$)\w+$/i.test(c));
        if (testIdClass) {
          article.querySelectorAll(`.${testIdClass}`).forEach(el => el.classList.add('cf-test-hover'));
        } else {
          line.classList.add('cf-test-hover');
        }
      });
      line.addEventListener('mouseleave', () => {
        article.querySelectorAll('.cf-test-hover').forEach(el => el.classList.remove('cf-test-hover'));
      });
    });

    if (window.MathJax && window.MathJax.typesetPromise) {
      window.MathJax.typesetPromise([article]).catch((err) => {
        console.warn("MathJax formatting failed for problem:", err);
      });
    }

    if (userState.collapsedIds.includes(prob.id)) {
      setProblemCollapsed(article, true);
    }

    const searchInput = document.getElementById('search-input');
    if (searchInput && searchInput.value.trim().length >= 2) {
      searcher.performSearch(searchInput.value.trim());
    }
  }

  function renderProblemError(index, prob, errorMsg) {
    const article = document.getElementById(`problem-col-${index}`);
    if (!article) return;

    article.innerHTML = '';
    const errorDiv = document.createElement('div');
    errorDiv.className = 'problem-error-placeholder';
    errorDiv.textContent = `Failed to load ${prob.id || prob.title}`;

    const retryBtn = document.createElement('span');
    retryBtn.className = 'retry-action-btn';
    retryBtn.textContent = '[ Retry ]';
    retryBtn.addEventListener('click', () => {
      article.innerHTML = `<div class="problem-loading-placeholder">Retrying ${prob.id || prob.title}...</div>`;
      queue.retryImmediate(
        prob,
        (html, p, isCached) => renderProblemStatement(index, p, html, isCached),
        (err, p) => renderProblemError(index, p, err)
      );
    });

    errorDiv.appendChild(retryBtn);
    article.appendChild(errorDiv);
  }

  function onQueueProgress(completed, total, problem, success) {
    const textEl = document.getElementById('progress-text');
    const fillEl = document.getElementById('progress-bar-fill');

    if (textEl) {
      textEl.textContent = `Loading... ${completed} / ${total}`;
    }
    if (fillEl) {
      fillEl.style.width = `${Math.round((completed / total) * 100)}%`;
    }
  }

  function onQueueComplete(completed, total) {
    const textEl = document.getElementById('progress-text');
    const trackEl = document.getElementById('progress-bar-track');

    if (textEl) {
      textEl.textContent = '✓ All problems loaded';
      textEl.className = 'progress-complete';
    }
    if (trackEl) {
      setTimeout(() => {
        trackEl.style.display = 'none';
      }, 500);
    }

    if (userState.scrollTop > 0) {
      setTimeout(() => {
        window.scrollTo({ top: userState.scrollTop, behavior: 'instant' });
        updateFocusedIndexByViewport();
      }, 100);
    }

    if (userState.searchQuery) {
      const searchInput = document.getElementById('search-input');
      if (searchInput) {
        searchInput.value = userState.searchQuery;
        searcher.performSearch(userState.searchQuery);
      }
    }
  }

  function toggleProblemCollapse(article) {
    const isCollapsed = article.classList.contains('collapsed');
    setProblemCollapsed(article, !isCollapsed);
  }

  function setProblemCollapsed(article, collapse) {
    const probId = article.dataset.probId;
    const toggleSpan = article.querySelector('.collapse-toggle');

    if (collapse) {
      article.classList.add('collapsed');
      if (toggleSpan) toggleSpan.textContent = '[+]';
      if (!userState.collapsedIds.includes(probId)) {
        userState.collapsedIds.push(probId);
      }
    } else {
      article.classList.remove('collapsed');
      if (toggleSpan) toggleSpan.textContent = '[−]';
      userState.collapsedIds = userState.collapsedIds.filter(id => id !== probId);
    }
    saveUserState();
  }

  function saveUserState() {
    if (stateSaveTimer) clearTimeout(stateSaveTimer);
    stateSaveTimer = setTimeout(() => {
      const searchInput = document.getElementById('search-input');
      userState.searchQuery = searchInput ? searchInput.value.trim() : '';
      if (window.chrome && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set({ cf_user_state: userState });
      }
    }, 400);
  }

  function setupKeyboardShortcuts() {
    document.addEventListener('keydown', (e) => {
      const searchInput = document.getElementById('search-input');
      const isInputActive = document.activeElement === searchInput || document.activeElement.tagName === 'INPUT' || document.activeElement.tagName === 'TEXTAREA';

      if ((e.key === '/' && !isInputActive) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f')) {
        e.preventDefault();
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
        return;
      }

      if (isInputActive) return;

      const totalProblems = document.querySelectorAll('.problem-container').length;
      if (totalProblems === 0) return;

      if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        moveFocus(focusedIndex + 1);
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        moveFocus(focusedIndex - 1);
      } else if (e.key === '[' || e.key === '{') {
        e.preventDefault();
        modifyFocusedCollapse(true);
      } else if (e.key === ']' || e.key === '}') {
        e.preventDefault();
        modifyFocusedCollapse(false);
      }
    });
  }

  function moveFocus(newIndex) {
    const containers = Array.from(document.querySelectorAll('.problem-container'));
    if (containers.length === 0) return;

    if (newIndex < 0) newIndex = 0;
    if (newIndex >= containers.length) newIndex = containers.length - 1;

    if (focusedIndex >= 0 && focusedIndex < containers.length) {
      containers[focusedIndex].classList.remove('focused-problem');
    }

    focusedIndex = newIndex;
    const target = containers[focusedIndex];
    target.classList.add('focused-problem');

    const toolbarHeight = document.getElementById('toolbar')?.offsetHeight || 60;
    const y = target.getBoundingClientRect().top + window.scrollY - toolbarHeight - 15;
    window.scrollTo({ top: y, behavior: 'smooth' });
  }

  function modifyFocusedCollapse(shouldCollapse) {
    const containers = Array.from(document.querySelectorAll('.problem-container'));
    if (focusedIndex < 0 || focusedIndex >= containers.length) {
      updateFocusedIndexByViewport();
    }
    if (focusedIndex >= 0 && focusedIndex < containers.length) {
      setProblemCollapsed(containers[focusedIndex], shouldCollapse);
    }
  }

  function updateFocusedIndexByViewport() {
    if (focusedIndex < 0) {
      const containers = Array.from(document.querySelectorAll('.problem-container'));
      const toolbarHeight = document.getElementById('toolbar')?.offsetHeight || 60;
      for (let i = 0; i < containers.length; i++) {
        const rect = containers[i].getBoundingClientRect();
        if (rect.top >= -100 && rect.top <= window.innerHeight / 2) {
          focusedIndex = i;
          break;
        }
      }
    }
  }

  function debounce(fn, ms) {
    let timer = null;
    return function(...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), ms);
    };
  }

})();
