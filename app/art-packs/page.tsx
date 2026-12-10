import type { Metadata } from "next";
import { sitePath } from "../../packages/core/app-address";
import packs from "../../packages/core/country-packs.json";
import sources from "../../packages/core/country-photos.json";

export const metadata: Metadata = {
  title: "Bird photo packs · My Bird Year Wrapped",
  description: "Eight native bird photographs for each of 20 countries.",
};
const photos = sources as Record<
  string,
  {
    name: string;
    file: string;
    photo: string;
    source: string;
  }
>;
export default function ArtPacks() {
  return (
    <>
      <header className="mast">
        <a className="brand" href={sitePath("/")}>
          My Bird Year Wrapped
        </a>
        <a href={sitePath("/contribute/")}>Contribute a photo</a>
      </header>
      <main className="main">
        <h1>Bird photo packs</h1>
        <p>Eight native species per country · CC0 photographs</p>
        <p>Source photographs and available transparent cutouts.</p>
        <details className="pack-method">
          <summary>Country selection</summary>
          <p>
            The top 20 countries by eBird contributors in a published snapshot
            through February 2025. Counts include visitors.
          </p>
          <p>
            <a href={packs.ranking.paper}>Study</a> ·{" "}
            <a href={packs.ranking.data}>Country data</a>
          </p>
          <table>
            <thead>
              <tr>
                <th>Country</th>
                <th>Contributors</th>
              </tr>
            </thead>
            <tbody>
              {packs.countries.map((country) => (
                <tr key={country.code}>
                  <th>{country.name}</th>
                  <td>{country.users.toLocaleString("en")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
        <div className="country-packs">
          {packs.countries.map((country) => (
            <article key={country.code}>
              <h2>{country.name}</h2>
              <a
                className="pack-download"
                href={sitePath("/packs/" + country.code.toLowerCase() + ".zip")}
                download
              >
                Download pack
              </a>
              <details>
                <summary>View birds</summary>
                <div className="pack-birds">
                  {country.species.map((scientific) => {
                    const bird = photos[scientific];
                    return (
                      <figure key={scientific}>
                        <a href={bird.photo} target="_blank" rel="noreferrer">
                          <img
                            loading="lazy"
                            src={sitePath(
                              "/art/photographs/" + bird.file + ".webp",
                            )}
                            alt={bird.name}
                          />
                        </a>
                        <figcaption>
                          {bird.name}
                          <span>{scientific}</span>
                        </figcaption>
                      </figure>
                    );
                  })}
                </div>
              </details>
            </article>
          ))}
        </div>
      </main>
    </>
  );
}
