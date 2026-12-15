import { auth } from "@clerk/nextjs/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { fetchQuery } from "convex/nextjs";
import { createElement } from "react";
import { ResumePdf } from "@/components/resume/ResumePdf";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { AGENT_FEATURE } from "@/lib/agent-access";

/** Downloads one of the user's resumes as a PDF. */
export async function GET(_req: Request, ctx: RouteContext<"/resume/[resumeId]/pdf">) {
  const { isAuthenticated, has, getToken } = await auth();
  if (!isAuthenticated) return new Response("Sign in to download your resume.", { status: 401 });
  if (!has({ feature: AGENT_FEATURE })) return new Response("Resume export is part of Pro.", { status: 403 });

  const { resumeId } = await ctx.params;
  const opts = { token: (await getToken()) ?? undefined };
  const [data, user] = await Promise.all([
    fetchQuery(api.resumes.one, { resumeId: resumeId as Id<"resumes"> }, opts).catch(() => null),
    fetchQuery(api.users.current, {}, opts),
  ]);
  if (!data || !user) return new Response("Resume not found.", { status: 404 });

  // ResumePdf renders a <Document>; renderToBuffer's type only accepts that element directly.
  const doc = createElement(ResumePdf, {
    resume: data.resume,
    person: { name: user.name, email: user.email, location: user.location, headline: user.headline },
  }) as unknown as Parameters<typeof renderToBuffer>[0];
  const pdf = await renderToBuffer(doc);

  const filename = `${user.name} - ${data.company ?? "Resume"}`.replace(/[^\w\- ]+/g, "").trim() || "Resume";
  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
