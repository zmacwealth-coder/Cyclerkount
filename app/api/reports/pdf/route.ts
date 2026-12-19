import { NextRequest, NextResponse } from "next/server";
import PDFDocument from "pdfkit";
import { auth } from "@/lib/auth";
import { getAnalyticsBreakdown } from "@/lib/cycle-math";
import {
  fetchScopedReportData,
  parseReportRange,
  rangeToAnalyticsTimeframe,
} from "@/lib/reports";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function buildPdfBuffer(
  render: (doc: InstanceType<typeof PDFDocument>) => void
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: "A4",
      margin: 48,
      bufferPages: true,
      info: {
        Title: "CyclerKount — Cycle Health Report",
        Author: "CyclerKount",
      },
    });

    const chunks: Buffer[] = [];
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    render(doc);
    doc.end();
  });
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

  const analytics = getAnalyticsBreakdown(
    data.logs,
    rangeToAnalyticsTimeframe(range),
    new Date(),
    data.cycleGoalDays,
    data.periodLengthDays
  );

  const generatedAt = new Date().toISOString().replace("T", " ").slice(0, 16) + " UTC";

  const pdfBuffer = await buildPdfBuffer((doc) => {
    const pageWidth = doc.page.width - 96;

    // Header
    doc
      .fillColor("#9F1239")
      .font("Helvetica-Bold")
      .fontSize(18)
      .text("CyclerKount — Cycle Health Report");

    doc
      .moveDown(0.3)
      .fillColor("#1A1619")
      .font("Helvetica")
      .fontSize(10)
      .text(`Patient / User: ${data.userName}`)
      .text(`Timeframe: ${data.rangeLabel}`)
      .text(`Generated: ${generatedAt}`);

    doc
      .moveTo(48, doc.y + 8)
      .lineTo(48 + pageWidth, doc.y + 8)
      .strokeColor("#E6DFE4")
      .stroke();

    doc.moveDown(1.2);

    // Summary KPI Block
    doc
      .fillColor("#1A1619")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Summary Metrics");

    doc.moveDown(0.4);

    const kpis = [
      {
        label: "Average Cycle",
        value:
          analytics.averageCycleLength !== null
            ? `${analytics.averageCycleLength} days`
            : "Insufficient data",
      },
      {
        label: "Average Period",
        value:
          analytics.averagePeriodLength !== null
            ? `${analytics.averagePeriodLength} days`
            : "Insufficient data",
      },
      {
        label: "Regularity Score",
        value:
          analytics.regularityScore !== null
            ? `${analytics.regularityScore}% (${analytics.regularityLabel})`
            : "Insufficient data",
      },
      {
        label: "Cycles Recorded",
        value: `${data.enrichedCycles.length} logs (${analytics.cycleCount} intervals)`,
      },
    ];

    const startY = doc.y;
    const boxWidth = (pageWidth - 18) / 2;
    const boxHeight = 44;

    kpis.forEach((kpi, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 48 + col * (boxWidth + 18);
      const y = startY + row * (boxHeight + 10);

      doc
        .roundedRect(x, y, boxWidth, boxHeight, 6)
        .fillAndStroke("#FAF8F6", "#E6DFE4");

      doc
        .fillColor("#5A4F57")
        .font("Helvetica")
        .fontSize(8.5)
        .text(kpi.label.toUpperCase(), x + 10, y + 8, { width: boxWidth - 20 });

      doc
        .fillColor("#1A1619")
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(kpi.value, x + 10, y + 22, { width: boxWidth - 20 });
    });

    doc.y = startY + 2 * (boxHeight + 10) + 10;

    if (analytics.shortestCycle !== null && analytics.longestCycle !== null) {
      doc
        .fillColor("#5A4F57")
        .font("Helvetica")
        .fontSize(9.5)
        .text(
          `Shortest vs. Longest Cycle: ${analytics.shortestCycle} days / ${analytics.longestCycle} days` +
            (analytics.cycleStdDev !== null
              ? `   •   Std. Deviation: ±${analytics.cycleStdDev} days`
              : "")
        );
      doc.moveDown(0.8);
    }

    // Cycle History Table
    doc
      .fillColor("#1A1619")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Cycle History");

    doc.moveDown(0.4);

    if (data.enrichedCycles.length === 0) {
      doc
        .fillColor("#5A4F57")
        .font("Helvetica")
        .fontSize(9.5)
        .text("No cycle logs recorded in this timeframe.");
    } else {
      const cols = [
        { label: "Start Date", width: 72 },
        { label: "End Date", width: 72 },
        { label: "Period", width: 48 },
        { label: "Cycle", width: 48 },
        { label: "Flow", width: 55 },
        { label: "Symptoms", width: pageWidth - 295 },
      ];

      const drawTableHeader = () => {
        const y = doc.y;
        doc.rect(48, y, pageWidth, 20).fill("#F3EFF2");
        let x = 52;
        doc.fillColor("#1A1619").font("Helvetica-Bold").fontSize(8.5);
        for (const col of cols) {
          doc.text(col.label, x, y + 6, { width: col.width - 4 });
          x += col.width;
        }
        doc.y = y + 24;
      };

      drawTableHeader();

      for (const row of data.enrichedCycles) {
        if (doc.y > doc.page.height - 95) {
          doc.addPage();
          drawTableHeader();
        }

        const rowY = doc.y;
        const cells = [
          row.startDate,
          row.endDate ?? "Ongoing",
          row.periodDurationDays ? `${row.periodDurationDays}d` : "—",
          row.cycleLengthDays ? `${row.cycleLengthDays}d` : "—",
          row.flowIntensity,
          row.symptoms.length > 0 ? row.symptoms.join(", ") : "—",
        ];

        let x = 52;
        doc.fillColor("#1A1619").font("Helvetica").fontSize(8.5);
        let maxBottom = rowY + 16;

        cells.forEach((val, idx) => {
          const w = cols[idx].width - 4;
          doc.text(val, x, rowY, { width: w });
          if (doc.y > maxBottom) maxBottom = doc.y;
          x += cols[idx].width;
        });

        doc
          .moveTo(48, maxBottom + 3)
          .lineTo(48 + pageWidth, maxBottom + 3)
          .strokeColor("#E6DFE4")
          .stroke();

        doc.y = maxBottom + 7;
      }
    }

    doc.moveDown(1);

    // Daily Notes & Complications Log
    if (doc.y > doc.page.height - 110) {
      doc.addPage();
    }

    doc
      .fillColor("#1A1619")
      .font("Helvetica-Bold")
      .fontSize(12)
      .text("Daily Notes & Complications Log");

    doc.moveDown(0.4);

    if (data.dailyNotes.length === 0) {
      doc
        .fillColor("#5A4F57")
        .font("Helvetica")
        .fontSize(9.5)
        .text("No daily notes recorded in this timeframe.");
    } else {
      for (const note of data.dailyNotes) {
        if (doc.y > doc.page.height - 95) {
          doc.addPage();
        }

        const isComplication = note.category === "COMPLICATION";
        const badgeColor = isComplication
          ? "#B45309"
          : note.category === "OBSERVATION"
            ? "#0369A1"
            : "#5B21B6";

        doc
          .fillColor(badgeColor)
          .font("Helvetica-Bold")
          .fontSize(9)
          .text(`${note.date}  [${note.category}]`, { continued: false });

        doc
          .fillColor("#1A1619")
          .font("Helvetica")
          .fontSize(9.5)
          .text(note.content, { width: pageWidth });

        doc.moveDown(0.45);
      }
    }

    // Footer with non-diagnostic disclaimer + page numbers on every page
    const rangePages = doc.bufferedPageRange();
    for (let i = 0; i < rangePages.count; i++) {
      doc.switchToPage(i);
      const footerY = doc.page.height - 34;
      doc
        .fillColor("#5A4F57")
        .font("Helvetica")
        .fontSize(7.5)
        .text(
          "Disclaimer: CyclerKount reports are for personal informational tracking only and do not constitute medical advice or diagnosis.",
          48,
          footerY,
          { width: pageWidth - 70, align: "left", lineBreak: false }
        )
        .text(
          `Page ${i + 1} of ${rangePages.count}`,
          48 + pageWidth - 65,
          footerY,
          { width: 65, align: "right", lineBreak: false }
        );
    }
  });

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="cyclerkount-report-${range}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
