window.MathJax = {
  tex: {
    inlineMath: [['$$$', '$$$'], ['$$', '$$'], ['$', '$'], ['\\(', '\\)']],
    displayMath: [['$$$$$$', '$$$$$$'], ['\\[', '\\]']],
    processEscapes: true
  },
  options: {
    ignoreHtmlClass: 'tex2jax_ignore',
    processHtmlClass: 'problem-statement|tex2jax_process'
  },
  startup: {
    typeset: false
  }
};
