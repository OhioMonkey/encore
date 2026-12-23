/** Opens a resume in the browser and returns its words. The file never leaves the device. */

const MAX_BYTES = 10 * 1024 * 1024;

/** A problem we can explain to the student. */
export class FileProblem extends Error {}

export async function readResumeFile(file: File): Promise<string> {
  if (file.size > MAX_BYTES) throw new FileProblem("That file is over 10 MB. Try a smaller one.");
  const name = file.name.toLowerCase();
  let text: string;
  if (name.endsWith(".pdf")) text = await readPdf(file);
  else if (name.endsWith(".docx")) text = await readDocx(file);
  else if (name.endsWith(".txt")) text = await file.text();
  else
    throw new FileProblem(
      "We can read PDF, Word (.docx) and text files. Save it as one of those and try again.",
    );
  if (text.trim().length < 40)
    throw new FileProblem(
      "We couldn't find any words in that file. If it's a photo or a scan, paste the text instead.",
    );
  return text;
}

async function readPdf(file: File) {
  const { getDocumentProxy } = await import("unpdf"); // Only downloaded when someone adds a PDF.
  const pdf = await getDocumentProxy(new Uint8Array(await file.arrayBuffer()));
  const pages: string[] = [];
  for (let n = 1; n <= Math.min(pdf.numPages, 10); n++) {
    const { items } = await (await pdf.getPage(n)).getTextContent();
    const lines = [{ text: "", size: 0 }];
    for (const item of items) {
      if (!("str" in item)) continue;
      const line = lines[lines.length - 1];
      line.text += item.str;
      if (item.str.trim()) line.size = Math.max(line.size, item.height);
      if (item.hasEOL) lines.push({ text: "", size: 0 });
    }
    pages.push((n === 1 ? hideName(lines) : lines).map((l) => l.text).join("\n"));
  }
  return pages.join("\n");
}

/**
 * The biggest line on page one is nearly always the person's name. A "Summary" title goes in its
 * place, so the name and the lines under it aren't collected, even in LinkedIn's two-column layout.
 */
export function hideName(lines: { text: string; size: number }[]) {
  const written = lines.filter((l) => l.text.trim());
  const biggest = Math.max(...written.map((l) => l.size));
  const names = written.filter((l) => l.size > biggest - 0.5);
  if (names.length > 2 || names.length === written.length) return lines;
  return lines.map((l) => (names.includes(l) ? { ...l, text: "Summary" } : l));
}

async function readDocx(file: File) {
  const { unzipSync, strFromU8 } = await import("fflate");
  const part = "word/document.xml";
  const files = unzipSync(new Uint8Array(await file.arrayBuffer()), {
    filter: (f) => f.name === part && f.originalSize < 3 * MAX_BYTES,
  });
  if (!files[part]) throw new FileProblem("We couldn't open that Word file. Save it as a PDF and try again.");
  return docxText(strFromU8(files[part]));
}

/** A Word file is XML inside a zip. Paragraphs, line breaks and tabs become plain text. */
export const docxText = (xml: string) =>
  xml
    .replace(/<w:(tab|br|cr)\b[^>]*>/g, (_, tag) => (tag === "tab" ? " " : "\n"))
    .replace(/<\/w:p>/g, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

type Repo = { name: string; description: string | null; language: string | null; fork: boolean };

/** Asks GitHub for someone's public projects. Only the username is sent, and only to GitHub. */
export async function readGitHub(username: string): Promise<{ projects: string[]; text: string }> {
  const name = username
    .trim()
    .replace(/^@/, "")
    .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
    .replace(/\/.*$/, "");
  if (!/^[a-z\d](-?[a-z\d]){0,38}$/i.test(name))
    throw new FileProblem("That doesn't look like a GitHub username.");
  const response = await fetch(`https://api.github.com/users/${name}/repos?sort=pushed&per_page=30`).catch(
    () => null,
  );
  if (response?.status === 404) throw new FileProblem("GitHub doesn't have that username.");
  if (!response?.ok) throw new FileProblem("GitHub didn't answer. Try again in a few minutes.");
  const own = ((await response.json()) as Repo[]).filter((r) => !r.fork);
  if (own.length === 0) throw new FileProblem("That account has no public projects of its own.");
  const projects = own
    .slice(0, 5)
    .map((r) => [r.name, r.description, r.language && `(${r.language})`].filter(Boolean).join(" "))
    .map((p) => p.slice(0, 160));
  return { projects, text: `coding ${projects.join(" ")}` };
}
