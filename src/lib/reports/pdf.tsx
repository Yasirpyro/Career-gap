import {
  Document,
  Page,
  Text,
  View,
  Link,
  Font,
  StyleSheet,
  pdf,
} from "@react-pdf/renderer";
import type { SavedReport } from "./storage";
import { computeReadiness } from "../engine/readiness";
import resources from "../../data/resources.json";

Font.register({
  family: "ReportSans",
  src: "/pdfjs/noto-sans-latin-400-normal.woff",
});
Font.register({
  family: "ReportArabic",
  src: "/pdfjs/noto-sans-arabic-arabic-400-normal.woff",
});
const styles = StyleSheet.create({
  page: {
    fontFamily: "ReportSans",
    fontSize: 10,
    lineHeight: 1.5,
    padding: 40,
    paddingBottom: 55,
    color: "#172b2a",
  },
  title: { fontSize: 24, color: "#0f766e", marginBottom: 8 },
  heading: { fontSize: 15, color: "#0f766e", marginTop: 18, marginBottom: 8 },
  subheading: { fontSize: 11, marginTop: 10, marginBottom: 4 },
  copy: { marginBottom: 5 },
  quote: { backgroundColor: "#f0f4f3", padding: 10, marginBottom: 6 },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    fontSize: 8,
    color: "#52635f",
  },
  link: { color: "#0f766e", fontSize: 9, marginBottom: 4 },
});
function words(value: string) {
  return value.split(/([؀-ۿݐ-ݿࢠ-ࣿ]+)/u).map((part, index) => (
    <Text
      key={index}
      style={{
        fontFamily: /[؀-ۿݐ-ݿࢠ-ࣿ]/u.test(part) ? "ReportArabic" : "ReportSans",
      }}
    >
      {part}
    </Text>
  ));
}
const score = (value: number | null) =>
  value === null ? "Not assessed" : String(Math.round(value * 10) / 10) + "%";

export async function createReportPdf(report: SavedReport): Promise<Blob> {
  const matches = report.matches.map(
    (m) => report.corrections[m.requirementId] ?? m,
  );
  const ready = computeReadiness(
    report.requirements,
    matches,
    report.effortEstimates,
  );
  const content = (
    <Document title={"CareerGap - " + report.jobTitle} author="CareerGap">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>CareerGap</Text>
        <Text style={{ fontSize: 17, marginBottom: 5 }}>
          {words(report.jobTitle)}
        </Text>
        <Text style={styles.copy}>{words(report.company)}</Text>
        <Text style={styles.copy}>
          Report date {new Date(report.createdAt).toISOString().slice(0, 10)}
        </Text>
        <Text style={styles.heading}>Readiness</Text>
        <Text style={styles.copy}>
          Overall {score(ready.readinessScore)} | Required{" "}
          {score(ready.requiredScore)} | Preferred {score(ready.preferredScore)}
        </Text>
        <Text style={styles.copy}>
          Based on {ready.coverage.total - ready.coverage.unknown} of{" "}
          {ready.coverage.total} requirements. {ready.coverage.unknown} unknown.
        </Text>
        <Text style={styles.copy}>
          This is an evidence-readiness estimate, not an ATS score or hiring
          probability.
        </Text>
        <Text style={styles.subheading}>{ready.recommendation.type}</Text>
        {ready.recommendation.reasons.map((reason, i) => (
          <Text key={i} style={styles.copy}>
            {words(reason)}
          </Text>
        ))}
        {ready.mandatoryWarnings.length > 0 && (
          <View>
            <Text style={styles.heading}>Eligibility needs your attention</Text>
            {ready.mandatoryWarnings.map((r) => (
              <Text key={r.id} style={styles.copy}>
                {words(r.name + " - " + r.description)}
              </Text>
            ))}
          </View>
        )}
        <Text style={styles.heading} minPresenceAhead={45}>
          CV evidence
        </Text>
        {report.requirements.map((r) => {
          const m = matches.find((item) => item.requirementId === r.id)!;
          return (
            <View key={r.id}>
              <Text style={styles.subheading} minPresenceAhead={30}>
                {words(
                  r.name +
                    " - " +
                    m.status +
                    (m.source === "user-confirmed" ? " (self-reported)" : ""),
                )}
              </Text>
              <Text style={styles.copy}>
                {r.importance}
                {r.mandatory ? " | eligibility" : ""}
              </Text>
              {m.evidence && (
                <Text style={styles.quote}>{words(m.evidence)}</Text>
              )}
              <Text style={styles.copy}>{words(m.explanation)}</Text>
            </View>
          );
        })}
        <Text style={styles.heading} minPresenceAhead={45}>
          Priority learning gaps
        </Text>
        {ready.gaps.length === 0 && (
          <Text>No learning gaps can be ranked from these assessments.</Text>
        )}
        {ready.gaps.map((g, i) => (
          <View key={g.requirementId}>
            <Text style={styles.subheading}>
              {words(
                String(i + 1) +
                  ". " +
                  report.requirements.find((r) => r.id === g.requirementId)!
                    .name,
              )}
            </Text>
            <Text>
              {g.estimatedHours} hours.{" "}
              {g.provableByProject
                ? "Can be shown through a portfolio project."
                : "Build supporting learning evidence."}
            </Text>
          </View>
        ))}
        <Text style={styles.heading} minPresenceAhead={45}>
          14-day improvement plan
        </Text>
        <Text style={styles.copy}>
          Daily budget {report.hoursPerDay} hours.
        </Text>
        {report.roadmap.length === 0 && (
          <Text>No roadmap has been generated for this report.</Text>
        )}
        {report.roadmap.map((task, i) => (
          <View key={i}>
            <Text style={styles.subheading} minPresenceAhead={45}>
              {words("Day " + task.day + " - " + task.title)}
            </Text>
            <Text style={styles.copy}>
              {task.durationMinutes} minutes |{" "}
              {task.completed ? "Completed" : "To do"}
            </Text>
            <Text style={styles.copy}>
              {words("Objective: " + task.objective)}
            </Text>
            <Text style={styles.copy}>{words(task.activity)}</Text>
            <Text style={styles.copy}>
              {words("Deliverable: " + task.deliverable)}
            </Text>
            {task.resourceIds.map((id) => {
              const resource = resources.find((r) => r.id === id);
              return resource ? (
                <Link key={id} src={resource.url} style={styles.link}>
                  {resource.title}
                </Link>
              ) : null;
            })}
            {task.searchQuery && (
              <Link
                src={
                  "https://www.google.com/search?q=" +
                  encodeURIComponent(task.searchQuery)
                }
                style={styles.link}
              >
                Search free learning resources
              </Link>
            )}
          </View>
        ))}
        <Text
          fixed
          style={styles.footer}
          render={({ pageNumber, totalPages }) =>
            "CareerGap | " + pageNumber + " / " + totalPages
          }
        />
      </Page>
    </Document>
  );
  return pdf(content).toBlob();
}
