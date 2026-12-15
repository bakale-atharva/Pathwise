import type { Infer } from "convex/values";
import {
  companySize,
  educationEntry,
  employmentType,
  experienceEntry,
  projectEntry,
  remotePreference,
  remoteType,
  salaryRange,
  seniority,
  userSkill,
} from "./validators";

// Dummy data for development. All people and companies are fictional.

export type SeedCompany = {
  key: string;
  name: string;
  industry: string;
  size: Infer<typeof companySize>;
  website?: string;
  about: string;
  headquarters: string;
};

export type SeedJob = {
  company: string; // SeedCompany.key
  title: string;
  location: string;
  remoteType: Infer<typeof remoteType>;
  employmentType: Infer<typeof employmentType>;
  seniority: Infer<typeof seniority>;
  salaryMin?: number;
  salaryMax?: number;
  currency?: string;
  description: string;
  requirements: string[];
  niceToHave: string[];
  skills: string[];
  minYearsExperience: number;
  postedDaysAgo: number;
  status: "open" | "closed";
};

export type SeedResume = {
  title: string;
  isPrimary: boolean;
  summary: string;
  experience: Infer<typeof experienceEntry>[];
  education: Infer<typeof educationEntry>[];
  projects: Infer<typeof projectEntry>[];
  skills: string[];
  certifications?: string[];
};

export type SeedCandidate = {
  key: string;
  clerkUserId?: string; // set for fictional users; the demo user gets the real id at run time
  name: string;
  email?: string;
  headline: string;
  location: string;
  yearsExperience: number;
  summary: string;
  skills: Infer<typeof userSkill>[];
  targetRoles: string[];
  preferredLocations: string[];
  remotePreference: Infer<typeof remotePreference>;
  salaryExpectation?: Infer<typeof salaryRange>;
  openToWork: boolean;
  resumes: SeedResume[];
};

export const companies: SeedCompany[] = [
  {
    key: "ledgerly",
    name: "Ledgerly",
    industry: "Fintech",
    size: "startup",
    website: "https://ledgerly.example.com",
    about: "Ledgerly builds bookkeeping and invoicing software for small businesses across India and Southeast Asia.",
    headquarters: "Bengaluru, India",
  },
  {
    key: "carepulse",
    name: "CarePulse Health",
    industry: "Healthtech",
    size: "mid",
    website: "https://carepulse.example.com",
    about: "CarePulse connects clinics and patients with appointment booking, telehealth and digital records.",
    headquarters: "Pune, India",
  },
  {
    key: "forgekit",
    name: "ForgeKit",
    industry: "Developer tools",
    size: "startup",
    website: "https://forgekit.example.dev",
    about: "ForgeKit makes preview environments and CI tooling for frontend teams.",
    headquarters: "Remote (US/EU/IN)",
  },
  {
    key: "kartwise",
    name: "Kartwise",
    industry: "E-commerce",
    size: "enterprise",
    website: "https://kartwise.example.com",
    about: "Kartwise is a large online marketplace for groceries and household goods.",
    headquarters: "Mumbai, India",
  },
  {
    key: "neuronest",
    name: "NeuroNest AI",
    industry: "Artificial intelligence",
    size: "mid",
    website: "https://neuronest.example.ai",
    about: "NeuroNest builds document-understanding models and retrieval products for enterprises.",
    headquarters: "Hyderabad, India",
  },
  {
    key: "brightpath",
    name: "Brightpath Consulting",
    industry: "IT consulting",
    size: "enterprise",
    about: "Brightpath delivers web, cloud and data projects for banking and retail clients.",
    headquarters: "Chennai, India",
  },
  {
    key: "tallyho",
    name: "Tallyho Analytics",
    industry: "Data & analytics",
    size: "startup",
    about: "Tallyho gives D2C brands dashboards and forecasting from their sales data.",
    headquarters: "Gurugram, India",
  },
  {
    key: "orbitstack",
    name: "OrbitStack Cloud",
    industry: "Cloud infrastructure",
    size: "mid",
    website: "https://orbitstack.example.io",
    about: "OrbitStack runs managed Kubernetes and observability for growth-stage startups.",
    headquarters: "Remote (Global)",
  },
];

