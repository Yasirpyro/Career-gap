import { load } from "cheerio";
import { RouteError } from "@/lib/ai/errors";
import { fetchJobPage } from "./fetch";
import { importJobOutputSchema } from "./contracts";

const clean = (value: string) => value.replace(/\s+/g, " ").trim();

export function extractPageText(html: string): string {
  const $ = load(html);
  const jobs: Record<string, unknown>[] = [];
  function visit(value: unknown) {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    if (
      record["@type"] === "JobPosting" ||
      (Array.isArray(record["@type"]) && record["@type"].includes("JobPosting"))
    )
      jobs.push(record);
    if (record["@graph"]) visit(record["@graph"]);
  }
  $("script[type='application/ld+json']").each((_, element) => {
    try {
      visit(JSON.parse($(element).text()));
    } catch {
      /* Ignore malformed page metadata. */
    }
  });
  if (jobs.length > 1)
    throw new RouteError(
      "INVALID_INPUT",
      "This page lists multiple jobs. Open one job listing or paste its description.",
      422,
    );
  if (jobs.length === 1) {
    const job = jobs[0];
    const organization = job.hiringOrganization;
    const company =
      organization && typeof organization === "object" && "name" in organization
        ? organization.name
        : "";
    const parts = [
      job.title,
      company,
      job.description,
      job.skills,
      job.qualifications,
      job.educationRequirements,
      job.experienceRequirements,
      job.responsibilities,
    ];
    const text = parts
      .filter((part): part is string => typeof part === "string")
      .map((part) => clean(load(part).text()))
      .join("\n");
    if (text.trim()) return text;
  }
  $(
    "script,style,nav,header,footer,aside,form,noscript,svg,iframe,[hidden],[aria-hidden='true']",
  ).remove();
  const main = $("main").first();
  const root = main.length ? main : $("body");
  root.find("p,li,h1,h2,h3,h4,br,div,section").prepend("\n");
  return root.text().split("\n").map(clean).filter(Boolean).join("\n");
}

const relevantHeading =
  /requirements|qualifications|responsibilities|what you(?:'|’)ll (?:do|need|bring)|what we(?:'|’)re looking for|skills|eligibility/i;
const excludedHeading =
  /benefits|perks|about (?:us|the company)|how to apply|application process|equal opportunity|privacy|salary|compensation/i;
const requirementText =
  /\b(?:required|must|preferred|experience|proficien(?:t|cy)|familiar(?:ity)?|ability to|degree|certification|qualification|responsibilit|knowledge of|years? of|based in|work (?:permit|authorization))\b/i;

export function selectRequirementText(text: string): string {
  const lines = text.split("\n").map(clean).filter(Boolean);
  let inRequirements = false;
  const selected: string[] = [];
  for (const line of lines) {
    const heading = line.length < 120 && !/[.!?]$/.test(line);
    if (heading && excludedHeading.test(line)) {
      inRequirements = false;
      continue;
    }
    if (heading && relevantHeading.test(line)) {
      inRequirements = true;
      selected.push(line);
      continue;
    }
    if (inRequirements || requirementText.test(line)) selected.push(line);
  }
  return [...new Set(selected)].join("\n\n");
}

export async function importJob(url: string) {
  const page = await fetchJobPage(url);
  const text = extractPageText(page.html);
  if (!text || text.length > 60000)
    throw new RouteError(
      "INVALID_INPUT",
      "This page could not be read reliably. Paste the job description instead.",
      422,
    );
  const jobDescription = selectRequirementText(text);
  if (!jobDescription || jobDescription.length > 12000)
    throw new RouteError(
      "NO_REQUIREMENTS",
      "No clear job requirements could be imported. Paste the job description instead.",
      422,
    );
  const $ = load(page.html);
  const title = clean($("h1").first().text()) || null;
  return importJobOutputSchema.parse({
    jobDescription,
    sourceUrl: page.sourceUrl,
    jobTitle: title,
    company: null,
  });
}
