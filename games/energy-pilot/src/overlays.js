// Gridbreaker overlays contract stub (implemented by gbup-ui lane).
// Exports GB.Overlays: openGuide, closeGuide, showPostcard, dismissPostcard, showToast, drawBadges.
(function () {
  'use strict';
  var GB = (window.GB = window.GB || {});
  GB.Overlays = {
    openGuide: function (scene, onClose) { return { close: function () { if (onClose) onClose(); } }; },
    closeGuide: function () {},
    showPostcard: function (scene, eraId, onDone) { if (onDone) onDone(); return { dismiss: function () {} }; },
    dismissPostcard: function () {},
    showToast: function (scene, text, family) { return null; },
    drawBadges: function (scene, clearedEras, x, y) { return null; }
  };
})();
