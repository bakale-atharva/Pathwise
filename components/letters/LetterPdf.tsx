import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

// Same plain Helvetica look as the resume PDF.
const s = StyleSheet.create({
  page: { paddingVertical: 56, paddingHorizontal: 64, fontFamily: "Helvetica", fontSize: 11, color: "#18181b", lineHeight: 1.5 },
  name: { fontSize: 16, fontFamily: "Helvetica-Bold" },
  contact: { marginTop: 3, color: "#52525b", fontSize: 10 },
  date: { marginTop: 24, marginBottom: 18, color: "#52525b", fontSize: 10 },
  paragraph: { marginBottom: 10 },
});

export type LetterPdfProps = {
  readonly content: string;
  readonly person: { name: string; email?: string; location?: string };
  readonly date: string;
};

export function LetterPdf({ content, person, date }: LetterPdfProps) {
  const paragraphs = content.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <Document title={`Cover letter, ${person.name}`} author={person.name} creator="Pathwise">
      <Page size="A4" style={s.page}>
        <View>
          <Text style={s.name}>{person.name}</Text>
          <Text style={s.contact}>{[person.location, person.email].filter(Boolean).join("  ·  ")}</Text>
        </View>
        <Text style={s.date}>{date}</Text>
        {paragraphs.map((p, i) => (
          <Text key={i} style={s.paragraph}>
            {p}
          </Text>
        ))}
      </Page>
    </Document>
  );
}
