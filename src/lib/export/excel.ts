"use client";

import ExcelJS from "exceljs";

export interface ExcelSheet {
  name: string;
  columns: string[];
  rows: (string | number)[][];
}

export async function exportExcelReport({
  filename,
  title,
  sheets,
}: {
  filename: string;
  title: string;
  sheets: ExcelSheet[];
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "TPF Recyclage";
  workbook.created = new Date();

  for (const sheet of sheets) {
    const worksheet = workbook.addWorksheet(sheet.name.slice(0, 31));

    const brandRow = worksheet.addRow(["TPF RECYCLAGE"]);
    brandRow.font = { bold: true, size: 14, color: { argb: "FF0B3D63" } };

    const titleRow = worksheet.addRow([title]);
    titleRow.font = { italic: true, size: 10, color: { argb: "FF6B7280" } };

    worksheet.addRow([]);

    const headerRow = worksheet.addRow(sheet.columns);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.eachCell((cell) => {
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF8C939B" } };
    });

    for (const row of sheet.rows) {
      worksheet.addRow(row);
    }

    worksheet.columns.forEach((column) => {
      column.width = 18;
    });
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
