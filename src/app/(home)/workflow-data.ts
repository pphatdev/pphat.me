/** A context folder in the agent architecture: its purpose and the files/skills inside it. */
export interface WorkflowDoc {
    id: string;
    name: string;
    role: string;
    items: string[];
    /** Width in SVG viewBox units (1220-wide canvas); skills spans two columns. */
    width: number;
    twoCol?: boolean;
}

/** A stage on the main workflow trunk from idea to production. */
export interface WorkflowStep {
    id: "imagine" | "architecture" | "implement" | "review" | "staging" | "ship";
    index: number;
    label: string;
    actor: "you" | "you + agent" | "agent";
    tag: string;
    note: string;
    gate?: boolean;
    terminal?: boolean;
}

/** A feedback branch from a gate (or ship) looping back to an earlier stage. */
export interface WorkflowLoop {
    id: "changes" | "fix" | "update-docs";
    label: string;
    branchLabel: string;
    from: WorkflowStep["id"];
    to: WorkflowStep["id"];
    note: string;
}

/** The agent architecture: what each folder is for, and what it holds. */
export const WORKFLOW_DOCS: WorkflowDoc[] = [
    { id: "doc-project", name: "project", role: "what we are building", items: ["glossary", "roadmap", "flow", "features"], width: 138 },
    { id: "doc-development", name: "development", role: "how we build it", items: ["architecture", "database", "api", "standards", "testing", "setup"], width: 136 },
    { id: "doc-operations", name: "operations", role: "how it runs", items: ["environments", "deployment", "monitoring"], width: 130 },
    { id: "doc-rules", name: "rules", role: "do & don't", items: ["do & don't", "workflow"], width: 118 },
    {
        id: "doc-skills",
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
        width: 294,
        twoCol: true,
    },
    { id: "doc-test", name: "test", role: "how we know it works", items: ["strategy", "test-cases"], width: 138 },
    { id: "doc-tasks", name: "tasks", role: "what's next, and done", items: ["backlog", "in-progress", "changelog"], width: 142 },
];

/** Named skills (the skills list ends with "…and more"). */
export const WORKFLOW_SKILLS_COUNT = (WORKFLOW_DOCS.find((d) => d.name === "skills")?.items.length ?? 1) - 1;

/** The six stages from idea to production. */
export const WORKFLOW_STEPS: WorkflowStep[] = [
    {
        id: "imagine",
        index: 1,
        label: "imagine ui",
        actor: "you",
        tag: "root",
        note: "Define the interface, product intent and visual direction before writing code.",
    },
    {
        id: "architecture",
        index: 2,
        label: "agent architecture",
        actor: "you + agent",
        tag: `${WORKFLOW_DOCS.length} dirs`,
        note: "Co-author the 7 context folders: specs, standards, rules, playbooks and task queue.",
    },
    {
        id: "implement",
        index: 3,
        label: "implement tasks",
        actor: "agent",
        tag: "exec",
        note: "Reads all 7 context folders before every task and ships features with full operations.",
    },
    {
        id: "review",
        index: 4,
        label: "review",
        actor: "you",
        tag: "gate",
        gate: true,
        note: "Inspect diffs, UX craft and edge cases — approve to staging, or loop back with changes.",
    },
    {
        id: "staging",
        index: 5,
        label: "staging",
        actor: "agent",
        tag: "gate",
        gate: true,
        note: "Deploy preview environment and verify checks — pass to ship, or loop back to fix.",
    },
    {
        id: "ship",
        index: 6,
        label: "ship",
        actor: "you",
        tag: "prod",
        terminal: true,
        note: "Release to production, then sync tasks/ and docs back into the agent architecture.",
    },
];

/** Feedback loops branching back up the tree. */
export const WORKFLOW_LOOPS: WorkflowLoop[] = [
    {
        id: "changes",
        label: "changes",
        branchLabel: "needs changes",
        from: "review",
        to: "implement",
        note: "Review requested changes — returns to 03 implement tasks for another pass.",
    },
    {
        id: "fix",
        label: "fix",
        branchLabel: "issue found",
        from: "staging",
        to: "implement",
        note: "Staging caught an issue — returns to 03 implement tasks to patch and re-verify.",
    },
    {
        id: "update-docs",
        label: "update docs",
        branchLabel: "update docs & tasks/",
        from: "ship",
        to: "architecture",
        note: "Post-ship sync — updates tasks/ changelog and architecture docs for the next cycle.",
    },
];

export const WORKFLOW_SUMMARY =
    "I imagine the UI; together we write the agent architecture; the agent implements the tasks with full operations; I review, it goes to staging, then it ships.";
