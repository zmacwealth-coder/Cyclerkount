import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import {
  escapeCsvCell,
  fetchScopedReportData,
  parseReportRange,
} from "@/lib/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CsvUnifiedRow {
  date: string;
  recordType: "CYCLE" | "NOTE";
  flowIntensity: string;
  periodDuration: string | number;
  cycleLength: string | number;
  symptoms: string;
  noteCategory: string;
  content: string;
}

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const range = parseReportRange(request.nextUrl.searchParams.get("range"));
  const data = await fetchScopedReportData(session.user.id, range);

  if (!data) {
    return NextResponse.json({ error: "Account not found." }, { status: 404 });
  }

  if (data.enrichedCycles.length === 0 && data.dailyNotes.length === 0) {
    return NextResponse.json(
      { error: "No cycle logs or daily notes found for this timeframe." },
      { status: 404 }
    );
  }

  const rows: CsvUnifiedRow[] = [
    ...data.enrichedCycles.map((c) => ({
      date: c.startDate,
      recordType: "CYCLE" as const,
      flowIntensity: c.flowIntensity,
      periodDuration: c.periodDurationDays ?? "",
      cycleLength: c.cycleLengthDays ?? "",
      symptoms: c.symptoms.join("; "),
      noteCategory: "",
      content: c.notes ?? "",
    })),
    ...data.dailyNotes.map((n) => ({
      date: n.date,
      recordType: "NOTE" as const,
      flowIntensity: "",
      periodDuration: "",
      cycleLength: "",
      symptoms: "",
      noteCategory: n.category,
      content: n.content,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  const header = [
    "Date",
    "Record Type",
    "Flow Intensity",
    "Period Duration (days)",
    "Cycle Length (days)",
    "Symptoms",
    "Note Category",
    "Notes/Content",
  ].join(",");

  const csvLines = rows.map((r) =>
    [
      escapeCsvCell(r.date),
      escapeCsvCell(r.recordType),
      escapeCsvCell(r.flowIntensity),
      escapeCsvCell(r.periodDuration),
      escapeCsvCell(r.cycleLength),
      escapeCsvCell(r.symptoms),
      escapeCsvCell(r.noteCategory),
      escapeCsvCell(r.content),
    ].join(",")
  );

  // UTF-8 BOM ensures Excel opens special characters cleanly
  const csvBody = "\uFEFF" + [header, ...csvLines].join("\r\n");

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="cyclerkount-report-${range}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
