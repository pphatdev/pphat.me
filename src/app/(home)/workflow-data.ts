/** A folder inside `02 Create Agent Architecture`. */
export interface WorkflowDoc {
    name: string;
    role: string;
    items: string[];
    twoCol?: boolean;
}

/** A stage in Me & My Agent Flow. */
export interface WorkflowStep {
    index: number;
    label: string;
    sub?: string;
    actor: "you" | "you + agent" | "agent";
    terminal?: boolean;
}

/** The 7 folders that make up the agent architecture. */
export const WORKFLOW_DOCS: WorkflowDoc[] = [
    {
        name: "project",
        role: "what we are building",
        items: ["glossary", "roadmap", "flow", "features", "…etc"],
    },
    {
        name: "development",
        role: "how we build it",
        items: ["architecture", "database", "api", "standards", "testing", "setup"],
    },
    {
        name: "operations",
        role: "how it runs",
        items: ["environments", "deployment", "monitoring"],
    },
    {
        name: "rules",
        role: "do & don't",
        items: ["do-and-dont", "workflow"],
    },
    {
        name: "skills",
        role: "repeatable playbooks",
        items: [
            "create-feature",
            "create-api-endpoint",
            "create-migration",
            "create-ui-screen",
            "write-tests",
            "code-review",
            "security-review",
            "fix-bug",
            "deploy",
            "update-docs",
            "…and more",
        ],
        twoCol: true,
    },
    {
        name: "test",
        role: "how we verify",
        items: ["strategy", "test-cases"],
    },
    {
        name: "tasks",
        role: "what's next & done",
        items: ["backlog", "in-progress", "changelog"],
    },
];

/** Named playbooks in skills/ (the list closes with "…and more"). */
export const WORKFLOW_SKILLS_COUNT = (WORKFLOW_DOCS.find((d) => d.name === "skills")?.items.length ?? 1) - 1;

/** The 6 stages of Me & My Agent Flow. */
export const WORKFLOW_STEPS: WorkflowStep[] = [
    { index: 1, label: "Imagine UI", actor: "you" },
    { index: 2, label: "Create Agent Architecture", actor: "you + agent" },
    { index: 3, label: "Implement Tasks", sub: "start with full operation", actor: "agent" },
    { index: 4, label: "Review", actor: "you" },
    { index: 5, label: "Staging", actor: "agent" },
    { index: 6, label: "Shipping", actor: "you", terminal: true },
];
