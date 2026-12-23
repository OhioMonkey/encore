import { describe, expect, it } from "vitest";
import { competitions } from "@/lib/competitions";
import { docxText, hideName } from "@/lib/read-file";
import { addWins, AREAS, builds, findWins, guessGrade, guessInterests } from "@/lib/resume";
import { NOW } from "./helpers";

const RESUME = `Jordan Example
12 Maple Street, Springfield, OH 45501 · (555) 010-1234
jordan@example.com
EDUCATION
Springfield High School, Class of 2028
WORK EXPERIENCE
Cashier, Corner Market
June 2026 – Present
• Helped 80 customers a shift and trained two new hires on the
register
LEADERSHIP & ACTIVITIES
• Captain, varsity robotics team
• Marching band, clarinet
• Volunteered at the food bank
PROJECTS
• Built a Python app that tracks buses
github.com/jordan-example`;

describe("reading a resume", () => {
  const wins = findWins(RESUME);
  const inArea = (area: string) => wins.filter((w) => w.area === area).map((w) => w.text);

  it("sorts what it finds into the right parts", () => {
    expect(inArea("work")).toEqual([
      "Cashier, Corner Market",
      "Helped 80 customers a shift and trained two new hires on the register",
    ]);
    expect(inArea("leadership")).toEqual(["Captain, varsity robotics team", "Marching band, clarinet"]);
    expect(inArea("service")).toEqual(["Volunteered at the food bank"]);
    expect(inArea("projects")).toEqual(["Built a Python app that tracks buses"]);
  });

  it("never keeps a name, email, phone number, address or link", () => {
    const kept = wins.map((w) => w.text).join("\n");
    for (const secret of ["Jordan", "Maple", "555", "@", "github.com", "Springfield High"])
      expect(kept).not.toContain(secret);
    // Contact details are dropped even inside a section we do read.
    expect(findWins("Awards\nCall me at 555-010-1234\nme@example.com\nFirst place, science fair")).toEqual([
      { area: "awards", text: "First place, science fair" },
    ]);
  });

  it("hides the biggest line of a PDF, where the name is", () => {
    const line = (text: string, size: number) => ({ text, size });
    const out = hideName([
      line("Honors-Awards", 12),
      line("Debate finalist", 10),
      line("Sam Example", 26),
      line("Student", 10),
    ]);
    expect(findWins(out.map((l) => l.text).join("\n"))).toEqual([
      { area: "awards", text: "Debate finalist" },
    ]);
  });

  it("keeps section titles when they're as big as the name", () => {
    const lines = ["Sam", "Awards", "Projects", "Skills"].map((text) => ({ text, size: 20 }));
    expect(hideName([...lines, { text: "x", size: 9 }]).map((l) => l.text)).toContain("Awards");
  });

  it("doesn't repeat itself or run forever", () => {
    expect(addWins(wins, wins)).toHaveLength(wins.length);
    const many = Array.from({ length: 50 }, (_, i) => ({ area: "skills" as const, text: `Skill ${i}` }));
    expect(addWins([], many).length).toBeLessThan(10);
  });

  it("guesses interests, and always includes money for college", () => {
    expect(guessInterests(RESUME)).toEqual(expect.arrayContaining(["coding", "art", "helping", "college"]));
    expect(guessInterests("nothing here")).toEqual(["college"]);
  });

  it("only fills in a grade when the year can mean one thing", () => {
    expect(guessGrade(RESUME, NOW)).toBe("11");
    expect(guessGrade("High School, expected graduation May 2027", NOW)).toBe("12");
    expect(guessGrade("High School. Class of 2020", NOW)).toBeNull();
    expect(guessGrade("State University, class of 2028. High school 2024", NOW)).toBeNull();
    expect(guessGrade("High school, 3.8 GPA", NOW)).toBeNull();
  });

  it("reads the text inside a Word file", () => {
    expect(
      docxText("<w:p><w:t>Arts &amp; crafts</w:t></w:p><w:p><w:t>A</w:t><w:br/><w:t>B</w:t></w:p>"),
    ).toBe("Arts & crafts\nA\nB\n");
  });

  it("has something on the list for every part of a resume", () => {
    for (const a of AREAS)
      expect(competitions.filter((c) => builds(c).includes(a.id)).length, a.id).toBeGreaterThan(1);
  });
});
