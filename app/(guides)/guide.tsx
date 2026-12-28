import { sitePath } from "../../packages/core/app-address";
import styles from "./guide.module.css";

export const accounts = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
);
export const cloudPhotos =
  accounts && process.env.NEXT_PUBLIC_CLOUD_PHOTOS === "true";

export function Introduction({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className={styles.intro}>
      <div>
        <h1>{title}</h1>
        <p>{children}</p>
      </div>
      <img src={sitePath("/runtime/malurus-splendens.webp")} alt="" />
    </div>
  );
}

export function Contact() {
  // This value appears in the exported HTML. Only configure a public support inbox.
  const address = process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim();
  if (address && !/^[a-z0-9_+.-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(address))
    throw Error("NEXT_PUBLIC_SUPPORT_EMAIL must be a single public mailbox.");
  return (
    <section id="contact">
      <h2>Contact and feedback</h2>
      <p>
        {address ? (
          <>
            For private help or a data request, email{" "}
            <a href={"mailto:" + address}>{address}</a>.
          </>
        ) : (
          <>
            If you’re testing by invitation, reply privately to the person who
            invited you for help with your data.
          </>
        )}{" "}
        Never send a password, sign-in link or sightings file.
      </p>
      <p>
        <a
          href="https://github.com/Rian199/my-bird-year-wrapped/issues/new?template=bug.yml"
          rel="noreferrer"
        >
          Report a bug on GitHub
        </a>{" "}
        only if you can describe it publicly. Use the sample journal and leave
        out email addresses, locations, checklist IDs and personal files.
      </p>
    </section>
  );
}
