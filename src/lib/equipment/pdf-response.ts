import { NextResponse } from "next/server";

export function equipmentPdfResponse(
  pdf: Buffer,
  filename: string
): NextResponse {
  return new NextResponse(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
