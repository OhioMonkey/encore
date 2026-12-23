import type { Metadata } from "next";
import { BrowseView } from "@/components/browse-view";

export const metadata: Metadata = { title: "Browse" };

const MORE = [
  ["Mastersportal", "https://www.mastersportal.com/scholarships/"],
  ["Catch That Scholarship", "https://catchthatscholarship.com/tools/scholarships/"],
  ["International Scholarships", "https://www.internationalscholarships.com/"],
];

export default function BrowsePage() {
  return (
    <>
      <h1 className="mb-6">Browse everything</h1>
      <BrowseView />
      <section aria-labelledby="more" className="panel mt-8">
        <h2 id="more">More places to look</h2>
        <p className="mt-2">
          These sites list many more scholarships, mostly for studying abroad. We haven&apos;t checked their
          listings, so confirm every rule on the scholarship&apos;s own page.
        </p>
        <ul className="mt-3 grid gap-1">
          {MORE.map(([name, url]) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="link inline-flex min-h-11 items-center"
              >
                {name}
                <span className="sr-only">, opens in a new tab</span>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
