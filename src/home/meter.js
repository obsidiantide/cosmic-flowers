/* /?fps shows how smoothly the page runs on this device */
export function showMeter(renderer, detail, calm) {
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info')
  const card = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'unknown card'
  const box = document.body.appendChild(document.createElement('pre'))
  box.style.cssText = 'position:fixed;left:12px;bottom:12px;z-index:99;margin:0;padding:10px 14px;border-radius:10px;background:#000c;color:#fff;font:13px/1.5 monospace;pointer-events:none'
  let last = 0, since = 0, n = 0, worst = 0
  requestAnimationFrame(function tick(t) {
    requestAnimationFrame(tick)
    if (last) { n++; worst = Math.max(worst, t - last) }
    last = t
    if (t - since < 500) return
    box.textContent = `${Math.round((n * 1000) / (t - since))} fps, longest frame ${worst.toFixed(0)} ms\nsharpness in motion ${Math.round((detail.moving / detail.screen) * 100)}% of the screen, system animations ${calm ? 'off' : 'on'}\n${card}`
    since = t
    n = worst = 0
  })
}
