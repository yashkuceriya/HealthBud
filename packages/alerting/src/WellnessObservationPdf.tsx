import React from "react";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 11,
    fontFamily: "Helvetica",
    color: "#1a1a1a",
  },
  title: { fontSize: 18, marginBottom: 12, fontWeight: "bold" },
  section: { marginBottom: 10 },
  label: { fontWeight: "bold", marginBottom: 4 },
  muted: { fontSize: 9, color: "#444", marginTop: 16 },
  row: { flexDirection: "row", marginBottom: 4 },
  col: { flex: 1 },
});

export type ObservationPdfProps = {
  recipientName: string;
  subjectName: string;
  dateRange: string;
  summaryLines: string[];
  metricsTable: { label: string; note: string }[];
  disclaimer: string;
};

/** One-page wellness observation — informational framing only (no clinical claims). */
export function WellnessObservationDocument(props: ObservationPdfProps) {
  const {
    recipientName,
    subjectName,
    dateRange,
    summaryLines,
    metricsTable,
    disclaimer,
  } = props;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Wellness observation summary</Text>
        <View style={styles.section}>
          <Text>
            For: {recipientName} | About: {subjectName} | Period: {dateRange}
          </Text>
        </View>
        <View style={styles.section}>
          <Text style={styles.label}>Observations</Text>
          {summaryLines.map((line, i) => (
            <Text key={i} style={{ marginBottom: 3 }}>
              • {line}
            </Text>
          ))}
        </View>
        <View style={styles.section}>
          <Text style={styles.label}>Tracked signals (informational)</Text>
          {metricsTable.map((row, i) => (
            <View key={i} style={styles.row}>
              <Text style={[styles.col, { fontWeight: "bold" }]}>
                {row.label}
              </Text>
              <Text style={styles.col}>{row.note}</Text>
            </View>
          ))}
        </View>
        <Text style={styles.muted}>{disclaimer}</Text>
      </Page>
    </Document>
  );
}

