// Small behaviours for the project page. No dependencies.
(function () {
  'use strict';

  // ---- Video slots -------------------------------------------------------
  // Footage is added to the repository by hand (see static/videos/README.md).
  // Until a file exists, its slot shows a labelled placeholder instead.
  document.querySelectorAll('.video-slot').forEach(function (slot) {
    var video = slot.querySelector('video');
    if (!video) return;
    var label = document.createElement('div');
    label.className = 'slot-label';
    label.innerHTML = slot.getAttribute('data-label') || 'Video';
    var file = document.createElement('div');
    file.className = 'slot-file';
    file.textContent = slot.getAttribute('data-file') || '';

    function showEmpty() {
      if (slot.classList.contains('is-empty')) return;
      slot.classList.add('is-empty');
      slot.appendChild(label);
      slot.appendChild(file);
    }
    function showVideo() {
      slot.classList.remove('is-empty');
      if (label.parentNode) slot.removeChild(label);
      if (file.parentNode) slot.removeChild(file);
      if (slot.classList.contains('is-clip')) {
        // caption under looping clips, since they have no controls
        if (!slot.nextElementSibling || !slot.nextElementSibling.classList.contains('clip-caption')) {
          var cap = document.createElement('div');
          cap.className = 'clip-caption';
          cap.innerHTML = slot.getAttribute('data-label') || '';
          slot.insertAdjacentElement('afterend', cap);
        }
      }
    }
    video.addEventListener('error', showEmpty);
    video.addEventListener('loadedmetadata', showVideo);
    if (video.error || video.networkState === 3 /* NETWORK_NO_SOURCE */) showEmpty();
  });

  // Looping clips play only while on screen, and not at all if the visitor
  // asked for reduced motion.
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reduceMotion) {
    var clipObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var v = entry.target;
        if (entry.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
        else v.pause();
      });
    }, { threshold: 0.4 });
    document.querySelectorAll('.video-slot.is-clip video').forEach(function (v) { clipObserver.observe(v); });
  } else {
    document.querySelectorAll('.video-slot.is-clip video').forEach(function (v) { v.controls = true; });
  }

  // ---- CAD viewer controls ----------------------------------------------
  function initViewer(viewer) {
    var wrap = viewer.closest('.viewer-wrap');
    if (!wrap) return;
    var toggle = wrap.querySelector('.js-rotate-toggle');
    var reset = wrap.querySelector('.js-reset-view');
    var homeOrbit = viewer.getAttribute('camera-orbit') || 'auto auto auto';
    if (reduceMotion) viewer.autoRotate = false;

    function paint() {
      if (!toggle) return;
      var on = viewer.autoRotate, name = on ? 'Pause rotation' : 'Resume rotation';
      toggle.innerHTML = on
        ? '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5v14M16 5v14" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>'
        : '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>';
      toggle.setAttribute('aria-label', name); toggle.title = name;
      toggle.setAttribute('aria-pressed', viewer.autoRotate ? 'true' : 'false');
    }
    if (toggle) toggle.addEventListener('click', function () { viewer.autoRotate = !viewer.autoRotate; paint(); });
    if (reset) reset.addEventListener('click', function () {
      viewer.cameraOrbit = '';           // re-applying the same value is ignored, so clear first
      viewer.cameraTarget = '';
      viewer.fieldOfView = '';
      viewer.updateComplete.then(function () {
        viewer.resetTurntableRotation(0);
        viewer.cameraOrbit = homeOrbit;
        viewer.cameraTarget = 'auto auto auto';
        viewer.fieldOfView = 'auto';
      });
    });
    paint();
  }
  if (window.customElements && customElements.whenDefined) {
    customElements.whenDefined('model-viewer').then(function () {
      document.querySelectorAll('model-viewer').forEach(initViewer);
    });
  }

  // ---- Copy BibTeX -------------------------------------------------------
  var copyBtn = document.querySelector('.js-copy-bibtex');
  var bib = document.getElementById('bibtex-text');
  if (copyBtn && bib) {
    copyBtn.addEventListener('click', function () {
      var text = bib.textContent;
      function done() { copyBtn.textContent = 'Copied'; setTimeout(function () { copyBtn.textContent = 'Copy'; }, 1600); }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var range = document.createRange(); range.selectNodeContents(bib);
        var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(range);
        try { document.execCommand('copy'); done(); } catch (e) {}
      }
    });
  }
})();
