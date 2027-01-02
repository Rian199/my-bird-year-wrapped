// The iOS keyboard can pan and resize the visible area independently of
// the layout viewport. Keep focus on the original input for autofill.
export function trackAccountViewport(dialog: HTMLDialogElement) {
  const viewport = window.visualViewport;
  let frame = 0;
  function update() {
    frame = 0;
    if (!dialog.open) return;
    if (viewport && viewport.height > 0 && viewport.scale === 1) {
      dialog.style.setProperty("--account-top", viewport.offsetTop + "px");
      dialog.style.setProperty("--account-height", viewport.height + "px");
    } else {
      // Let the browser handle pinch zoom and panning.
      clearBounds();
      if (viewport) return;
    }
    const field = dialog.querySelector<HTMLInputElement>(
      ".auth-form input:focus",
    );
    const body = field?.closest<HTMLElement>(".dialog-body");
    if (!field || !body) return;

    // Scroll only the form, never the journal behind the modal.
    const bounds = body.getBoundingClientRect();
    const label = field.closest("label") ?? field;
    const target = label.offsetHeight + 16 <= bounds.height ? label : field;
    const rect = target.getBoundingClientRect();
    if (rect.bottom > bounds.bottom - 8)
      body.scrollTop += rect.bottom - bounds.bottom + 8;
    else if (rect.top < bounds.top + 8)
      body.scrollTop += rect.top - bounds.top - 8;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }
  function clearBounds() {
    dialog.style.removeProperty("--account-top");
    dialog.style.removeProperty("--account-height");
  }
  schedule();
  dialog.addEventListener("focusin", schedule);
  viewport?.addEventListener("resize", schedule);
  viewport?.addEventListener("scroll", schedule);
  window.addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(frame);
    dialog.removeEventListener("focusin", schedule);
    viewport?.removeEventListener("resize", schedule);
    viewport?.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
    clearBounds();
  };
}
