class ProblemFetchQueue {
  constructor(concurrency = 5) {
    this.concurrency = concurrency;
    this.queue = [];
    this.activeCount = 0;
    this.totalTaskCount = 0;
    this.completedTaskCount = 0;
    this.isRunning = false;
    this.onProgressCallback = null;
    this.onAllCompletedCallback = null;
  }

  setCallbacks(onProgress, onAllCompleted) {
    this.onProgressCallback = onProgress;
    this.onAllCompletedCallback = onAllCompleted;
  }

  enqueue(problem, onSuccess, onError) {
    this.totalTaskCount++;
    this.queue.push({
      problem,
      onSuccess,
      onError,
      retries: 0
    });
    this.triggerNext();
  }

  retryImmediate(problem, onSuccess, onError) {
    this.queue.unshift({
      problem,
      onSuccess,
      onError,
      retries: 0
    });
    this.triggerNext();
  }

  triggerNext() {
    if (!this.isRunning && this.queue.length > 0) {
      this.isRunning = true;
    }

    while (this.activeCount < this.concurrency && this.queue.length > 0) {
      const task = this.queue.shift();
      this.activeCount++;
      this.executeTask(task);
    }

    if (this.activeCount === 0 && this.queue.length === 0 && this.isRunning) {
      this.isRunning = false;
      if (this.onAllCompletedCallback) {
        this.onAllCompletedCallback(this.completedTaskCount, this.totalTaskCount);
      }
    }
  }

  async executeTask(task) {
    const { problem, onSuccess, onError } = task;

    try {
      let cached = null;
      if (window.problemDB && !task.forceFetch) {
        cached = await window.problemDB.getProblem(problem.url);
      }

      if (cached && cached.html) {
        this.handleSuccess(task, cached.html, true);
        return;
      }

      const response = await fetch(problem.url, {
        credentials: 'include',
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const rawHtml = await response.text();
      const statementHtml = this.parseProblemStatement(rawHtml, problem.url);

      if (!statementHtml) {
        throw new Error("Could not find div.problem-statement in downloaded HTML.");
      }

      if (window.problemDB) {
        await window.problemDB.putProblem({
          url: problem.url,
          id: problem.id,
          html: statementHtml
        });
      }

      this.handleSuccess(task, statementHtml, false);
    } catch (err) {
      console.warn(`Error fetching problem ${problem.id || problem.url}:`, err.message);

      if (task.retries < 1 && !err.message.includes("Could not find div.problem-statement")) {
        task.retries++;
        console.log(`Auto-retrying task for ${problem.id}...`);
        setTimeout(() => {
          this.queue.unshift(task);
          this.activeCount--;
          this.triggerNext();
        }, 1000 * task.retries);
        return;
      }

      this.activeCount--;
      this.completedTaskCount++;
      
      if (onError) onError(err.message, problem);
      if (this.onProgressCallback) this.onProgressCallback(this.completedTaskCount, this.totalTaskCount, problem, false);
      
      this.triggerNext();
    }
  }

  handleSuccess(task, statementHtml, isCached) {
    this.activeCount--;
    this.completedTaskCount++;

    if (task.onSuccess) task.onSuccess(statementHtml, task.problem, isCached);
    if (this.onProgressCallback) this.onProgressCallback(this.completedTaskCount, this.totalTaskCount, task.problem, true);

    this.triggerNext();
  }

  parseProblemStatement(htmlString, baseUrl) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(htmlString, 'text/html');

    const statementEl = doc.querySelector('div.problem-statement');
    if (!statementEl) {
      return null;
    }

    const images = statementEl.querySelectorAll('img');
    images.forEach(img => {
      const src = img.getAttribute('src');
      if (src) {
        try {
          img.setAttribute('src', new URL(src, baseUrl).href);
        } catch (e) {
        }
      }
    });

    const links = statementEl.querySelectorAll('a');
    links.forEach(a => {
      const href = a.getAttribute('href');
      if (href && !href.startsWith('#')) {
        try {
          a.setAttribute('href', new URL(href, baseUrl).href);
          a.setAttribute('target', '_blank');
          a.setAttribute('rel', 'noopener noreferrer');
        } catch (e) {
        }
      }
    });

    const propTitles = statementEl.querySelectorAll('.property-title');
    propTitles.forEach(el => {
      let txt = el.textContent.trim();
      if (!txt.endsWith(':')) {
        el.textContent = txt + ': ';
      } else {
        el.textContent = txt + ' ';
      }
    });

    const scripts = statementEl.querySelectorAll('script');
    scripts.forEach(s => s.remove());

    return statementEl.outerHTML;
  }
}

window.ProblemFetchQueue = ProblemFetchQueue;