export const jobs: SeedJob[] = [
  // Strong fits for the demo candidate (junior/mid full-stack TypeScript).
  {
    company: "ledgerly",
    title: "Full-Stack Engineer (TypeScript)",
    location: "Bengaluru, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1200000,
    salaryMax: 1800000,
    currency: "INR",
    description:
      "Build invoicing and reconciliation features end to end: React and Next.js on the front, Node.js APIs and PostgreSQL behind them. You'll ship weekly, pair with designers and own features from spec to production.",
    requirements: [
      "1+ years building web apps with TypeScript",
      "Comfortable with React and a Node.js backend",
      "Solid SQL fundamentals",
    ],
    niceToHave: ["Experience with Next.js App Router", "Payments or accounting domain knowledge"],
    skills: ["typescript", "react", "next.js", "node.js", "postgresql", "sql"],
    minYearsExperience: 1,
    postedDaysAgo: 2,
    status: "open",
  },
  {
    company: "forgekit",
    title: "Frontend Engineer, Next.js",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 1800000,
    salaryMax: 2600000,
    currency: "INR",
    description:
      "Own the ForgeKit dashboard: a Next.js app with server components, real-time build logs and a design system in Tailwind CSS. Care about performance, accessibility and a fast developer experience.",
    requirements: [
      "2+ years with React in production",
      "Strong TypeScript and modern CSS",
      "Experience with Next.js",
    ],
    niceToHave: ["Tailwind CSS", "Experience with Vercel or CI/CD tooling", "Testing with Playwright"],
    skills: ["typescript", "react", "next.js", "tailwind css", "playwright"],
    minYearsExperience: 2,
    postedDaysAgo: 5,
    status: "open",
  },
  {
    company: "carepulse",
    title: "Software Engineer, Patient Apps",
    location: "Pune, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1000000,
    salaryMax: 1500000,
    currency: "INR",
    description:
      "Work on the patient web app used to book appointments and join video consults. React and TypeScript front end, Node.js and Express services, MongoDB and PostgreSQL storage.",
    requirements: ["Good JavaScript/TypeScript skills", "Some experience with React", "Understanding of REST APIs"],
    niceToHave: ["WebRTC basics", "Healthcare data privacy awareness"],
    skills: ["typescript", "javascript", "react", "node.js", "express", "mongodb"],
    minYearsExperience: 0,
    postedDaysAgo: 8,
    status: "open",
  },
  {
    company: "neuronest",
    title: "Full-Stack Engineer, AI Products",
    location: "Hyderabad, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 2000000,
    salaryMax: 3000000,
    currency: "INR",
    description:
      "Build the product around our models: chat and search interfaces in Next.js, streaming APIs in Node.js and Python, and retrieval pipelines with vector databases. You'll work closely with ML engineers to ship LLM features.",
    requirements: [
      "2+ years full-stack experience",
      "TypeScript and React",
      "Some Python",
      "Interest in LLM applications",
    ],
    niceToHave: ["Vector search / RAG", "Streaming UIs", "FastAPI"],
    skills: ["typescript", "react", "next.js", "node.js", "python", "llm", "vector search"],
    minYearsExperience: 2,
    postedDaysAgo: 3,
    status: "open",
  },
  {
    company: "forgekit",
    title: "Software Engineering Intern (Web)",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "internship",
    seniority: "intern",
    salaryMin: 40000,
    salaryMax: 60000,
    currency: "INR",
    description:
      "Six-month internship on the ForgeKit web app. Fix bugs, build small features in React and TypeScript, and write tests. Great mentorship and a path to a full-time offer.",
    requirements: ["Currently studying CS or related", "Built at least one React project"],
    niceToHave: ["Open-source contributions", "Git and GitHub fluency"],
    skills: ["typescript", "react", "git"],
    minYearsExperience: 0,
    postedDaysAgo: 1,
    status: "open",
  },
  {
    company: "kartwise",
    title: "SDE I, Web Platform",
    location: "Mumbai, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1400000,
    salaryMax: 2000000,
    currency: "INR",
    description:
      "Join the web platform team behind Kartwise's storefront, which serves millions of shoppers. Build React components, Node.js BFF services and improve page speed.",
    requirements: ["Strong JavaScript fundamentals", "React", "Data structures and algorithms"],
    niceToHave: ["Performance optimisation", "GraphQL"],
    skills: ["javascript", "typescript", "react", "node.js", "graphql"],
    minYearsExperience: 0,
    postedDaysAgo: 12,
    status: "open",
  },
  {
    company: "brightpath",
    title: "Associate Software Engineer, Web",
    location: "Chennai, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 600000,
    salaryMax: 900000,
    currency: "INR",
    description:
      "Deliver web applications for banking clients using Angular or React, Java Spring Boot services and Oracle databases. Structured training programme for new graduates.",
    requirements: ["Degree in CS or related", "Basics of HTML, CSS and JavaScript"],
    niceToHave: ["Java", "Angular"],
    skills: ["javascript", "react", "java", "angular", "sql"],
    minYearsExperience: 0,
    postedDaysAgo: 20,
    status: "open",
  },

  // Partial fits.
  {
    company: "orbitstack",
    title: "Backend Engineer (Go)",
    location: "Remote (Global)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 70000,
    salaryMax: 95000,
    currency: "USD",
    description:
      "Build the control plane APIs for our managed Kubernetes product in Go. gRPC services, PostgreSQL, and a lot of thinking about reliability.",
    requirements: ["2+ years backend experience", "Go or willingness to learn it fast", "SQL"],
    niceToHave: ["Kubernetes", "gRPC"],
    skills: ["go", "postgresql", "sql", "grpc", "kubernetes"],
    minYearsExperience: 2,
    postedDaysAgo: 6,
    status: "open",
  },
  {
    company: "carepulse",
    title: "React Native Developer",
    location: "Pune, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 1500000,
    salaryMax: 2200000,
    currency: "INR",
    description:
      "Own the CarePulse patient mobile app built in React Native with TypeScript. Offline-first appointment flows, push notifications and app-store releases.",
    requirements: ["2+ years React or React Native", "TypeScript", "Shipped a mobile app"],
    niceToHave: ["Expo", "Native modules"],
    skills: ["react native", "typescript", "react", "expo"],
    minYearsExperience: 2,
    postedDaysAgo: 9,
    status: "open",
  },
  {
    company: "ledgerly",
    title: "Backend Engineer, Payments (Node.js)",
    location: "Bengaluru, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 2000000,
    salaryMax: 2800000,
    currency: "INR",
    description:
      "Design payment and reconciliation services in Node.js with PostgreSQL and Kafka. Idempotency, ledgers and correctness matter more than speed.",
    requirements: ["3+ years backend development", "Node.js or similar", "Relational database design"],
    niceToHave: ["Kafka", "Payments experience"],
    skills: ["node.js", "typescript", "postgresql", "kafka", "sql"],
    minYearsExperience: 3,
    postedDaysAgo: 15,
    status: "open",
  },
  {
    company: "tallyho",
    title: "Product Engineer, Dashboards",
    location: "Gurugram, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1100000,
    salaryMax: 1600000,
    currency: "INR",
    description:
      "Build customer-facing analytics dashboards with React and D3, backed by Python and SQL services. Turn messy sales data into clear charts.",
    requirements: ["React", "Comfort with SQL", "Some Python"],
    niceToHave: ["D3 or charting libraries", "dbt"],
    skills: ["react", "typescript", "python", "sql", "d3"],
    minYearsExperience: 1,
    postedDaysAgo: 4,
    status: "open",
  },
  {
    company: "kartwise",
    title: "Software Engineer, Search Relevance",
    location: "Mumbai, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 2400000,
    salaryMax: 3400000,
    currency: "INR",
    description:
      "Improve product search for millions of shoppers: Elasticsearch, embeddings and ranking experiments. Python and Java services.",
    requirements: ["3+ years software engineering", "Python or Java", "Search or ranking experience"],
    niceToHave: ["Elasticsearch", "Vector search"],
    skills: ["python", "java", "elasticsearch", "vector search", "sql"],
    minYearsExperience: 3,
    postedDaysAgo: 11,
    status: "open",
  },
  {
    company: "brightpath",
    title: "Contract Next.js Developer (6 months)",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "contract",
    seniority: "mid",
    salaryMin: 150000,
    salaryMax: 200000,
    currency: "INR",
    description:
      "Six-month contract to rebuild a retail client's marketing site in Next.js with a headless CMS. Monthly rate shown.",
    requirements: ["Next.js", "TypeScript", "Headless CMS experience"],
    niceToHave: ["Sanity or Contentful", "SEO"],
    skills: ["next.js", "typescript", "react", "sanity"],
    minYearsExperience: 2,
    postedDaysAgo: 7,
    status: "open",
  },

  // Poor fits for the demo candidate (but good for the other seeded candidates).
  {
    company: "neuronest",
    title: "Senior Machine Learning Engineer",
    location: "Hyderabad, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "senior",
    salaryMin: 4500000,
    salaryMax: 6500000,
    currency: "INR",
    description:
      "Train and fine-tune document-understanding models with PyTorch. Own evaluation, distributed training and model serving on GPUs.",
    requirements: ["5+ years ML engineering", "PyTorch", "Distributed training"],
    niceToHave: ["Publications", "CUDA"],
    skills: ["python", "pytorch", "machine learning", "cuda", "mlops"],
    minYearsExperience: 5,
    postedDaysAgo: 10,
    status: "open",
  },
  {
    company: "orbitstack",
    title: "DevOps Lead",
    location: "Remote (Global)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "lead",
    salaryMin: 110000,
    salaryMax: 150000,
    currency: "USD",
    description:
      "Lead a team of five SREs running multi-region Kubernetes. Terraform everything, design on-call, and drive our observability roadmap.",
    requirements: ["8+ years in DevOps/SRE", "Kubernetes in production", "Terraform", "Team leadership"],
    niceToHave: ["Prometheus and Grafana", "AWS and GCP"],
    skills: ["kubernetes", "terraform", "aws", "prometheus", "linux"],
    minYearsExperience: 8,
    postedDaysAgo: 3,
    status: "open",
  },
  {
    company: "tallyho",
    title: "Data Analyst",
    location: "Gurugram, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 700000,
    salaryMax: 1000000,
    currency: "INR",
    description:
      "Answer business questions for D2C brands with SQL, Excel and Power BI. Build weekly reports and help customers understand their numbers.",
    requirements: ["Strong SQL", "Excel", "A BI tool such as Power BI or Tableau"],
    niceToHave: ["Python (pandas)", "Statistics"],
    skills: ["sql", "excel", "power bi", "python", "statistics"],
    minYearsExperience: 0,
    postedDaysAgo: 5,
    status: "open",
  },
  {
    company: "carepulse",
    title: "Senior Data Analyst, Clinical Operations",
    location: "Pune, India",
    remoteType: "hybrid",
    employmentType: "full_time",
    seniority: "senior",
    salaryMin: 2000000,
    salaryMax: 2800000,
    currency: "INR",
    description:
      "Lead analytics for clinic operations: wait times, utilisation and patient outcomes. SQL, Tableau and Python.",
    requirements: ["4+ years analytics", "Advanced SQL", "Tableau"],
    niceToHave: ["Healthcare data", "Python"],
    skills: ["sql", "tableau", "python", "statistics"],
    minYearsExperience: 4,
    postedDaysAgo: 14,
    status: "open",
  },
  {
    company: "kartwise",
    title: "Site Reliability Engineer II",
    location: "Mumbai, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 2200000,
    salaryMax: 3000000,
    currency: "INR",
    description:
      "Keep the marketplace up during sale events: Kubernetes, AWS, incident response and capacity planning.",
    requirements: ["3+ years SRE/DevOps", "AWS", "Kubernetes", "Linux"],
    niceToHave: ["Terraform", "Go"],
    skills: ["kubernetes", "aws", "linux", "terraform", "go"],
    minYearsExperience: 3,
    postedDaysAgo: 18,
    status: "open",
  },
  {
    company: "brightpath",
    title: "Java Backend Developer",
    location: "Chennai, India",
    remoteType: "onsite",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 1200000,
    salaryMax: 1800000,
    currency: "INR",
    description: "Build Spring Boot microservices for a large bank's lending platform.",
    requirements: ["3+ years Java", "Spring Boot", "Oracle or PostgreSQL"],
    niceToHave: ["Microservices", "Kafka"],
    skills: ["java", "spring boot", "sql", "kafka"],
    minYearsExperience: 3,
    postedDaysAgo: 22,
    status: "open",
  },
  {
    company: "neuronest",
    title: "Applied AI Engineer (LLM Apps)",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 2500000,
    salaryMax: 3600000,
    currency: "INR",
    description:
      "Ship LLM-powered features for enterprise customers: prompt design, retrieval-augmented generation, evaluations and tool-calling agents. TypeScript or Python.",
    requirements: ["2+ years software engineering", "Built an LLM application", "TypeScript or Python"],
    niceToHave: ["Agents and tool calling", "Evaluation frameworks", "Vector databases"],
    skills: ["typescript", "python", "llm", "vector search", "node.js"],
    minYearsExperience: 2,
    postedDaysAgo: 2,
    status: "open",
  },

  // Closed postings (should be filtered out of matches).
  {
    company: "ledgerly",
    title: "Frontend Intern",
    location: "Bengaluru, India",
    remoteType: "onsite",
    employmentType: "internship",
    seniority: "intern",
    salaryMin: 30000,
    salaryMax: 40000,
    currency: "INR",
    description: "Summer internship building React screens for the invoicing product.",
    requirements: ["React basics"],
    niceToHave: [],
    skills: ["react", "javascript"],
    minYearsExperience: 0,
    postedDaysAgo: 60,
    status: "closed",
  },
  {
    company: "forgekit",
    title: "Developer Advocate",
    location: "Remote (Global)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "mid",
    salaryMin: 60000,
    salaryMax: 80000,
    currency: "USD",
    description: "Write tutorials, give talks and build demos with ForgeKit and Next.js.",
    requirements: ["Strong writing", "Next.js", "Public speaking"],
    niceToHave: ["YouTube or blog audience"],
    skills: ["next.js", "typescript", "technical writing"],
    minYearsExperience: 2,
    postedDaysAgo: 45,
    status: "closed",
  },
  {
    company: "orbitstack",
    title: "Junior Platform Engineer",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1000000,
    salaryMax: 1400000,
    currency: "INR",
    description:
      "Learn platform engineering on a friendly team: Docker, Kubernetes basics, CI pipelines and scripting in Python or TypeScript.",
    requirements: ["Linux basics", "Docker", "Python or TypeScript scripting"],
    niceToHave: ["GitHub Actions", "Kubernetes"],
    skills: ["docker", "linux", "python", "typescript", "github actions"],
    minYearsExperience: 0,
    postedDaysAgo: 4,
    status: "open",
  },
  {
    company: "tallyho",
    title: "Full-Stack Developer (Python + React)",
    location: "Remote (India)",
    remoteType: "remote",
    employmentType: "full_time",
    seniority: "junior",
    salaryMin: 1000000,
    salaryMax: 1500000,
    currency: "INR",
    description:
      "Build features across our FastAPI backend and React front end: data import flows, alerts and a forecasting UI.",
    requirements: ["React", "Python with FastAPI or Django", "SQL"],
    niceToHave: ["TypeScript", "Celery"],
    skills: ["python", "fastapi", "react", "typescript", "sql"],
    minYearsExperience: 1,
    postedDaysAgo: 6,
    status: "open",
  },
];

