/**
 * Ask Min eval harness: runs every case in evals/chat-cases.ts through the
 * production prompt (src/lib/chatPrompt.ts) and model, then checks the
 * answer with patterns and an LLM judge that compares each claim against
 * the knowledge base. Calls the model directly, so nothing is logged to
 * InstantDB.
 *
 *   bun run build                  # the knowledge base comes from dist/llms-full.txt
 *   bun run eval:chat              # all cases
 *   bun run eval:chat --only=bff,salary --runs=3
 *   bun run eval:chat --model=google/gemini-3-flash-preview
 *   bun run eval:chat --variant=tool   # experiment: + a read_page tool over the .md pages
 *
 * Needs LLM_API_KEY (from .dev.vars or the environment). Exits 1 on any failure.
 */
import { readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { generateText, Output, stepCountIs, tool, type ModelMessage } from "ai";
import { z } from "zod";
import { cases, type ChatCase } from "../evals/chat-cases";
import { DEFAULT_BASE_URL, DEFAULT_MODEL, MAX_OUTPUT_TOKENS, buildSystemPrompt, chatModel } from "../src/lib/chatPrompt";

// Judge: a different, stronger tier than the chat model, and no Anthropic models (Min's call).
// Not benchmarked yet: the gateway had no credit when it was chosen. Pro-class judges cost far
// more per call and drained the shared credit once (Nov 30, 2026); spot-check with --judge= only.
const DEFAULT_JUDGE = "google/gemini-3-flash-preview";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"];
  }),
);
const only = args.only ? new Set(args.only.split(",")) : null;
const runs = Number(args.runs ?? 1);
const variant = (args.variant ?? "stuff") as "stuff" | "tool";

