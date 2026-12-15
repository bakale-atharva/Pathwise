import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";
import { LetterPdf } from "@/components/letters/LetterPdf";
import { letterForExport } from "../_export";

/** Downloads a cover letter as a PDF. */
export async function GET(_req: Request, ctx: RouteContext<"/letters/[letterId]/pdf">) {
  const found = await letterForExport((await ctx.params).letterId);
  if (found instanceof Response) return found;
  const { letter, user, filename } = found;

  // LetterPdf renders a <Document>; renderToBuffer's type only accepts that element directly.
  const doc = createElement(LetterPdf, {
    content: letter.content,
    person: { name: user.name, email: user.email, location: user.location },
    date: new Intl.DateTimeFormat("en", { day: "numeric", month: "long", year: "numeric" }).format(letter.updatedAt),
  }) as unknown as Parameters<typeof renderToBuffer>[0];
  const pdf = await renderToBuffer(doc);

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
