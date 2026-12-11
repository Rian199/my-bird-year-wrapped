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
    const current = () => document.querySelector("canvas[data-card]");
    const button = (label) =>
      [...document.querySelectorAll("button")].find(
        (b) => b.textContent.trim() === label,
      );
    const wait = () =>
      ready(() => current() && button("Save this card")?.disabled === false);
    await wait();
    const style = document
      .querySelector(".themes [aria-pressed=true]")
      .textContent.trim();
    if (style !== "Field Journal") throw Error("Unexpected default " + style);
    for (let n = 0; n < 30; n++) {
      await wait();
      const c = current(),
        key = c.dataset.card;
      if (
        document.documentElement.scrollWidth > innerWidth ||
        c.width !== 1080 ||
        c.height !== 1920
      )
        throw Error("Layout " + key);
      c.scrollIntoView({ block: "center", behavior: "instant" });
      await delay(350);
      send({
        key,
        style,
        width: innerWidth,
        height: innerHeight,
        label: c.getAttribute("aria-label"),
        png: c.toDataURL(),
      });
      await ready(() => window.lastSnapshot === key);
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
