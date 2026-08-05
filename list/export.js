class ProblemExporter {
  constructor(containerId) {
    this.containerId = containerId;
  }

  getContainer() {
    return document.getElementById(this.containerId);
  }

  getProblemElements() {
    const container = this.getContainer();
    if (!container) return [];
    return Array.from(container.querySelectorAll('.problem-container')).filter(el => {
      return el.querySelector('.problem-statement');
    });
  }

  downloadBlob(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 100);
  }

  async copyAll(triggerEl) {
    const elements = this.getProblemElements();
    if (elements.length === 0) {
      alert("No rendered problems to copy yet.");
      return;
    }

    let htmlContent = '<div style="font-family: Verdana, Arial, sans-serif; font-size: 13px; color: #222;">';
    let textContent = '';

    elements.forEach((el, idx) => {
      const statement = el.querySelector('.problem-statement');
      if (!statement) return;

      htmlContent += statement.outerHTML;
      if (idx < elements.length - 1) {
        htmlContent += '<hr style="border: 0; border-top: 1px solid #ccc; margin: 25px 0;">';
      }

      textContent += this.extractCleanText(statement) + '\n';
      if (idx < elements.length - 1) {
        textContent += '----------------------------------------------------\n\n';
      }
    });

    htmlContent += '</div>';

    try {
      if (navigator.clipboard && window.ClipboardItem) {
        const item = new ClipboardItem({
          "text/html": new Blob([htmlContent], { type: "text/html" }),
          "text/plain": new Blob([textContent], { type: "text/plain" })
        });
        await navigator.clipboard.write([item]);
      } else {
        await navigator.clipboard.writeText(textContent);
      }
      
      if (triggerEl) {
        const origText = triggerEl.textContent;
        triggerEl.textContent = 'Copied!';
        triggerEl.style.color = '#008000';
        setTimeout(() => {
          triggerEl.textContent = origText;
          triggerEl.style.color = '';
        }, 2000);
      }
    } catch (err) {
      console.error("Copy failed:", err);
      const textarea = document.createElement('textarea');
      textarea.value = textContent;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      alert("Problems copied as plain text to clipboard!");
    }
  }

  downloadHTML(pageTitle) {
    const elements = this.getProblemElements();
    if (elements.length === 0) return;

    let embeddedCSS = '';
    Array.from(document.styleSheets).forEach(sheet => {
      try {
        Array.from(sheet.cssRules || []).forEach(rule => {
          embeddedCSS += rule.cssText + '\n';
        });
      } catch (e) {
      }
    });

    let bodyHtml = '';
    elements.forEach((el, idx) => {
      const statement = el.querySelector('.problem-statement');
      if (!statement) return;
      bodyHtml += statement.outerHTML;
      if (idx < elements.length - 1) {
        bodyHtml += '<hr class="problem-divider">\n';
      }
    });

    const filename = `${pageTitle || 'Codeforces_Problems'}.html`.replace(/[^a-z0-9_\-\.]/gi, '_');
    
    const docHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${pageTitle || 'Codeforces Problem Pack'}</title>
  <style>
    ${embeddedCSS}
    body {
      padding: 30px max(20px, calc(50% - 480px));
      margin: 0;
      background: #fff;
    }
    .problem-divider {
      border: 0;
      border-top: 1px solid #ccc;
      margin: 40px 0;
    }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

    this.downloadBlob(filename, docHtml, 'text/html;charset=utf-8');
  }

  downloadMarkdown(pageTitle) {
    const elements = this.getProblemElements();
    if (elements.length === 0) return;

    let mdContent = `# ${pageTitle || 'Codeforces Problems'}\n\n`;

    elements.forEach((el, idx) => {
      const statement = el.querySelector('.problem-statement');
      if (!statement) return;

      mdContent += this.convertStatementToMarkdown(statement) + '\n';
      if (idx < elements.length - 1) {
        mdContent += '---\n\n';
      }
    });

    const filename = `${pageTitle || 'Codeforces_Problems'}.md`.replace(/[^a-z0-9_\-\.]/gi, '_');
    this.downloadBlob(filename, mdContent, 'text/markdown;charset=utf-8');
  }

  convertStatementToMarkdown(statementEl) {
    const clone = statementEl.cloneNode(true);
    let md = '';

    const header = clone.querySelector('.header');
    if (header) {
      const title = header.querySelector('.title')?.textContent.trim() || 'Problem';
      md += `## ${title}\n\n`;

      const limits = Array.from(header.querySelectorAll('.property-title, div')).filter(div => {
        return div.classList.contains('time-limit') || div.classList.contains('memory-limit') || div.classList.contains('input-file') || div.classList.contains('output-file');
      });

      limits.forEach(div => {
        const propTitle = div.querySelector('.property-title')?.textContent.trim() || '';
        const value = div.textContent.replace(propTitle, '').trim();
        if (propTitle || value) {
          md += `**${propTitle}** ${value}\n\n`;
        }
      });
    }

    const sections = Array.from(clone.children).filter(child => !child.classList.contains('header'));
    sections.forEach(sec => {
      if (sec.classList.contains('sample-tests')) {
        md += `### Examples\n\n`;
        const sampleContainers = sec.querySelectorAll('.sample-test > div');
        sampleContainers.forEach(box => {
          const isInput = box.classList.contains('input');
          const boxTitle = box.querySelector('.title')?.textContent.trim() || (isInput ? 'Input' : 'Output');
          const pre = box.querySelector('pre');
          
          md += `**${boxTitle}**\n\n\`\`\`\n`;
          if (pre) {
            const lines = Array.from(pre.querySelectorAll('.test-example-line'));
            if (lines.length > 0) {
              lines.forEach(l => { md += l.textContent + '\n'; });
            } else {
              md += pre.textContent.trim() + '\n';
            }
          }
          md += `\`\`\`\n\n`;
        });
      } else {
        const secTitleEl = sec.querySelector('.section-title');
        if (secTitleEl) {
          md += `### ${secTitleEl.textContent.trim()}\n\n`;
          secTitleEl.remove();
        }

        sec.querySelectorAll('p').forEach(p => {
          md += this.nodeToMarkdownText(p) + '\n\n';
        });

        sec.querySelectorAll('table').forEach(table => {
          md += this.tableToMarkdown(table) + '\n\n';
        });

        if (sec.querySelectorAll('p').length === 0 && sec.textContent.trim()) {
          md += this.nodeToMarkdownText(sec) + '\n\n';
        }
      }
    });

    return md.replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  nodeToMarkdownText(node) {
    let text = '';
    node.childNodes.forEach(child => {
      if (child.nodeType === Node.TEXT_NODE) {
        text += child.textContent;
      } else if (child.nodeType === Node.ELEMENT_NODE) {
        const tag = child.nodeName.toLowerCase();
        if (tag === 'b' || tag === 'strong') {
          text += `**${child.textContent.trim()}**`;
        } else if (tag === 'i' || tag === 'em') {
          text += `*${child.textContent.trim()}*`;
        } else if (tag === 'code' || tag === 'tt') {
          text += `\`${child.textContent.trim()}\``;
        } else if (tag === 'a') {
          text += `[${child.textContent.trim()}](${child.getAttribute('href') || '#'})`;
        } else if (tag === 'img') {
          text += `![${child.getAttribute('alt') || 'Image'}](${child.getAttribute('src')})`;
        } else if (tag === 'br') {
          text += `\n`;
        } else if (tag === 'ul' || tag === 'ol') {
          Array.from(child.querySelectorAll('li')).forEach((li, i) => {
            const prefix = tag === 'ol' ? `${i + 1}. ` : `- `;
            text += `\n${prefix}${li.textContent.trim()}`;
          });
          text += '\n';
        } else {
          text += this.nodeToMarkdownText(child);
        }
      }
    });
    return text.replace(/\s+/g, ' ').trim();
  }

  tableToMarkdown(tableEl) {
    const rows = Array.from(tableEl.querySelectorAll('tr'));
    if (rows.length === 0) return '';

    let mdTable = '';
    rows.forEach((row, rowIndex) => {
      const cells = Array.from(row.querySelectorAll('th, td')).map(c => c.textContent.replace(/\|/g, '\\|').trim());
      mdTable += '| ' + cells.join(' | ') + ' |\n';
      if (rowIndex === 0) {
        mdTable += '| ' + cells.map(() => '---').join(' | ') + ' |\n';
      }
    });
    return mdTable;
  }

  downloadTXT(pageTitle) {
    const elements = this.getProblemElements();
    if (elements.length === 0) return;

    let txtContent = `${pageTitle || 'Codeforces Problems'}\n`;
    txtContent += '='.repeat(60) + '\n\n';

    elements.forEach((el, idx) => {
      const statement = el.querySelector('.problem-statement');
      if (!statement) return;

      txtContent += this.extractCleanText(statement) + '\n\n';
      if (idx < elements.length - 1) {
        txtContent += '-'.repeat(50) + '\n\n';
      }
    });

    const filename = `${pageTitle || 'Codeforces_Problems'}.txt`.replace(/[^a-z0-9_\-\.]/gi, '_');
    this.downloadBlob(filename, txtContent, 'text/plain;charset=utf-8');
  }

  extractCleanText(statementEl) {
    const clone = statementEl.cloneNode(true);
    clone.querySelectorAll('.title, .section-title, .property-title, p, .sample-test > div > .title').forEach(el => {
      el.textContent = el.textContent + '\n';
    });
    clone.querySelectorAll('pre').forEach(pre => {
      const lines = Array.from(pre.querySelectorAll('.test-example-line'));
      if (lines.length > 0) {
        pre.textContent = '\n' + lines.map(l => l.textContent).join('\n') + '\n';
      } else {
        pre.textContent = '\n' + pre.textContent + '\n';
      }
    });
    return clone.textContent.replace(/\r?\n\s*\r?\n/g, '\n\n').trim();
  }

  printPDF() {
    window.print();
  }
}

window.ProblemExporter = ProblemExporter;
