import { layout, type Layout } from "./layout";
export function lifecycle(
  canvas: WechatMinigame.Canvas,
  c: CanvasRenderingContext2D,
  suspend: () => void,
  refresh: (box: Layout) => void,
  step: () => void,
) {
  let hidden = false;
  function resize() {
    const box = layout(
      wx.getWindowInfo(),
      wx.getMenuButtonBoundingClientRect?.()?.bottom ?? 0,
    );
    canvas.width = Math.round(box.w * box.ratio);
    canvas.height = Math.round(box.h * box.ratio);
    c.scale(box.ratio, box.ratio);
    refresh(box);
  }
  wx.onHide(() => {
    hidden = true;
    suspend();
  });
  wx.onShow(() => {
    hidden = false;
    resize();
  });
  wx.onWindowResize(() => {
    suspend();
    if (!hidden) resize();
  });
  function frame() {
    if (!hidden) step();
    requestAnimationFrame(frame);
  }
  resize();
  requestAnimationFrame(frame);
  return () => !hidden;
}
