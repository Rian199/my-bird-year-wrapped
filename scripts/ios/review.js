(async () => {
  const send = (x) =>
    window.webkit.messageHandlers.review.postMessage(JSON.stringify(x));
  const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  async function ready(fn) {
    for (let n = 0; n < 1200; n++) {
      if (fn()) return;
      await delay(100);
    }
    throw Error(
      "Timed out waiting for " +
        fn.toString() +
        " on " +
        (document.querySelector("canvas")?.dataset.card ?? "first render") +
        " " +
        document.body.innerText.slice(0, 500),
    );
  }
  try {
    const current = () => document.querySelector(".player canvas[data-card]");
    const button = (label) =>
      [...document.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === label,
      );
    const wait = () =>
      ready(() => current() && button("Save this card")?.disabled === false);
    await ready(
      () =>
        document.querySelector(".welcome-import h2")?.textContent ===
        "Start with eBird or Merlin",
    );
    if (current() || !document.querySelector('input[type="file"]'))
      throw Error("Expected the import screen on first visit");
    document.querySelector('a[href="#demo"]').click();
    await wait();
    if (!current().getAttribute("aria-label")?.includes("Sample recap"))
      throw Error("Missing sample label on the demo");
    const selectedStyle = () =>
      document.querySelector(".themes [aria-pressed=true] .theme-art").dataset
        .style;
    const style = selectedStyle();
    if (style !== "Field Journal") throw Error("Unexpected default " + style);

    async function capture(key) {
      const canvas = current();
      if (
        document.documentElement.scrollWidth > innerWidth ||
        canvas.width !== 1080 ||
        canvas.height !== 1920
      )
        throw Error("Layout " + key);
      canvas.scrollIntoView({ block: "center", behavior: "instant" });
      await delay(350);
      send({
        key,
        style: selectedStyle(),
        width: innerWidth,
        height: innerHeight,
        label: canvas.getAttribute("aria-label"),
        png: canvas.toDataURL(),
      });
      await ready(() => window.lastSnapshot === key);
    }

    for (const theme of ["Leafy Journal", "Watercolour", style]) {
      document
        .querySelector(`.themes [data-style="${theme}"]`)
        .closest("button")
        .click();
      await ready(
        () => JSON.parse(current()?.dataset.renderKey ?? "[]")[1] === theme,
      );
      await wait();
      if (theme !== style)
        await capture(
          theme === "Leafy Journal" ? "leafy-cover" : "watercolour-cover",
        );
    }
    for (let n = 0; n < 30; n++) {
      await wait();
      const key = current().dataset.card;
      await capture(key);
      const next = document.querySelector(".next");
      if (next.disabled) break;
      next.click();
      await ready(() => current()?.dataset.card !== key);
    }
    send({ done: true });
  } catch (error) {
    send({ error: String(error) });
  }
})();