/** The candidate linked to the person running the seed (their Clerk user id). */
export const demoCandidate: SeedCandidate = {
  key: "demo",
  name: "Demo Candidate",
  headline: "Full-stack developer (TypeScript, React, Next.js, Node.js)",
  location: "Pune, India",
  yearsExperience: 1,
  summary:
    "Early-career full-stack developer who ships product features end to end. Comfortable across React/Next.js front ends and Node.js APIs, with working Python and SQL. Recently built an AI career assistant with tool-calling agents and a real-time backend.",
  skills: [
    { name: "TypeScript", level: "advanced", years: 2 },
    { name: "JavaScript", level: "advanced", years: 3 },
    { name: "React", level: "advanced", years: 2 },
    { name: "Next.js", level: "intermediate", years: 1 },
    { name: "Node.js", level: "intermediate", years: 2 },
    { name: "Express", level: "intermediate", years: 1 },
    { name: "Tailwind CSS", level: "advanced", years: 2 },
    { name: "Python", level: "intermediate", years: 2 },
    { name: "SQL", level: "intermediate", years: 1 },
    { name: "PostgreSQL", level: "beginner" },
    { name: "MongoDB", level: "beginner" },
    { name: "Git", level: "advanced", years: 3 },
    { name: "LLM", level: "intermediate", years: 1 },
  ],
  targetRoles: ["Full-Stack Engineer", "Frontend Engineer", "Software Engineer"],
  preferredLocations: ["Pune", "Bengaluru", "Remote"],
  remotePreference: "any",
  salaryExpectation: { min: 1000000, max: 1800000, currency: "INR" },
  openToWork: true,
  resumes: [
    {
      title: "Full-stack resume",
      isPrimary: true,
      summary:
        "Full-stack developer focused on TypeScript, React and Next.js, with Node.js APIs and real-time backends.",
      experience: [
        {
          company: "Sproutly Labs",
          title: "Software Engineering Intern",
          location: "Remote",
          startDate: "2026-01",
          endDate: "2026-06",
          bullets: [
            "Built a customer onboarding flow in Next.js and Tailwind CSS.",
            "Worked on REST endpoints in Node.js and Express.",
            "Helped with bug fixes and code reviews.",
          ],
        },
        {
          company: "Freelance",
          title: "Web Developer",
          startDate: "2025-06",
          bullets: [
            "Made websites for local businesses using React.",
            "Set up hosting and analytics for clients.",
          ],
        },
      ],
      education: [
        {
          school: "Westbridge Institute of Technology (fictional)",
          degree: "B.Tech",
          field: "Computer Science and Engineering",
          startDate: "2024",
          endDate: "2028",
        },
      ],
      projects: [
        {
          name: "Pathwise",
          description:
            "AI career assistant that matches candidates to jobs and drafts cover letters, with Clerk auth and a Convex backend.",
          tech: ["Next.js", "TypeScript", "Convex", "Clerk"],
        },
        {
          name: "Clip tracker",
          description: "Dashboard that logs short-form video clips and their view counts.",
          tech: ["React", "Node.js", "Convex"],
        },
        {
          name: "Portfolio site",
          description: "Personal portfolio with a projects carousel and contact form.",
          tech: ["Next.js", "Tailwind CSS"],
        },
      ],
      skills: ["TypeScript", "React", "Next.js", "Node.js", "Express", "Tailwind CSS", "Python", "SQL", "Git"],
    },
    {
      title: "Backend-focused resume",
      isPrimary: false,
      summary: "Developer who enjoys APIs, data modelling and backend systems in Node.js and Python.",
      experience: [
        {
          company: "Sproutly Labs",
          title: "Software Engineering Intern",
          location: "Remote",
          startDate: "2026-01",
          endDate: "2026-06",
          bullets: [
            "Wrote Node.js/Express endpoints for user onboarding.",
            "Modelled data for onboarding events.",
          ],
        },
      ],
      education: [
        {
          school: "Westbridge Institute of Technology (fictional)",
          degree: "B.Tech",
          field: "Computer Science and Engineering",
          startDate: "2024",
          endDate: "2028",
        },
      ],
      projects: [
        {
          name: "Pathwise backend",
          description: "Convex schema, seed data and vector-search job matching for an AI career agent.",
          tech: ["Convex", "TypeScript", "Embeddings"],
        },
      ],
      skills: ["Node.js", "TypeScript", "Python", "SQL", "PostgreSQL", "Convex"],
    },
  ],
};

