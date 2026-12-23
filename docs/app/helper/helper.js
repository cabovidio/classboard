/* ClassBoard helper: runs inside the slides (and videos inside them) shown in ClassBoard.
   The browser doesn't let ClassBoard see keys pressed inside another website's frame, so this passes
   on just two of them: B or . (Eyes on me) and F5 (full screen). Everything else, including next and
   back, stays with the slides. It does nothing unless the page around it is ClassBoard: it asks first,
   and only ClassBoard answers. It reads no page content and sends nothing anywhere else. */
(function () {
  if (window === window.top) return;            // only inside a frame
  let inClassBoard = false;
  const ask = () => { try { window.top.postMessage({ source: 'classboard-helper', type: 'ping' }, '*'); } catch (e) {} };
  window.addEventListener('message', e => {
    if (e.source === window.top && e.data && e.data.source === 'classboard' && e.data.type === 'pong') inClassBoard = true;
  });
  ask(); setTimeout(ask, 1000); setTimeout(ask, 3000);

  window.addEventListener('keydown', e => {
    if (!inClassBoard || e.ctrlKey || e.altKey || e.metaKey) return;
    const t = e.target;
    if (t && t.closest && t.closest('input, textarea, select, [contenteditable="true"]')) return;
    let key = null;
    if (e.key === 'F5') key = 'F5';
    else if (e.key === 'b' || e.key === 'B' || e.key === '.') key = 'eyes';
    if (!key) return;
    e.preventDefault(); e.stopImmediatePropagation();   // ClassBoard does it instead (and F5 doesn't reload)
    window.top.postMessage({ source: 'classboard-helper', type: 'key', key }, '*');
  }, true);
})();
