// Public links name the app, independent of the current journal or its share token.
const address = new URL(
  process.env.NEXT_PUBLIC_APP_URL ||
    "https://rian199.github.io/my-bird-year-wrapped/",
);
if (
  address.protocol !== "https:" ||
  address.username ||
  address.password ||
  address.search ||
  address.hash
)
  throw new Error(
    "NEXT_PUBLIC_APP_URL must be a public HTTPS website address.",
  );
export const appURL = address.href.replace(/\/?$/, "/");
export const appAddressLabel = (address.host + address.pathname).replace(
  /\/$/,
  "",
);

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
export function sitePath(path: string) {
  return basePath + path;
}