/** Extra fictional candidates, to check that data stays per user. */
export const otherCandidates: SeedCandidate[] = [
  {
    key: "analyst",
    clerkUserId: "seed_user_analyst",
    name: "Riya Kulkarni (fictional)",
    headline: "Data analyst (SQL, Power BI, Python)",
    location: "Gurugram, India",
    yearsExperience: 2,
    summary: "Analyst who turns sales and operations data into dashboards and weekly decisions.",
    skills: [
      { name: "SQL", level: "advanced", years: 2 },
      { name: "Excel", level: "expert", years: 3 },
      { name: "Power BI", level: "advanced", years: 2 },
      { name: "Python", level: "intermediate", years: 1 },
      { name: "Statistics", level: "intermediate" },
      { name: "Tableau", level: "beginner" },
    ],
    targetRoles: ["Data Analyst", "Business Analyst"],
    preferredLocations: ["Gurugram", "Delhi", "Remote"],
    remotePreference: "any",
    openToWork: true,
    resumes: [
      {
        title: "Analyst resume",
        isPrimary: true,
        summary: "Data analyst with 2 years of SQL and BI reporting.",
        experience: [
          {
            company: "RetailMetrics",
            title: "Data Analyst",
            startDate: "2024-07",
            bullets: ["Built weekly Power BI sales dashboards.", "Wrote SQL for ad-hoc analysis."],
          },
        ],
        education: [{ school: "Delhi University", degree: "B.Sc", field: "Statistics" }],
        projects: [],
        skills: ["SQL", "Excel", "Power BI", "Python"],
      },
    ],
  },
  {
    key: "devops",
    clerkUserId: "seed_user_devops",
    name: "Arjun Menon (fictional)",
    headline: "Senior DevOps engineer (Kubernetes, Terraform, AWS)",
    location: "Kochi, India",
    yearsExperience: 9,
    summary: "Platform engineer who has run Kubernetes in production for 6 years and led SRE teams.",
    skills: [
      { name: "Kubernetes", level: "expert", years: 6 },
      { name: "Terraform", level: "expert", years: 5 },
      { name: "AWS", level: "expert", years: 7 },
      { name: "Linux", level: "expert", years: 9 },
      { name: "Prometheus", level: "advanced", years: 4 },
      { name: "Go", level: "intermediate", years: 2 },
      { name: "Python", level: "advanced", years: 6 },
    ],
    targetRoles: ["DevOps Lead", "Staff SRE", "Platform Engineering Manager"],
    preferredLocations: ["Remote"],
    remotePreference: "remote",
    openToWork: true,
    resumes: [
      {
        title: "SRE resume",
        isPrimary: true,
        summary: "DevOps lead with 9 years in infrastructure.",
        experience: [
          {
            company: "CloudHarbor",
            title: "Lead SRE",
            startDate: "2021-04",
            bullets: ["Led a 6-person SRE team.", "Migrated 40 services to Kubernetes."],
          },
        ],
        education: [{ school: "NIT Calicut", degree: "B.Tech", field: "Electronics" }],
        projects: [],
        skills: ["Kubernetes", "Terraform", "AWS", "Linux", "Prometheus"],
      },
    ],
  },
];

