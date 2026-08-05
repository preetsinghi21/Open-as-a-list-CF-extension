class ProblemSearch {
  constructor(containerId, inputId, statusId) {
    this.container = document.getElementById(containerId);
    this.input = document.getElementById(inputId);
    this.statusEl = statusId ? document.getElementById(statusId) : null;
    this.matches = [];
    this.currentIndex = -1;
    this.debounceTimer = null;

    if (this.input) {
      this.input.addEventListener('input', () => this.handleInput());
      this.input.addEventListener('keydown', (e) => this.handleKeyDown(e));
    }
  }

  handleInput() {
    if (this.debounceTimer) clearTimeout(this.debounceTimer);
    this.debounceTimer = setTimeout(() => {
      this.performSearch(this.input.value.trim());
    }, 150);
  }

  handleKeyDown(e) {
    if (e.key === 'Enter') {
      e.preventDefault();
      if (e.shiftKey) {
        this.jumpToPrevious();
      } else {
        this.jumpToNext();
      }
    } else if (e.key === 'Escape') {
      this.clearSearch();
      this.input.blur();
    }
  }

  clearHighlights() {
    if (!this.container) return;

    const marks = this.container.querySelectorAll('mark.search-highlight');
    marks.forEach(mark => {
      const parent = mark.parentNode;
      if (parent) {
        parent.replaceChild(document.createTextNode(mark.textContent), mark);
        parent.normalize();
      }
    });

    this.matches = [];
    this.currentIndex = -1;
    this.updateStatus();
  }

  performSearch(query) {
    this.clearHighlights();
    if (!query || query.length < 2) return;

    const regex = new RegExp(this.escapeRegExp(query), 'gi');
    const textNodes = [];

    const walker = document.createTreeWalker(
      this.container,
      NodeFilter.SHOW_TEXT,
      {
        acceptNode: (node) => {
          if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
          const parentName = node.parentNode ? node.parentNode.nodeName.toLowerCase() : '';
          if (['script', 'style', 'noscript', 'mark'].includes(parentName)) {
            return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      }
    );

    let currentNode;
    while ((currentNode = walker.nextNode())) {
      if (regex.test(currentNode.nodeValue)) {
        textNodes.push(currentNode);
      }
      regex.lastIndex = 0;
    }

    textNodes.forEach(node => {
      const text = node.nodeValue;
      const fragment = document.createDocumentFragment();
      let match;
      let lastIndex = 0;
      regex.lastIndex = 0;

      while ((match = regex.exec(text)) !== null) {
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(text.substring(lastIndex, match.index)));
        }
        const mark = document.createElement('mark');
        mark.className = 'search-highlight';
        mark.textContent = match[0];
        fragment.appendChild(mark);
        this.matches.push(mark);
        lastIndex = regex.lastIndex;
      }

      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.substring(lastIndex)));
      }

      if (node.parentNode) {
        node.parentNode.replaceChild(fragment, node);
      }
    });

    if (this.matches.length > 0) {
      this.currentIndex = 0;
      this.highlightActiveMatch();
    }

    this.updateStatus();
  }

  highlightActiveMatch() {
    this.matches.forEach((mark, i) => {
      if (i === this.currentIndex) {
        mark.classList.add('active-match');
        const problemArticle = mark.closest('.problem-container');
        if (problemArticle && problemArticle.classList.contains('collapsed')) {
          problemArticle.classList.remove('collapsed');
          const toggle = problemArticle.querySelector('.collapse-toggle');
          if (toggle) toggle.textContent = '[−]';
        }
        mark.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        mark.classList.remove('active-match');
      }
    });
    this.updateStatus();
  }

  jumpToNext() {
    if (this.matches.length === 0) return;
    this.currentIndex = (this.currentIndex + 1) % this.matches.length;
    this.highlightActiveMatch();
  }

  jumpToPrevious() {
    if (this.matches.length === 0) return;
    this.currentIndex = (this.currentIndex - 1 + this.matches.length) % this.matches.length;
    this.highlightActiveMatch();
  }

  clearSearch() {
    if (this.input) this.input.value = '';
    this.clearHighlights();
  }

  updateStatus() {
    if (!this.statusEl) return;
    if (this.matches.length > 0 && this.currentIndex >= 0) {
      this.statusEl.textContent = `${this.currentIndex + 1} of ${this.matches.length}`;
      this.statusEl.style.display = 'inline';
    } else if (this.input && this.input.value.trim().length >= 2) {
      this.statusEl.textContent = '0 matches';
      this.statusEl.style.display = 'inline';
    } else {
      this.statusEl.textContent = '';
      this.statusEl.style.display = 'none';
    }
  }

  escapeRegExp(string) {
    return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
}

window.ProblemSearch = ProblemSearch;
