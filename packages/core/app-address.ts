// Recap exports always point to the public app, even when a journal is opened from a private share URL.
const address = new URL(
  process.env.NEXT_PUBLIC_APP_URL ||
    "https://my-bird-year-wrapped.riangouws.chatgpt.site/",
);
if (
  address.protocol !== "https:" ||
  address.username ||
  address.password ||
  address.pathname !== "/" ||
  address.search ||
  address.hash
)
  throw new Error("NEXT_PUBLIC_APP_URL must be a public HTTPS origin.");
export const appURL = address.origin + "/";
export const appHost = address.host;
