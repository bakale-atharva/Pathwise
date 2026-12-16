"use client";

import { Check, Loader2, Send } from "lucide-react";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Field, inputClassName as input, textareaClassName } from "@/components/ui/field";
import { COMPANY_SIZES } from "@/lib/job-posting-schema";
import { EMPLOYMENT_LABELS, REMOTE_LABELS, SENIORITY_LABELS } from "@/lib/match-format";
import { CURRENCIES } from "@/lib/profile-schema";
import { cn } from "@/lib/utils";
import { createJob, updateJob, type ActionResult } from "../_actions";

export type JobFormValues = {
  title: string;
  location: string;
  remoteType: keyof typeof REMOTE_LABELS;
  employmentType: keyof typeof EMPLOYMENT_LABELS;
  seniority: keyof typeof SENIORITY_LABELS;
  minYearsExperience: number;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  description: string;
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  applyUrl?: string;
};

/**
 * The listing form, for a new listing (`jobId` absent) or an existing one.
 * `askForCompany` adds the company profile fields, the first time an org posts.
 */
export function JobForm({
  jobId,
  initial,
  askForCompany = false,
}: {
  readonly jobId?: string;
  readonly initial?: JobFormValues;
  readonly askForCompany?: boolean;
}) {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(jobId ? updateJob : createJob, null);

  // Submitted by hand rather than through `<form action>`, which clears every
  // field once the action returns: a long form shouldn't empty itself when the
  // server sends back one error.
  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={submit} className="mt-8 space-y-6">
      {jobId ? <input type="hidden" name="jobId" value={jobId} /> : null}
      {askForCompany ? <CompanyFields /> : null}

      <Card className="space-y-5">
        <div>
          <CardTitle>The role</CardTitle>
          <CardDescription>Candidates see this on the job feed, and the matcher scores them against it.</CardDescription>
        </div>
        <Field label="Job title">
          <input
            name="title"
            defaultValue={initial?.title}
            required
            minLength={2}
            maxLength={120}
            placeholder="Senior Frontend Engineer"
            className={input}
          />
        </Field>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Location">
            <input
              name="location"
              defaultValue={initial?.location}
              required
              minLength={2}
              maxLength={100}
              placeholder="Bengaluru, India"
              className={input}
            />
          </Field>
          <Field label="Work setup">
            <Select name="remoteType" labels={REMOTE_LABELS} defaultValue={initial?.remoteType ?? "hybrid"} />
          </Field>
          <Field label="Employment type">
            <Select name="employmentType" labels={EMPLOYMENT_LABELS} defaultValue={initial?.employmentType ?? "full_time"} />
          </Field>
          <Field label="Seniority">
            <Select name="seniority" labels={SENIORITY_LABELS} defaultValue={initial?.seniority ?? "mid"} />
          </Field>
          <Field label="Minimum experience" hint="years">
            <input
              name="minYearsExperience"
              type="number"
              min={0}
              max={50}
              step={1}
              defaultValue={initial?.minYearsExperience ?? 0}
              required
              className={input}
            />
          </Field>
        </div>
        <SalaryFields initial={initial} />
        <Field label="Description">
          <textarea
            name="description"
            rows={8}
            required
            minLength={30}
            maxLength={8000}
            defaultValue={initial?.description}
            placeholder="What the team does, what this person will own, and how you work."
            className={textareaClassName}
          />
        </Field>
        <Field label="Requirements" hint="one per line">
          <textarea
            name="requirements"
            rows={5}
            required
            maxLength={12000}
            defaultValue={initial?.requirements.join("\n")}
            placeholder={"3+ years building React apps\nComfortable owning features end to end"}
            className={textareaClassName}
          />
        </Field>
        <Field label="Nice to have" hint="optional, one per line">
          <textarea
            name="niceToHave"
            rows={3}
            maxLength={12000}
            defaultValue={initial?.niceToHave.join("\n")}
            className={textareaClassName}
          />
        </Field>
        <Field label="Skills" hint="comma separated, up to 30">
          <input
            name="skills"
            defaultValue={initial?.skills.join(", ")}
            required
            maxLength={2000}
            placeholder="React, TypeScript, GraphQL"
            className={input}
          />
        </Field>
        <Field label="Application link" hint="optional">
          <input
            name="applyUrl"
            type="url"
            defaultValue={initial?.applyUrl}
            maxLength={500}
            placeholder="https://careers.example.com/frontend"
            className={input}
          />
        </Field>

        {state && !state.ok ? (
          <p role="alert" className="text-sm text-destructive">
            {state.message}
          </p>
        ) : null}
        {state?.ok && state.message ? (
          <p role="status" className="inline-flex items-center gap-1.5 text-sm text-success">
            <Check className="size-4" /> {state.message}
          </p>
        ) : null}
      </Card>

      <div className="flex gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 className="animate-spin" /> : jobId ? <Check /> : <Send />}
          {jobId ? "Save changes" : "Post listing"}
        </Button>
        <Button asChild variant="secondary">
          <Link href="/team/jobs">Cancel</Link>
        </Button>
      </div>
    </form>
  );
}

