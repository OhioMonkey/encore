import type { Metadata } from "next";
import { BrowseView } from "@/components/browse-view";

export const metadata: Metadata = { title: "Browse" };

const MORE = [
  {
    name: "CareerOneStop scholarship finder",
    url: "https://www.careeronestop.org/Toolkit/Training/find-scholarships.aspx",
    about: "The US Department of Labor's search for scholarships and grants.",
  },
  {
    name: "FAFSA",
    url: "https://studentaid.gov/h/apply-for-aid/fafsa",
    about: "The form for US federal college aid. You fill it out in 12th grade and every year of college.",
  },
  {
    name: "USAJOBS for students",
    url: "https://www.usajobs.gov/help/working-in-government/unique-hiring-paths/students/",
    about: "Internships and jobs in the US government.",
  },
  {
    name: "Apprenticeship.gov",
    url: "https://www.apprenticeship.gov/apprenticeship-job-finder",
    about: "Paid jobs in the US that train you as you work.",
  },
  {
    name: "Mastersportal",
    url: "https://www.mastersportal.com/scholarships/",
    about: "Scholarships for studying abroad.",
  },
  {
    name: "Catch That Scholarship",
    url: "https://catchthatscholarship.com/tools/scholarships/",
    about: "Scholarships for studying abroad.",
  },
  {
    name: "International Scholarships",
    url: "https://www.internationalscholarships.com/",
    about: "Scholarships for studying abroad.",
  },
];

export default function BrowsePage() {
  return (
    <>
      <h1 className="mb-6">Browse everything</h1>
      <BrowseView />
      <section aria-labelledby="more" className="panel mt-8">
        <h2 id="more">More places to look</h2>
        <p className="mt-2">
          Nobody can list everything, and we don&apos;t either. Ask your school counselor or library about
          local scholarships too. We haven&apos;t checked what these sites list, so confirm every rule on the
          official page.
        </p>
        <ul className="mt-3 grid gap-3">
          {MORE.map(({ name, url, about }) => (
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
              <span className="block text-soft">{about}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
