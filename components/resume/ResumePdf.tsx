import { Document, Link, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { Doc } from "@/convex/_generated/dataModel";

// A plain, ATS-friendly one-column layout in the built-in Helvetica.
const ink = "#18181b";
const muted = "#52525b";
const s = StyleSheet.create({
  page: { paddingVertical: 40, paddingHorizontal: 48, fontFamily: "Helvetica", fontSize: 10, color: ink, lineHeight: 1.4 },
  name: { fontSize: 20, fontFamily: "Helvetica-Bold" },
  contact: { marginTop: 4, color: muted },
  section: { marginTop: 16 },
  heading: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    letterSpacing: 1,
    textTransform: "uppercase",
    color: muted,
    borderBottomWidth: 0.5,
    borderBottomColor: "#d4d4d8",
    paddingBottom: 3,
    marginBottom: 6,
  },
  entry: { marginBottom: 8 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontFamily: "Helvetica-Bold" },
  meta: { color: muted },
  bullet: { flexDirection: "row", marginTop: 2 },
  dot: { width: 10 },
  bulletText: { flex: 1 },
});

const dates = (start?: string, end?: string) =>
  [start, end ?? (start ? "Present" : undefined)].filter(Boolean).join(" – ");

export type ResumePdfPerson = { name: string; email?: string; location?: string; headline?: string };

export function ResumePdf({ resume, person }: { readonly resume: Doc<"resumes">; readonly person: ResumePdfPerson }) {
  return (
    <Document title={resume.title} author={person.name} creator="Pathwise">
      <Page size="A4" style={s.page}>
        <Text style={s.name}>{person.name}</Text>
        <Text style={s.contact}>{[person.headline, person.location, person.email].filter(Boolean).join("  ·  ")}</Text>

        {resume.summary ? (
          <View style={s.section}>
            <Text style={s.heading}>Summary</Text>
            <Text>{resume.summary}</Text>
          </View>
        ) : null}

        {resume.experience.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Experience</Text>
            {resume.experience.map((job, i) => (
              <View key={i} style={s.entry} wrap={false}>
                <View style={s.row}>
                  <Text>
                    <Text style={s.bold}>{job.title}</Text>, {job.company}
                  </Text>
                  <Text style={s.meta}>{dates(job.startDate, job.endDate)}</Text>
                </View>
                {job.location ? <Text style={s.meta}>{job.location}</Text> : null}
                {job.bullets.map((b, j) => (
                  <View key={j} style={s.bullet}>
                    <Text style={s.dot}>•</Text>
                    <Text style={s.bulletText}>{b}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {resume.projects.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Projects</Text>
            {resume.projects.map((p, i) => (
              <View key={i} style={s.entry} wrap={false}>
                <View style={s.row}>
                  <Text style={s.bold}>{p.name}</Text>
                  {p.url ? (
                    <Link src={p.url} style={s.meta}>
                      {p.url.replace(/^https?:\/\//, "")}
                    </Link>
                  ) : null}
                </View>
                <Text>{p.description}</Text>
                {p.tech.length > 0 ? <Text style={s.meta}>{p.tech.join(" · ")}</Text> : null}
              </View>
            ))}
          </View>
        ) : null}

        {resume.education.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Education</Text>
            {resume.education.map((e, i) => (
              <View key={i} style={[s.entry, s.row]} wrap={false}>
                <Text>
                  <Text style={s.bold}>{e.school}</Text>, {[e.degree, e.field].filter(Boolean).join(", ")}
                  {e.gpa ? ` (GPA ${e.gpa})` : ""}
                </Text>
                <Text style={s.meta}>{dates(e.startDate, e.endDate)}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {resume.skills.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Skills</Text>
            <Text>{resume.skills.join(", ")}</Text>
          </View>
        ) : null}

        {resume.certifications && resume.certifications.length > 0 ? (
          <View style={s.section}>
            <Text style={s.heading}>Certifications</Text>
            {resume.certifications.map((c) => (
              <Text key={c}>{c}</Text>
            ))}
          </View>
        ) : null}
      </Page>
    </Document>
  );
}