export type CompanyFormValues = {
  name: string;
  industry: string;
  size: keyof typeof COMPANY_SIZES;
  website?: string;
  about: string;
  headquarters: string;
};

/**
 * Company profile fields (prefixed `company`, see companyFormInput): asked on
 * an organization's first listing, and on the company profile page.
 */
export function CompanyFields({
  initial,
  description = (
    <>
      This is your organization&apos;s first listing, so tell candidates who&apos;s hiring. It shows on every listing
      you post.
    </>
  ),
  children,
}: {
  readonly initial?: CompanyFormValues | null;
  readonly description?: React.ReactNode;
  readonly children?: React.ReactNode;
}) {
  return (
    <Card className="space-y-5">
      <input type="hidden" name="includeCompany" value="1" />
      <div>
        <CardTitle>Your company</CardTitle>
        <CardDescription>{description}</CardDescription>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Company name">
          <input
            name="companyName"
            defaultValue={initial?.name}
            required
            minLength={2}
            maxLength={100}
            className={input}
          />
        </Field>
        <Field label="Industry">
          <input
            name="companyIndustry"
            defaultValue={initial?.industry}
            required
            minLength={2}
            maxLength={80}
            placeholder="Fintech"
            className={input}
          />
        </Field>
        <Field label="Size">
          <Select name="companySize" labels={COMPANY_SIZES} defaultValue={initial?.size ?? "startup"} />
        </Field>
        <Field label="Headquarters">
          <input
            name="companyHeadquarters"
            defaultValue={initial?.headquarters}
            required
            minLength={2}
            maxLength={100}
            placeholder="Pune, India"
            className={input}
          />
        </Field>
      </div>
      <Field label="Website" hint="optional">
        <input
          name="companyWebsite"
          type="url"
          defaultValue={initial?.website}
          maxLength={500}
          placeholder="https://example.com"
          className={input}
        />
      </Field>
      <Field label="About the company" hint="optional">
        <textarea
          name="companyAbout"
          rows={4}
          defaultValue={initial?.about}
          maxLength={2000}
          placeholder="What you build and who for, in a few sentences."
          className={textareaClassName}
        />
      </Field>
      {children}
    </Card>
  );
}

/** Optional yearly salary range; leave both amounts empty to show none. */
function SalaryFields({ initial }: { readonly initial?: JobFormValues }) {
  const currency = initial?.currency ?? "INR";
  const options: readonly string[] = CURRENCIES.includes(currency as (typeof CURRENCIES)[number])
    ? CURRENCIES
    : [currency, ...CURRENCIES];

  return (
    <fieldset>
      <legend className="text-sm font-medium">
        Salary <span className="font-normal text-muted-foreground">(optional, per year)</span>
      </legend>
      <div className="grid grid-cols-[6.5rem_1fr_1fr] gap-2">
        <select name="currency" defaultValue={currency} aria-label="Currency" className={input}>
          {options.map((code) => (
            <option key={code} value={code}>
              {code}
            </option>
          ))}
        </select>
        <input
          name="salaryMin"
          type="number"
          min={0}
          step="any"
          defaultValue={initial?.salaryMin ?? ""}
          placeholder="Minimum"
          aria-label="Minimum salary"
          className={input}
        />
        <input
          name="salaryMax"
          type="number"
          min={0}
          step="any"
          defaultValue={initial?.salaryMax ?? ""}
          placeholder="Maximum"
          aria-label="Maximum salary"
          className={input}
        />
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">Listings with a salary range get more attention.</p>
    </fieldset>
  );
}

function Select<T extends Record<string, string>>({
  name,
  labels,
  defaultValue,
  className,
}: {
  readonly name: string;
  readonly labels: T;
  readonly defaultValue: keyof T & string;
  readonly className?: string;
}) {
  return (
    <select name={name} defaultValue={defaultValue} className={cn(input, className)}>
      {Object.entries(labels).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