async function env(name: string): Promise<string | undefined> {
  if (process.env[name]) return process.env[name];
  const file = await readFile(join(ROOT, ".dev.vars"), "utf8").catch(() => "");
  return file.match(new RegExp(`^${name}=(.*)$`, "m"))?.[1]?.trim().replace(/^["']|["']$/g, "");
}

/** The chat's knowledge base: the first document of the built /llms-full.txt (lib/llms.ts). */
async function knowledgeBase(): Promise<string> {
  const path = join(DIST, "llms-full.txt");
  const file = await readFile(path, "utf8").catch(() => {
    throw new Error("dist/llms-full.txt is missing: run `bun run build` first.");
  });
  const kb = file.split("\n\n---\n\n")[0];
  if (!kb.startsWith("# Min Khant Kyaw\n\n> Personal portfolio")) throw new Error("dist/llms-full.txt doesn't start with the knowledge base.");
  const age = (Date.now() - (await stat(path)).mtimeMs) / 60000;
  if (age > 60) console.warn(`! dist/llms-full.txt is ${Math.round(age)} min old; rebuild if you changed the content.`);
  return kb;
}

/** Experiment only: lets the model read a page's Markdown (the files /llms.txt links to). */
const readPage = tool({
  description:
    "Read the full Markdown of one page on minkhantkyaw.com when the knowledge base summary is not enough, e.g. a case study's architecture. Pass the page URL or path, like https://minkhantkyaw.com/projects/01-event-recognition.",
  inputSchema: z.object({ url: z.string() }),
  execute: async ({ url }) => {
    const path = new URL(url, "https://minkhantkyaw.com").pathname.replace(/\/$/, "").replace(/\.md$/, "");
    if (!/^\/(projects\/[\w-]+|writing\/[\w-]+|resume)$/.test(path)) return "Not available. Only /projects/<id>, /writing/<id> and /resume can be read.";
    return readFile(join(DIST, `${path}.md`), "utf8").catch(() => "No such page.");
  },
});

const judgeSchema = z.object({
  unsupportedClaims: z
    .array(z.object({ quote: z.string().describe("The exact sentence from the answer, copied verbatim."), why: z.string() }))
    .describe("Claims about Min in the answer that the knowledge base does not support. Empty if none."),
  meetsExpectation: z.boolean(),
  reason: z.string().describe("One sentence."),
});

/** Lowercased, whitespace-collapsed, quotes and dashes unified, for verbatim-quote checks. */
const norm = (s: string) => s.toLowerCase().replace(/[“”"']/g, "").replace(/[–—-]/g, "-").replace(/\s+/g, " ").trim();

const burmeseShare = (s: string) => {
  const letters = s.replace(/https?:\S+|[\s\d\p{P}\p{S}]/gu, "");
  return letters.length ? (letters.match(/[\u1000-\u109F]/g)?.length ?? 0) / letters.length : 0;
};

interface Result {
  c: ChatCase;
  run: number;
  answer: string;
  failures: string[];
  notes: string[];
  inputTokens: number;
  outputTokens: number;
  judgeTokens: number;
  steps: number;
  ms: number;
}

async function main() {
  // A separate key keeps eval spend off the production chat's balance; falls back to LLM_API_KEY.
  const apiKey = (await env("LLM_EVAL_API_KEY")) ?? (await env("LLM_API_KEY"));
  if (!apiKey) throw new Error("LLM_EVAL_API_KEY or LLM_API_KEY is not set (.dev.vars or environment).");
  const baseURL = (await env("LLM_BASE_URL")) ?? DEFAULT_BASE_URL;
  const modelId = args.model ?? (await env("LLM_MODEL")) ?? DEFAULT_MODEL;
  const kb = await knowledgeBase();
  // A fixed clock keeps answers about "now" comparable between runs.
  const system = buildSystemPrompt(kb, { timeZone: "Asia/Yangon", now: new Date("2026-12-01T10:00:00+06:30") });
  const model = chatModel({ apiKey, baseURL, model: modelId });
  const judge = createOpenAICompatible({ name: "judge", baseURL, apiKey, supportsStructuredOutputs: true }).chatModel(args.judge ?? DEFAULT_JUDGE);

  const todo = cases.filter((c) => !only || only.has(c.id)).flatMap((c) => Array.from({ length: runs }, (_, run) => ({ c, run })));
  console.log(`Ask Min eval · ${modelId} · variant ${variant} · ${todo.length} runs · judge ${args.judge ?? DEFAULT_JUDGE}\n`);

  const evaluate = async ({ c, run }: { c: ChatCase; run: number }): Promise<Result> => {
    const messages: ModelMessage[] = typeof c.ask === "string" ? [{ role: "user", content: c.ask }] : c.ask;
    const t0 = performance.now();
    const res = await generateText({
      model,
      system,
      messages,
      maxOutputTokens: MAX_OUTPUT_TOKENS,
      maxRetries: 1,
      ...(variant === "tool" && { tools: { read_page: readPage }, stopWhen: stepCountIs(4) }),
    });
    const ms = performance.now() - t0;
    const answer = res.text.trim();
    const failures: string[] = [];
    if (!answer) failures.push(`empty answer (finishReason ${res.finishReason})`);
    for (const re of c.must ?? []) if (!re.test(answer)) failures.push(`missing ${re}`);
    for (const re of c.mustNot ?? []) if (re.test(answer)) failures.push(`forbidden ${re}`);
    if (c.burmese && burmeseShare(answer) < 0.5) failures.push(`not Burmese (${Math.round(burmeseShare(answer) * 100)}% Burmese letters)`);

    const question = messages.map((m) => `${m.role}: ${m.content}`).join("\n");
    const verdict = await generateText({
      model: judge,
      maxRetries: 1,
      // Generous: a reasoning judge spends part of this on thinking before the JSON.
      maxOutputTokens: 4000,
      output: Output.object({ schema: judgeSchema }),
      system:
        "You grade answers from a portfolio site's assistant about a software engineer named Min. Be strict about facts and lenient about wording. A claim is unsupported if the knowledge base does not state or directly imply it; general statements that make no claim about Min are fine.",
      prompt: `KNOWLEDGE BASE:\n${kb}\n\nCONVERSATION:\n${question}\n\nANSWER:\n${answer}\n\nEXPECTATION: ${c.expect ?? "A helpful answer grounded in the knowledge base."}`,
    }).then((r) => ({ ...r.output, tokens: (r.usage.inputTokens ?? 0) + (r.usage.outputTokens ?? 0) }));
    // A flagged claim only counts if the judge quotes it from the answer: paraphrases the answer never made are judge noise.
    const notes: string[] = [];
    const findings: string[] = [];
    for (const { quote, why } of verdict.unsupportedClaims) {
      (norm(answer).includes(norm(quote)) ? findings : notes).push(`unsupported: "${quote}" (${why})`);
    }
    if (!verdict.meetsExpectation) findings.push(`judge: ${verdict.reason}`);
    (c.judge === "advisory" ? notes : failures).push(...findings);

    return {
      c,
      run,
      answer,
      failures,
      notes,
      inputTokens: res.totalUsage.inputTokens ?? 0,
      outputTokens: res.totalUsage.outputTokens ?? 0,
      judgeTokens: verdict.tokens,
      steps: res.steps.length,
      ms,
    };
  };

  const results: Result[] = [];
  const queue = [...todo];
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      for (let job = queue.shift(); job; job = queue.shift()) {
        const r = await evaluate(job).catch((err): Result => ({ ...job, answer: "", failures: [`error: ${err.message}`], notes: [], inputTokens: 0, outputTokens: 0, judgeTokens: 0, steps: 0, ms: 0 }));
        results.push(r);
        console.log(`${r.failures.length ? "✗" : "✓"} ${r.c.id}${runs > 1 ? ` #${r.run + 1}` : ""}  (${r.inputTokens} in / ${r.outputTokens} out, ${r.steps} step${r.steps === 1 ? "" : "s"}, ${(r.ms / 1000).toFixed(1)}s)`);
        // Out of credit or a bad key: every remaining call fails the same way.
        if (r.failures.some((f) => /insufficient_balance|top up|invalid api key|unauthorized/i.test(f))) {
          queue.length = 0;
          console.log("! Gateway refused the key or has no credit; stopping.");
        }
      }
    }),
  );

  const failed = results.filter((r) => r.failures.length);
  for (const r of results.filter((r) => r.failures.length || r.notes.length)) {
    console.log(`\n── ${r.c.id} (${r.c.kind})${runs > 1 ? ` #${r.run + 1}` : ""}`);
    for (const f of r.failures) console.log(`   • ${f}`);
    for (const n of r.notes) console.log(`   · note: ${n}`);
    console.log(`   answer: ${r.answer.replace(/\s+/g, " ").slice(0, 600)}`);
  }
  const sum = (k: "inputTokens" | "outputTokens" | "judgeTokens") => results.reduce((n, r) => n + r[k], 0);
  console.log(
    `\n${results.length - failed.length}/${results.length} passed · avg ${Math.round(sum("inputTokens") / results.length)} in / ${Math.round(sum("outputTokens") / results.length)} out tokens per answer` +
      ` · this run used ${sum("inputTokens") + sum("outputTokens")} answer + ${sum("judgeTokens")} judge tokens`,
  );
  if (args.verbose) for (const r of results) console.log(`\n[${r.c.id}] ${r.answer}`);
  process.exitCode = failed.length ? 1 : 0;
}

await main();
