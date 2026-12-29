import type { Metadata } from "next";
import { sitePath } from "../../../packages/core/app-address";
import { accounts, Contact, Introduction } from "../guide";
import styles from "../guide.module.css";

export const metadata: Metadata = {
  title: "Help · My Bird Year Wrapped",
  description:
    "Find your eBird file, open a Merlin life list, save a recap and get help.",
};

export default function Help() {
  return (
    <>
      <Introduction title="Help">
        Use your own records or{" "}
        <a href={sitePath("/sample/")}>try the sample journal</a> with fictional
        sightings from south-west WA.
      </Introduction>
      <div className={styles.body}>
        <nav aria-label="Help topics">
          <a href="#import">Find your file</a>
          <a href="#recap">Save a recap</a>
          <a href="#journal">Find your journal</a>
          <a href="#contact">Get help</a>
          <a href={sitePath("/privacy/")}>Privacy and data</a>
        </nav>
        <div>
          <section id="import">
            <h2>Find your file</h2>
            <p>
              Request your records from{" "}
              <a href="https://ebird.org/downloadMyData" rel="noreferrer">
                eBird’s download page
              </a>
              . If you use Merlin, sign in there with your Merlin account. Only
              birds saved to your life list are included.
            </p>
            <p>
              Follow the link in your eBird email and save the file to your
              device. Return to the journal and select it from Downloads. If it
              opened as a folder, choose <strong>MyEBirdData.csv</strong>{" "}
              inside.
            </p>
            <details>
              <summary>Why are checklists or hours missing?</summary>
              <p>
                A Sightings List makes a shorter recap. For checklist totals and
                time in the field, request the full{" "}
                <strong>Download My Data</strong> export. Check the selected
                year and open <strong>View import details</strong> for excluded
                records.
              </p>
            </details>
            <details>
              <summary>Why won’t my file open?</summary>
              <p>
                Use the original eBird download (ZIP or CSV) with your
                sightings. Your browser can open files up to 100 MB.{" "}
                {accounts &&
                  "Account uploads have a 50 MB limit. Choose Use in this browser only for larger files. "}
                For a Merlin sound recording (WAV) or a Macaulay Library
                spreadsheet (CSV), open <strong>Other files</strong>.
              </p>
            </details>
          </section>
          <section id="recap">
            <h2>Save a recap</h2>
            <p>
              Choose <a href={sitePath("/sample/#recaps")}>Play sample recap</a>{" "}
              on the home page or <strong>Recaps</strong> in the sample journal.
              Select <strong>Customise &amp; export</strong>. On a phone, tap
              the preview to enlarge it. Check <strong>Privacy</strong>, then
              choose <strong>Save current picture</strong> or, if available,{" "}
              <strong>Share pictures</strong>.
            </p>
            <p>
              For your own sightings, choose <strong>View my recap</strong>. You
              can also practise in the{" "}
              <a href={sitePath("/#demo")}>Sample recap editor</a>. Choose the
              cards and select <strong>Share as a Story</strong> or{" "}
              <strong>Share as a Post</strong>. Under{" "}
              <strong>Privacy options</strong>, check the dates and places
              before saving.{" "}
              <a href={sitePath("/privacy/#sharing")}>
                See what others can see
              </a>
              .
            </p>
            <details>
              <summary>What if a social app drops cards or crops them?</summary>
              <p>
                Try one picture first. For several pictures, open the downloaded
                file in Files or Downloads and select the pictures in number
                order. Choose Story for a full-screen picture or Post for a
                portrait or square.
              </p>
            </details>
            <details>
              <summary>What if video is unavailable or won’t play?</summary>
              <p>
                If your browser can’t make a video, save the pictures or try
                another browser. If you’ve already downloaded the video, open it
                in your phone’s video player before sharing.
              </p>
            </details>
          </section>
          <section id="journal">
            <h2>Find your journal</h2>
            <p>
              If you chose <strong>Keep on this device</strong>, use the same
              browser and profile. Private browsing or clearing site data can
              remove the saved copy. Keep your original export so you can import
              it again.
            </p>
            {accounts && (
              <details>
                <summary>I can’t sign in</summary>
                <p>
                  Use the same email address as before. Check spam and open only
                  the newest link in the browser where you requested it. Each
                  link works once. For a new password, choose{" "}
                  <strong>Sign in</strong> and then{" "}
                  <strong>Forgot password?</strong>
                </p>
                <p>
                  Save any unsaved guest work first. A guest journal is separate
                  from your account. You can still import locally if account
                  services are unavailable.
                </p>
              </details>
            )}
            <p>
              Replaced a journal by mistake?{" "}
              {accounts ? (
                <>
                  For a guest journal, open <strong>Sign in</strong> at the top
                  right. You don’t need to sign in. For a journal saved to your
                  account, open <strong>My account</strong>.{" "}
                </>
              ) : (
                <>
                  Open <strong>Your journal</strong> at the top right.{" "}
                </>
              )}
              Choose <strong>Restore previous journal</strong>. The previous
              version is available for up to seven days. If you only used this
              tab, restore it before closing or reloading the page.
            </p>
          </section>
          <Contact />
        </div>
      </div>
    </>
  );
}
