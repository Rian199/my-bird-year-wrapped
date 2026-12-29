import PhotoPortal from "../../apps/web/PhotoPortal";
import { sitePath } from "../../packages/core/app-address";
import type { Metadata } from "next";
import { birdArtwork } from "../../packages/core/photos";
export const metadata: Metadata = {
  title: "Contribute a photo · My Bird Year Wrapped",
  description: "Help birders put real birds and feathers in their recaps.",
};
const form =
  "https://github.com/Rian199/my-bird-year-wrapped/issues/new?template=photo.yml";
export default function ContributePhotos() {
  if (
    process.env.NEXT_PUBLIC_CLOUD_PHOTOS === "true" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  )
    return <PhotoPortal />;
  const artwork = birdArtwork("Northern Cardinal")!;
  const reference =
    artwork.references.find((url) => url.includes("/photos/")) ??
    artwork.references[0];
  return (
    <>
      <header className="mast">
        <a className="brand" href={sitePath("/")}>
          My Bird Year Wrapped
        </a>
      </header>
      <main className="photo-invitation">
        <figure>
          <img
            src={artwork.url}
            alt="An illustrated Northern Cardinal with its whole crest, tail and feet"
          />
          <figcaption>
            Northern Cardinal ·{" "}
            <a href={reference}>AI illustration reference</a>
          </figcaption>
        </figure>
        <section>
          <h1>Your photos belong here.</h1>
          <p>
            We launched with a mix of computer-generated artwork and openly
            licensed photographs. We’d love birders to supply every bird and
            feather photo in My Bird Year Wrapped.
          </p>
          <p>
            Have a sharp shot of a bird you know well, or a feather you can
            confidently identify? Send the photograph, the species name, and how
            you’d like to be credited.
          </p>
          <a className="primary" href={form}>
            Submit a photo on GitHub
          </a>
          <p className="submission-note">
            Submissions are public and require a free GitHub account. Link to a
            photo or attach one. First remove any location saved in the photo
            and avoid naming the exact spot.
          </p>
          <details>
            <summary>Licensing and review</summary>
            <p>
              We accept photographs dedicated to the public domain. If you took
              the photo, read the{" "}
              <a href="https://creativecommons.org/publicdomain/zero/1.0/">
                CC0 dedication
              </a>{" "}
              before submitting it. If the original is already in the public
              domain, include the collection’s rights statement. Accepted images
              can appear in the app and in recaps people download and share.
            </p>
            <p>
              We review identification, image quality and permission before
              including a photo. For a feather, please tell us what establishes
              the species. A field observation or museum specimen link is
              especially helpful.
            </p>
          </details>
        </section>
      </main>
    </>
  );
}
