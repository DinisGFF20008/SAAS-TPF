"use client";

import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { getLogoPngDataUrl } from "./logo";

export interface PdfReportOptions {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: (string | number)[][];
  summary?: { label: string; value: string }[];
  filename: string;
}

export async function exportPdfReport({
  title,
  subtitle,
  columns,
  rows,
  summary,
  filename,
}: PdfReportOptions) {
  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(11, 61, 99);
  doc.rect(0, 0, pageWidth, 70, "F");

  const logo = await getLogoPngDataUrl();
  if (logo) {
    doc.addImage(logo, "PNG", 24, 15, 120, 30);
  }

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(title, pageWidth - 24, 32, { align: "right" });
  if (subtitle) {
    doc.setFontSize(10);
    doc.text(subtitle, pageWidth - 24, 50, { align: "right" });
  }

  let cursorY = 90;

  if (summary && summary.length > 0) {
    doc.setTextColor(30, 30, 30);
    doc.setFontSize(11);
    const chunk = summary.map((s) => `${s.label}: ${s.value}`).join("      ");
    doc.text(chunk, 24, cursorY);
    cursorY += 16;
  }

  autoTable(doc, {
    head: [columns],
    body: rows,
    startY: cursorY,
    styles: { fontSize: 8, cellPadding: 4 },
    headStyles: { fillColor: [140, 147, 155], textColor: 255 },
    alternateRowStyles: { fillColor: [243, 244, 246] },
    margin: { left: 24, right: 24 },
  });

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `TPF Recyclage - genere le ${new Date().toLocaleString("fr-FR")} - page ${i}/${pageCount}`,
      24,
      doc.internal.pageSize.getHeight() - 16,
    );
  }

  doc.save(filename);
}
