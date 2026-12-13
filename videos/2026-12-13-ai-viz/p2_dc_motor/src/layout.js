// Fits the Anatomy card (and its legend) into a 1920x1080 frame on the channel's dark ground.
// Runs in the page. Returns the scene transform so callers can map card px to screen px.
export const FIT = String.raw`(() => {
  document.documentElement.style.background = '#0E0E10';
  document.body.style.background = '#0E0E10';
  document.body.style.overflow = 'hidden';
  const page = document.querySelector('.iso-page');
  page.style.margin = '0';
  page.style.position = 'absolute';
  page.style.left = '0'; page.style.top = '0';
  page.style.width = '720px';
  const cap = document.querySelector('.iso-caption'); if (cap) cap.style.display = 'none';
  const legend = document.querySelector('.iso-legend'); if (legend) { legend.style.fontSize = '12.5px'; }
  const pr = document.querySelector('.iso-plate').getBoundingClientRect();
  const lg = legend ? legend.getBoundingClientRect() : pr;
  const r = { left: Math.min(pr.left, lg.left), top: pr.top, width: Math.max(pr.right, lg.right) - Math.min(pr.left, lg.left), height: Math.max(pr.bottom, lg.bottom) - pr.top };
  const s = Math.min(1860 / r.width, 1040 / r.height);
  const ox = (1920 - r.width * s) / 2 - r.left * s, oy = (1080 - r.height * s) / 2 - r.top * s;
  let cam = document.getElementById('cam');
  if (!cam) { cam = document.createElement('div'); cam.id = 'cam'; page.parentNode.insertBefore(cam, page); cam.appendChild(page); }
  cam.style.cssText = 'position:absolute;left:0;top:0;width:1920px;height:1080px;transform-origin:0 0;';
  page.style.transformOrigin = '0 0';
  page.style.transform = 'translate(' + ox + 'px,' + oy + 'px) scale(' + s + ')';
  window.__fit = { s, ox, oy, w: r.width, h: r.height };
  return window.__fit;
})()`;
