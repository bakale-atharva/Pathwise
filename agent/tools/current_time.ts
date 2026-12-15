import { defineTool } from "eve/tools";
import { z } from "zod";

export default defineTool({
  description:
    "Get the current date and time. Optionally pass an IANA time zone such as 'Asia/Kolkata'.",
  inputSchema: z.object({
    timeZone: z.string().optional(),
  }),
  execute({ timeZone }) {
    const now = new Date();
    const zone = timeZone || "UTC";
    let formatted: string;
    try {
      formatted = now.toLocaleString("en-US", { timeZone: zone, dateStyle: "full", timeStyle: "long" });
    } catch {
      return { error: `Unknown time zone "${zone}".` };
    }
    return { iso: now.toISOString(), timeZone: zone, formatted };
  },
});
