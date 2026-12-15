import { defineTool } from "eve/tools";
import { z } from "zod";
import { api } from "../../convex/_generated/api";
import { callAgentApi, safely } from "../lib/pathwise";
import { idOf, toId } from "../lib/schemas";

export default defineTool({
  description:
    "Get a job posting's full details: description, requirements, nice-to-haves, skills, salary, and the company. Use it before tailoring a resume or writing a cover letter.",
  inputSchema: z.object({ jobId: idOf("jobs") }),
  execute: ({ jobId }) =>
    safely(async (auth) => {
      const job = await callAgentApi(api.agentApi.getJob, { ...auth, jobId: toId("jobs", jobId) });
      if (!job) return { job: null, note: "Job not found." };
      const { _id, _creationTime, companyId, company, postedAt, searchText, ...fields } = job;
      void _creationTime; void companyId; void searchText;
      return {
        jobId: _id,
        ...fields,
        postedAt: new Date(postedAt).toISOString().slice(0, 10),
        company: company
          ? {
              name: company.name,
              industry: company.industry,
              size: company.size,
              headquarters: company.headquarters,
              about: company.about,
            }
          : null,
      };
    }),
});