/** Sample activity for the demo candidate, keyed by job title. */
export const demoApplications: {
  jobTitle: string;
  status: "saved" | "applied" | "interviewing";
  appliedDaysAgo?: number;
  notes?: string;
}[] = [
  { jobTitle: "Frontend Engineer, Next.js", status: "saved", notes: "Remote, strong match. Tailor the summary first." },
  { jobTitle: "Full-Stack Engineer (TypeScript)", status: "applied", appliedDaysAgo: 1 },
  {
    jobTitle: "Software Engineer, Patient Apps",
    status: "interviewing",
    appliedDaysAgo: 6,
    notes: "Recruiter screen done; technical round next week.",
  },
];

export const demoCoverLetter = {
  jobTitle: "Full-Stack Engineer (TypeScript)",
  tone: "warm, concise",
  content: `Dear Ledgerly hiring team,

I'm applying for the Full-Stack Engineer (TypeScript) role. I build web products end to end in React, Next.js and Node.js, and I'd love to bring that to invoicing tools that small businesses rely on every day.

During my internship at Sproutly Labs I built a customer onboarding flow in Next.js and the Node.js endpoints behind it. Outside work I built Pathwise, an AI career assistant with a real-time backend, which taught me to own a feature from data model to UI.

I'm keen to learn the accounting domain and to ship weekly with your team. Thank you for considering my application.

Best regards,
Demo Candidate`,
};

export const demoSuggestions: {
  section: "summary" | "experience" | "skills";
  original?: string;
  suggested: string;
  reason: string;
  jobTitle?: string;
}[] = [
  {
    section: "summary",
    original: "Full-stack developer focused on TypeScript, React and Next.js, with Node.js APIs and real-time backends.",
    suggested:
      "Full-stack TypeScript developer who ships product features end to end: Next.js and React front ends, Node.js APIs and SQL data models.",
    reason: "Leads with outcomes and names SQL, which the Ledgerly role lists as a requirement.",
    jobTitle: "Full-Stack Engineer (TypeScript)",
  },
  {
    section: "experience",
    original: "Helped with bug fixes and code reviews.",
    suggested: "Fixed 30+ production bugs and reviewed teammates' pull requests weekly.",
    reason: "Vague bullet; quantify impact and show ownership.",
  },
  {
    section: "skills",
    suggested: "Add Playwright (end-to-end testing) once you've used it in a project.",
    reason: "ForgeKit's Frontend Engineer role lists Playwright as a nice-to-have.",
    jobTitle: "Frontend Engineer, Next.js",
  },
];
