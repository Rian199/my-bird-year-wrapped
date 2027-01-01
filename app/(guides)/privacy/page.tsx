import type { Metadata } from "next";
import { sitePath } from "../../../packages/core/app-address";
import { accounts, cloudPhotos, Contact, Introduction } from "../guide";
import styles from "../guide.module.css";

export const metadata: Metadata = {
  title: "Privacy and data · My Bird Year Wrapped",
  description:
    "What stays on your device, what appears in a recap, and how to remove your data.",
};

export default function Privacy() {
  return (
    <>
      <Introduction title="Privacy and data">
        Your sightings file stays on your device when you use the journal as a
        guest. Check each recap before you share it.
      </Introduction>
      <div className={styles.body}>
        <nav aria-label="Privacy topics">
          <a href="#device">On your device</a>
          {accounts && <a href="#account">In your account</a>}
          <a href="#sharing">What you share</a>
          <a href="#remove">Download or delete</a>
          <a href="#services">Services we use</a>
          <a href="#contact">Contact</a>
          <a href={sitePath("/help/")}>Help with the app</a>
        </nav>
        <div>
          <section id="device">
            <h2>On your device</h2>
            <p>
              As a guest, you can work in this tab or choose{" "}
              <strong>Keep on this device</strong> to save your journal in this
              browser. Anyone using the same browser profile could open a saved
              journal. On a shared device, avoid saving a copy and close the tab
              when you finish.
            </p>
            <p>
              The sample journal uses fictional sightings. It saves preferences,
              favourites and notes in your browser. Keep real notes out of the
              sample. Original Merlin audio stays on your device.
            </p>
          </section>
          {accounts && (
            <section id="account">
              <h2>In your account</h2>
              <p>
                Signing in uses your email and saves a session in this browser.
                It doesn’t upload a guest journal. Choose{" "}
                <strong>Save to my account</strong> to upload your sightings
                file for processing. It may contain precise locations, dates,
                notes and checklist IDs.
              </p>
              <p>
                A background service processes the file. Your saved journal,
                notes, settings and media details sync to your account. The
                service removes raw uploads after processing, clears abandoned
                uploads after about a day and expires unactivated previews after
                24 hours. Cleanup can be delayed if the service is offline.
              </p>
              <p>
                Adding a personal photo to a card uses a local copy.{" "}
                {cloudPhotos
                  ? "If you choose to save a photo privately, a processed copy and its card assignments are stored in your account. Contributing a copy for public use is a separate choice."
                  : "The photo stays on your device until you export or share it."}
              </p>
            </section>
          )}
          <section id="sharing">
            <h2>What you share</h2>
            <p>
              <strong>Exact dates start on.</strong> Turn off{" "}
              <strong>Show exact dates</strong> in the review to hide the day.
              Place names and regional standings start off. Check every card and
              photo for sensitive birds, captions or landmarks. Even a date and
              species together can identify a sighting.
            </p>
            <p>
              Private journal notes stay out of recaps. Downloaded images and
              videos can include your chosen photos. Files you send to another
              app are subject to that service’s privacy settings.
            </p>
            {accounts && (
              <p>
                Anyone with a published recap link can view it or pass it on.
                The link omits personal photos. Choose{" "}
                <strong>My account → Revoke link</strong> to stop access. This
                cannot recall screenshots or files people already saved.
              </p>
            )}
            <p>
              {cloudPhotos
                ? "Approved contributions can appear publicly with your chosen credit. Withdrawing one affects future releases. Previously shared copies may remain."
                : "Photo submissions through GitHub are public. Remove the location saved in the photo and any sensitive place names before submitting."}
            </p>
          </section>
          <section id="remove">
            <h2>Download or delete</h2>
            <p>
              For a guest journal, open{" "}
              <strong>{accounts ? "Sign in" : "Your journal"}</strong> at the
              top right. {accounts && "You don’t need to sign in. "}Choose{" "}
              <strong>Download journal data</strong> or{" "}
              <strong>Clear device data</strong>. A replacement journal keeps
              the previous version for up to seven days.
            </p>
            {accounts && (
              <p>
                Under <strong>My account</strong>, choose{" "}
                <strong>Download account data</strong> before you delete
                anything. Confirming <strong>Delete account</strong> revokes
                your links immediately and queues your private files and login
                for deletion. Signing out or deleting an account leaves guest
                data on your device.
              </p>
            )}
            <p>
              To remove all local copies, clear this site’s data in your browser
              and delete any downloaded files separately. Clearing site data
              also removes saved preferences and local photos. Save anything you
              need first.
            </p>
          </section>
          <section id="services">
            <h2>Services we use</h2>
            <p>
              <a
                href="https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#data-collection"
                rel="noreferrer"
              >
                GitHub Pages
              </a>{" "}
              hosts the site and records visitor IP addresses for security.
              Loading artwork can tell the host which image your browser
              requested.
            </p>
            {accounts && (
              <>
                <p>
                  Supabase handles sign-in and private storage in Sydney.
                  Resend delivers account emails. We process account imports
                  on AWS in Sydney or on the project owner’s computer.
                  Healthchecks.io receives job status signals without your
                  sightings or account details.
                </p>
                <h3>Backups and deletion</h3>
                <p>
                  We use encrypted nightly backups to recover account records,
                  saved journals{cloudPhotos ? ", photos and contributions" : ""}
                  {" "}after a failure. Cloudflare R2 may store these backups
                  outside Australia. We exclude raw sightings uploads and
                  active sign-in sessions.
                </p>
                <p>
                  We keep the latest two verified backups, seven daily copies
                  and four weekly copies. These can overlap. Deleted data may
                  remain in older backups until they expire. If we restore a
                  backup, we check for later deletions, withdrawals and revoked
                  links before reopening access.
                </p>
              </>
            )}
          </section>
          <Contact />
        </div>
      </div>
    </>
  );
}
