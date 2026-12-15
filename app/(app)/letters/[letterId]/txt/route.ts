import { letterForExport } from "../_export";

/** Downloads a cover letter as plain text, for pasting into application forms. */
export async function GET(_req: Request, ctx: RouteContext<"/letters/[letterId]/txt">) {
  const found = await letterForExport((await ctx.params).letterId);
  if (found instanceof Response) return found;
  const { letter, filename } = found;

  return new Response(`${letter.content.trim()}\n`, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}.txt"`,
      "Cache-Control": "private, no-store",
    },
  });
}
