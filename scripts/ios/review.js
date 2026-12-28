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
      ready(() => current() && button("Save picture")?.disabled === false);
    if (location.pathname === "/sample/") {
      await ready(() => button("Customise & export"));
      button("Customise & export").click();
      await ready(() => button("Save current picture")?.disabled === false);
      const canvas = document.querySelector(".proof canvas");
      const toggle = document.querySelector(".previewToggle");
      const dates = document.querySelector(".privacyState");
      const visible = (el) => {
        const box = el.getBoundingClientRect();
        return box.width > 0 && box.top >= 0 && box.bottom <= innerHeight;
      };
      if (
        !visible(canvas) ||
        canvas.width !== 1080 ||
        canvas.height !== 1920 ||
        !visible(dates) ||
        !dates.textContent.includes("Exact dates on") ||
        !visible(button("Save current picture"))
      )
        throw Error("Sample preview, privacy or picture save unavailable");
      const original = canvas.getBoundingClientRect().height;
      toggle.click();
      await ready(() => toggle.getAttribute("aria-expanded") === "true");
      if (canvas.getBoundingClientRect().height <= original)
        throw Error("Sample preview did not enlarge");
      toggle.click();
      await ready(() => toggle.getAttribute("aria-expanded") === "false");
      const key = "sample-preview";
      send({
        key,
        width: innerWidth,
        height: innerHeight,
        png: canvas.toDataURL(),
      });
      await ready(() => window.lastSnapshot === key);
      send({ done: true });
      return;
    }
    await ready(
      () =>
        !document.querySelector(".style-startup") &&
        document.querySelector(".welcome-import h2")?.textContent ===
          "Start with eBird or Merlin",
    );
    if (current() || !document.querySelector('input[type="file"]'))
      throw Error("Expected the import screen on first visit");
    const sample = document.querySelector('a[href="/sample/#recaps"]');
    if (!sample) throw Error("Missing sample recap link");
    const sampleURL = sample.href;
    document.querySelector('a[href="#demo"]').click();
    await wait();
    if (!current().getAttribute("aria-label")?.includes("Sample recap"))
      throw Error("Missing sample label on the demo");
    const selectedStyle = () =>
      document.querySelector(".themes [aria-pressed=true] .theme-art").dataset
        .style;
    const style = selectedStyle();
    if (style !== "Leafy Journal") throw Error("Unexpected default " + style);

    async function capture(key) {
      const canvas = current();
      if (
        document.documentElement.scrollWidth > innerWidth ||
        canvas.width !== 1080 ||
        canvas.height !== 1920
      )
        throw Error("Layout " + key);
      canvas.scrollIntoView({ block: "center", behavior: "instant" });
      // Let WebKit present the newly rendered surface before taking the screenshot.
      await new Promise((resolve) =>
        requestAnimationFrame(() => requestAnimationFrame(resolve)),
      );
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

    for (const theme of ["Field Journal", "Watercolour", style]) {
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
          theme === "Field Journal" ? "field-cover" : "watercolour-cover",
        );
    }
    for (let n = 0; n < 30; n++) {
      await wait();
      // Consecutive milestones share a card type, but have different artwork.
      const { card, renderKey } = current().dataset;
      await capture(String(n + 1).padStart(2, "0") + "-" + card);
      const next = document.querySelector(".next");
      if (next.disabled) break;
      next.click();
      await ready(() => current() && current().dataset.renderKey !== renderKey);
    }
    // A new WKNavigationDelegate callback runs the sample checks above.
    location.assign(sampleURL);
  } catch (error) {
    send({ error: String(error) });
  }
})();
