/**
 * Lesson QA crawler (docs/LESSON_QA_RUBRIC.md). Run: `npm run crawl -- L2-1` (any lesson ID).
 *
 * Options (after the lesson ID):
 *   --base=http://localhost:3000   use a server that is already running (also `QA_BASE_URL`)
 *   --prod                         when it has to start one: `next build` + `next start` instead of `next dev`
 *   --port=3217                    port for a server it starts
 *   --theme=light                  crawl in the light theme (default: the app's default, dark); shots go to tmp/qa/<id>-light/
 *
 * It connects to a running dev / production server (or starts `next dev` and stops it afterwards), opens Dev
 * Mode (`?dev=1` + the "Dev Mode (Unlock All)" switch, which saves no progress), and walks every step of the
 * lesson with the Step jumper at 1440x900 (desktop) and 390x844 (mobile). Nothing is tapped inside a step, so
 * nothing is graded and no audio plays; any audio that starts on its own is reported as auto-play.
 *
 * Writes `tmp/qa/<lessonId>/`:
 *   step-01-desktop.png, step-01-mobile.png, …  full-page screenshots without the Dev chrome (the DEV MODE bar
 *                                               and the floating QA button are hidden for the shot only)
 *   lesson-dump.md                              per step: rendered heading and text, the compiled copy (intro,
 *                                               card text, footnotes, choices, right / wrong feedback), the right
 *                                               answer, audio keys with MP3 durations (flagged when suspiciously
 *                                               long or short), and console / overflow / auto-play warnings
 *
 * Exits non-zero when a step has a console error, a hydration warning, horizontal overflow or auto-play.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type Page } from "playwright";
import { AUDIO_CLIPS_BY_KEY, contrastAudioKey, glueAudioKey, phraseAudioKey, wordAudioKey, type AudioClipKind } from "../src/data/audioManifest";
import { copyText, resolveCopy } from "../src/data/copy";
import { GLOSSARY } from "../src/data/entities/glossary";
import { letterByGlyph } from "../src/data/entities/letters";
import { LESSON_IDS } from "../src/data/mvpCurriculum";
import { EAR_CONTRASTS, GLUE_IDS, WORD_IDS, WORDS } from "../src/data/mvpLexicon";
import type { LessonId, WordId } from "../src/data/types";
import { buildLessonPlan, storySentences, type LessonStep } from "../src/engine/lessonPlan";
import { phraseChunks, phraseWords } from "../src/lib/phrasePlayback";

const ROOT = join(__dirname, "..");
const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const lessonId = args.find((a) => !a.startsWith("--")) as LessonId | undefined;
const port = Number(flag("port") ?? 3217);
const prod = args.includes("--prod");
/** `--theme=light|dark`: saved as `badra-theme` before the first paint, as a returning learner's choice would be. */
const theme = flag("theme");

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;
type ViewportName = (typeof VIEWPORTS)[number]["name"];

/** Short clips (one letter, syllable or word): flag them for an ear check outside this range (rubric §6). */
const SHORT_KINDS: ReadonlySet<AudioClipKind> = new Set(["letter", "syllable", "word", "glue", "article", "contrast", "duel", "token"]);
const MAX_SHORT_MS = 1500;
const MIN_MS = 200;

/** Console noise that is not a page problem. */
const NOISE = /Download the React DevTools|\[HMR\]|\[Fast Refresh\]|webpack-hmr|turbopack-hmr/i;
const HYDRATION = /hydrat|did not match|server rendered/i;

/* ---------- Server ---------- */

async function reachable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    return res.status < 500;
  } catch {
    return false;
  }
}

function nextBin(): string {
  return require.resolve("next/dist/bin/next", { paths: [ROOT] });
}

async function startServer(): Promise<{ base: string; child: ChildProcess }> {
  const base = `http://localhost:${port}`;
  if (prod) {
    console.log("Building (next build)…");
    const build = spawnSync(process.execPath, [nextBin(), "build"], { cwd: ROOT, stdio: "inherit" });
    if (build.status !== 0) throw new Error("next build failed");
  }
  console.log(`Starting next ${prod ? "start" : "dev"} on port ${port}…`);
  const child = spawn(process.execPath, [nextBin(), prod ? "start" : "dev", "-p", String(port)], { cwd: ROOT, stdio: "ignore" });
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next ${prod ? "start" : "dev"} exited with code ${child.exitCode}`);
    if (await reachable(`${base}/learn`)) return { base, child };
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`no server on ${base} after 120 s`);
}

function stopServer(child: ChildProcess) {
  if (child.exitCode !== null || child.pid === undefined) return;
  // `next` forks a worker: on Windows only taskkill /T takes the whole tree down.
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

/* ---------- Audio ---------- */

async function findFfmpeg(): Promise<string | null> {
  const bin = await import("ffmpeg-static").then((m) => m.default as unknown as string | null).catch(() => null);
  return process.env.FFMPEG_PATH?.trim() || bin || null;
}

function clipMs(ffmpeg: string | null, key: string): number | null {
  const file = join(ROOT, "public", "audio", `${key}.mp3`);
  if (!ffmpeg || !existsSync(file)) return null;
  const run = spawnSync(ffmpeg, ["-hide_banner", "-i", file], { encoding: "utf8" });
  const m = /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/.exec(run.stderr ?? "");
  return m ? Math.round((Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3])) * 1000) : null;
}

const isWordId = (v: string): v is WordId => (WORD_IDS as readonly string[]).includes(v);

/** Every clip a step can play: its words, letters, glue words, ear contrast, phrase, and the clips its copy tokens open. */
function stepAudioKeys(step: LessonStep): string[] {
  const keys = new Set<string>();
  const add = (key: string | null | undefined) => {
    if (key && AUDIO_CLIPS_BY_KEY.has(key)) keys.add(key);
  };
  const walk = (value: unknown, field = "") => {
    if (typeof value === "string") {
      if (isWordId(value)) add(wordAudioKey(value));
      if ((GLUE_IDS as readonly string[]).includes(value) && /glue|introduces/i.test(field)) add(glueAudioKey(value as never));
      if (/^letters?$|spotlight/.test(field)) for (const ch of value) add(letterByGlyph(ch)?.audioKey);
      if (/\s|\{/.test(value)) {
        // Word popovers and glossary terms open a card with a tap-to-play clip.
        try {
          for (const part of resolveCopy(value)) {
            if (part.lang === "ar" && part.wordRef) add(wordAudioKey(part.wordRef));
            if (part.lang === "term") add(GLOSSARY[part.termId].audioKey);
          }
        } catch {
          // Not a copy line.
        }
        for (const [, id] of value.matchAll(/\{glue:([A-Za-z_]+)\}/g)) if ((GLUE_IDS as readonly string[]).includes(id)) add(glueAudioKey(id as never));
        for (const [, id] of value.matchAll(/\{contrast:([A-Za-z_]+)\}/g)) add(contrastAudioKey(id));
      }
      return;
    }
    if (Array.isArray(value)) return value.forEach((v) => walk(v, field));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, k);
  };
  walk(step);
  const s = step as unknown as { kind: string; card?: { contrast?: keyof typeof EAR_CONTRASTS }; display?: { type: string; wordId?: WordId } };
  if (s.card?.contrast) for (const side of [EAR_CONTRASTS[s.card.contrast].plain, EAR_CONTRASTS[s.card.contrast].hard]) add(contrastAudioKey(side.id));
  if (s.display?.type === "phrase" && s.display.wordId) add(phraseAudioKey(s.display.wordId));
  // Story sentences: each word's own clip, and a joined وَ word's single clip (`wa_al_katib`).
  const sentences: string[] = [];
  if (step.kind === "story" && step.display.type === "story") sentences.push(...storySentences(step.display.lessonId).map((x) => x.text));
  if (step.kind === "story_sentence") sentences.push(...storySentences(step.lessonId).slice(0, step.index + 1).map((x) => x.text));
  if (step.kind === "read_check" && step.show.type === "sentence") sentences.push(step.show.text);
  for (const text of sentences) for (const chunk of phraseChunks(phraseWords(text))) for (const key of [chunk.key, ...chunk.words.map((w) => w.key)]) add(key);
  return [...keys].sort();
}

/* ---------- Compiled copy ---------- */

/** Every copy line in a compiled step (any slot), with its path, resolved to plain text. IDs are skipped. */
function copyLines(step: LessonStep): Array<[string, string]> {
  const out: Array<[string, string]> = [];
  const walk = (value: unknown, path: string) => {
    if (typeof value === "string") {
      if (!/\s|\{/.test(value) || path === "id") return;
      try {
        out.push([path, copyText(value)]);
      } catch {
        out.push([path, value]);
      }
      return;
    }
    if (Array.isArray(value)) return value.forEach((v, i) => walk(v, `${path}[${i}]`));
    if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) walk(v, path ? `${path}.${k}` : k);
  };
  walk(step, "");
  return out;
}

function rightAnswer(step: LessonStep): string | null {
  // A story beat's light check, and a phrase card's opt-in check, carry their own choices.
  const own = step.kind === "story_sentence" ? (step.check ?? {}) : step.kind === "story" && step.display.type === "phrase" ? (step.display.check ?? {}) : step;
  const s = own as unknown as { correctIndex?: number; choices?: readonly string[]; options?: readonly unknown[] };
  if (typeof s.correctIndex !== "number") return null;
  if (s.choices?.[s.correctIndex] !== undefined) return copyText(s.choices[s.correctIndex]);
  const opt = s.options?.[s.correctIndex];
  if (typeof opt === "string") return isWordId(opt) ? `${opt} (${WORDS[opt].voweled})` : opt;
  return opt === undefined ? null : JSON.stringify(opt);
}

function idList(step: LessonStep): string[] {
  const out: string[] = [];
  const s = step as unknown as Record<string, unknown>;
  for (const field of ["wordId", "words", "wordIds", "options", "compareWith", "fromId"]) {
    const v = s[field];
    const ids = (Array.isArray(v) ? v : [v]).filter((x): x is string => typeof x === "string" && isWordId(x));
    if (ids.length) out.push(`${field}: ${ids.map((id) => `${id} (${WORDS[id as WordId].voweled})`).join(", ")}`);
  }
  return out;
}

/* ---------- Browser ---------- */

interface StepState {
  name: string;
  file: string;
  text: string;
  roleKey: boolean;
}

interface StepCapture {
  heading: string;
  text: string;
  warnings: string[];
  /** Extra states after a tap (a highlight switched on, a later question), each with its own screenshot. */
  states: StepState[];
}

const AUDIO_HOOK = () => {
  const w = window as unknown as { __qaAudio: string[] };
  w.__qaAudio = [];
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function () {
    w.__qaAudio.push(this.currentSrc || this.src);
    return play.call(this);
  };
  if (window.speechSynthesis) {
    const speak = window.speechSynthesis.speak.bind(window.speechSynthesis);
    window.speechSynthesis.speak = (u) => {
      w.__qaAudio.push(`tts:${u.text}`);
      return speak(u);
    };
  }
};

/**
 * For the shot only: hide the Dev chrome, and let the sticky header / footer sit in the page flow. A full-page
 * screenshot otherwise paints the sticky footer across the middle of a long step, as if it covered content.
 */
const HIDE_DEV_CHROME = "[data-qa=dev-toggle],[data-qa=dev-mode-bar]{display:none !important} footer,header{position:static !important}";

async function enableDevMode(page: Page, base: string) {
  await page.goto(`${base}/learn?dev=1`);
  const toggle = page.locator("[data-qa=dev-toggle]").filter({ visible: true }).first();
  await toggle.waitFor({ timeout: 60_000 });
  await toggle.click();
  const sw = page.locator("[data-qa=dev-mode-switch]").filter({ visible: true }).first();
  await sw.waitFor();
  if ((await sw.getAttribute("aria-checked")) !== "true") await sw.click();
  await page.locator("[data-qa=dev-mode-bar]").filter({ visible: true }).first().waitFor();
  await toggle.click();
}

async function crawl(browser: Browser, base: string, id: LessonId, viewport: (typeof VIEWPORTS)[number], outDir: string) {
  const ctx = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height } });
  await ctx.addInitScript(AUDIO_HOOK);
  if (theme) await ctx.addInitScript((t) => window.localStorage.setItem("badra-theme", t), theme);
  const page = await ctx.newPage();
  page.setDefaultTimeout(30_000);
  let pending: string[] = [];
  page.on("console", (m) => {
    if ((m.type() === "error" || m.type() === "warning") && !NOISE.test(m.text())) pending.push(`${HYDRATION.test(m.text()) ? "hydration" : m.type()}: ${m.text().slice(0, 300)}`);
  });
  page.on("pageerror", (e) => pending.push(`pageerror: ${e.message.slice(0, 300)}`));

  await enableDevMode(page, base);
  await page.goto(`${base}/learn/${id}`);
  const jumper = page.locator("[data-qa=step-jumper]").filter({ visible: true }).first();
  await jumper.waitFor({ timeout: 60_000 });
  const count = await page.locator("[data-qa=step-jumper]").first().locator("option").count();
  const loadWarnings = pending;
  pending = [];
  const steps: StepCapture[] = [];
  for (let i = 0; i < count; i++) {
    if (i > 0) await jumper.selectOption(String(i));
    const el = page.locator(`[data-step-index="${i}"]`);
    await el.waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(400);
    const info = await page.evaluate(
      ({ index, hide }) => {
        const root = document.querySelector(`[data-step-index="${index}"]`) as HTMLElement | null;
        const doc = document.documentElement;
        const played = (window as unknown as { __qaAudio: string[] }).__qaAudio.splice(0).filter((src) => !src.startsWith("data:audio/wav"));
        const style = document.createElement("style");
        style.id = "qa-hide";
        style.textContent = hide;
        document.head.appendChild(style);
        return {
          heading: root?.querySelector("h2")?.textContent?.trim() ?? "",
          text: root?.innerText.trim() ?? "",
          overflow: doc.scrollWidth > doc.clientWidth ? `${doc.scrollWidth} > ${doc.clientWidth}` : null,
          played,
        };
      },
      { index: i, hide: HIDE_DEV_CHROME },
    );
    const n = String(i + 1).padStart(2, "0");
    await page.screenshot({ path: join(outDir, `step-${n}-${viewport.name}.png`), fullPage: true });
    await page.evaluate(() => document.getElementById("qa-hide")?.remove());
    const warnings = [...pending];
    pending = [];
    if (info.overflow) warnings.push(`horizontal overflow: ${info.overflow}`);
    if (info.played.length) warnings.push(`auto-play on entry: ${info.played.join(", ")}`);
    const states = await captureStates(page, id, i, `step-${n}-${viewport.name}`, outDir, warnings);
    warnings.push(...pending);
    pending = [];
    steps.push({ heading: info.heading, text: info.text, warnings, states });
  }
  await ctx.close();
  return { count, loadWarnings, steps };
}

/** One extra state of a step (after a tap): screenshot, rendered text, overflow, and any sound the tap played. */
async function snapState(page: Page, index: number, file: string, outDir: string, name: string, warnings: string[]): Promise<StepState> {
  await page.waitForTimeout(300);
  const info = await page.evaluate(
    ({ index, hide }) => {
      const root = document.querySelector(`[data-step-index="${index}"]`) as HTMLElement | null;
      const doc = document.documentElement;
      const played = (window as unknown as { __qaAudio: string[] }).__qaAudio.splice(0).filter((src) => !src.startsWith("data:audio/wav"));
      const style = document.createElement("style");
      style.id = "qa-hide";
      style.textContent = hide;
      document.head.appendChild(style);
      return {
        text: root?.innerText.trim() ?? "",
        overflow: doc.scrollWidth > doc.clientWidth ? `${doc.scrollWidth} > ${doc.clientWidth}` : null,
        played,
        roleKey: Boolean(root?.querySelector("[data-qa=role-key]")),
      };
    },
    { index, hide: HIDE_DEV_CHROME },
  );
  await page.screenshot({ path: join(outDir, `${file}-${name}.png`), fullPage: true });
  await page.evaluate(() => document.getElementById("qa-hide")?.remove());
  if (info.overflow) warnings.push(`${name}: horizontal overflow: ${info.overflow}`);
  if (info.played.length) warnings.push(`${name}: sound played without a play tap: ${info.played.join(", ")}`);
  return { name, file: `${file}-${name}.png`, text: info.text, roleKey: info.roleKey };
}

/**
 * States a step's first screen doesn't show: the Root Lens switched on (root letters gold, pattern letters green;
 * the Root / Pattern key must appear only then, and only where both colors show), then its nudge after a word tap.
 */
async function captureStates(page: Page, id: LessonId, index: number, file: string, outDir: string, warnings: string[]): Promise<StepState[]> {
  const root = page.locator(`[data-step-index="${index}"]`);
  const states: StepState[] = [];
  // A sight word's teach phase: Continue shows its check, which must not keep the word's card (or its meaning) on screen.
  if (await root.locator("[data-qa=step-intro][data-phase=teach]").count()) {
    await page.locator("[data-qa=teach-continue]").first().click();
    await page.waitForTimeout(150);
    if (await root.locator("[data-qa=sight-word]").count()) warnings.push("sight word: the teaching card still shows above its check");
    states.push(await snapState(page, index, file, outDir, "check", warnings));
  }
  // A phrase card's opt-in check: before Check no English on the card (no word lookups, no Show English) and Check
  // waits for a pick; then the right choice is checked, and the word lookups must come back.
  if (await root.locator("[data-qa=phrase-check]").count()) {
    const lookups = "[data-qa=phrase-lookup], [data-qa=phrase-glue], [data-qa=english-toggle], [data-qa=english-meaning]";
    if (await root.locator(lookups).count()) warnings.push("phrase check: English shows on the card before Check");
    const checkButton = page.locator("[data-qa=exercise-check]").filter({ visible: true }).first();
    if (!(await checkButton.isDisabled())) warnings.push("phrase check: Check is enabled before a pick");
    const step = buildLessonPlan(id).steps[index];
    const answer = step ? rightAnswer(step) : null;
    if (!answer) warnings.push("phrase check: no right answer in the plan");
    // By its accessible name (the whole choice line): a blank-fill pair is shown stacked on a phone (`left` / `exit`).
    await root.locator(`[data-qa=option][aria-label=${JSON.stringify(answer ?? "")}]`).first().click();
    await checkButton.click();
    states.push(await snapState(page, index, file, outDir, "checked", warnings));
    if (!(await root.locator("[data-qa=phrase-lookup]").count())) warnings.push("phrase check: the word lookups did not come back after Check");
    if (!(await page.locator("[data-qa=exercise-continue]").filter({ visible: true }).count())) warnings.push("phrase check: no Continue after Check");
  }
  // The Root lens pill lives in the lesson's top bar (portaled there by the step), so look for it page-wide.
  const toggle = page.locator("[data-qa=lesson-header] [data-qa=root-lens-toggle], [data-step-index] [data-qa=root-lens-toggle]");
  if (await toggle.count()) {
    if (await root.locator("[data-qa=role-key]").count()) warnings.push("the Root / Pattern key shows before the Root Lens is on");
    if (await root.locator("[data-qa=root-nudge]").count()) warnings.push("the Root Lens nudge shows before the Root Lens is on");
    await toggle.first().click();
    const state = await snapState(page, index, file, outDir, "root-lens", warnings);
    if (!state.roleKey) warnings.push("Root Lens: the Root / Pattern key is missing");
    states.push(state);
    // Tap words in reading order (each also plays: a tap, so not an auto-play) until one shows its root.
    const words = root.locator("[data-qa=phrase-word]");
    const count = await words.count();
    if (count) {
      for (let w = 0; w < count; w++) {
        await words.nth(w).click();
        await page.waitForTimeout(150);
        if (await root.locator("[data-qa=root-nudge][data-root]").count()) break;
        if (w === count - 1) warnings.push("Root Lens: no word showed a root");
      }
      // The tapped words' own clips are not auto-play: drain them before the snapshot checks for sound.
      await page.waitForTimeout(400);
      await page.evaluate(() => (window as unknown as { __qaAudio: string[] }).__qaAudio.splice(0));
      states.push(await snapState(page, index, file, outDir, "root-nudge", warnings));
    }
    await toggle.first().click();
  }
  return states;
}

/* ---------- Main ---------- */

async function main() {
  if (!lessonId || !(LESSON_IDS as readonly string[]).includes(lessonId)) {
    console.error(`Usage: npm run crawl -- <lessonId> [--base=URL] [--prod] [--port=N]\nLessons: ${LESSON_IDS.join(", ")}`);
    process.exitCode = 1;
    return;
  }
  const plan = buildLessonPlan(lessonId).steps;
  const outDir = join(ROOT, "tmp", "qa", theme ? `${lessonId}-${theme}` : lessonId);
  mkdirSync(outDir, { recursive: true });
  for (const f of readdirSync(outDir)) if (/\.(png|md)$/.test(f)) rmSync(join(outDir, f));

  const given = flag("base") ?? process.env.QA_BASE_URL;
  let base = given ?? "http://localhost:3000";
  let child: ChildProcess | null = null;
  if (!(await reachable(`${base}/learn`))) {
    if (given) throw new Error(`no server at ${base}`);
    ({ base, child } = await startServer());
  }
  console.log(`Crawling ${lessonId} on ${base}`);

  const browser = await chromium.launch();
  const runs = {} as Record<ViewportName, Awaited<ReturnType<typeof crawl>>>;
  try {
    for (const vp of VIEWPORTS) {
      runs[vp.name] = await crawl(browser, base, lessonId, vp, outDir);
      console.log(`  ${vp.name}: ${runs[vp.name].count} steps`);
    }
  } finally {
    await browser.close();
    if (child) stopServer(child);
  }

  const ffmpeg = await findFfmpeg();
  const flagged: string[] = [];
  const problems: string[] = [];
  const md: string[] = [
    `# ${lessonId} lesson dump`,
    "",
    `Crawled ${new Date().toISOString()} on ${base} in Dev Mode (ungraded preview, nothing saved). Screenshots: \`step-NN-desktop.png\` (1440x900) and \`step-NN-mobile.png\` (390x844), full page, Dev chrome hidden. Review against \`docs/LESSON_QA_RUBRIC.md\`.`,
    "",
  ];
  if (runs.desktop.count !== plan.length || runs.mobile.count !== plan.length) {
    problems.push(`step count: plan ${plan.length}, desktop ${runs.desktop.count}, mobile ${runs.mobile.count}`);
  }
  for (const vp of VIEWPORTS) for (const w of runs[vp.name].loadWarnings) problems.push(`${vp.name} on load: ${w}`);

  const body: string[] = [];
  const steps = Math.max(runs.desktop.count, runs.mobile.count);
  for (let i = 0; i < steps; i++) {
    const n = String(i + 1).padStart(2, "0");
    const step = plan[i];
    const desk = runs.desktop.steps[i];
    const mob = runs.mobile.steps[i];
    body.push(`## Step ${n} · ${step?.kind ?? "?"}${step ? ` (\`${step.id}\`)` : ""}`, "");
    body.push(`Screenshots: [desktop](step-${n}-desktop.png) · [mobile](step-${n}-mobile.png)`, "");
    body.push(`**Rendered heading:** ${desk?.heading || "(none)"}`, "");
    body.push("**Rendered text (desktop):**", "", "```text", desk?.text ?? "", "```", "");
    if (mob && desk && mob.text !== desk.text) body.push("**Rendered text (mobile, differs):**", "", "```text", mob.text, "```", "");
    for (const [s, state] of (desk?.states ?? []).entries()) {
      const mobile = mob?.states[s];
      body.push(`**After a tap: ${state.name}** · [desktop](${state.file})${mobile ? ` · [mobile](${mobile.file})` : ""} · Root / Pattern key ${state.roleKey ? "shown" : "hidden"}`, "");
      body.push("```text", state.text, "```", "");
    }
    if (step) {
      const lines = copyLines(step);
      body.push("**Compiled copy (every slot, incl. card text, footnotes, choices, right / wrong feedback):**", "");
      body.push(...(lines.length ? lines.map(([path, text]) => `- \`${path}\`: ${text}`) : ["- (none)"]), "");
      const ids = idList(step);
      if (ids.length) body.push("**Words:**", "", ...ids.map((l) => `- ${l}`), "");
      const answer = rightAnswer(step);
      if (answer) body.push(`**Right answer:** ${answer}`, "");
      const keys = stepAudioKeys(step);
      body.push("**Audio (tap-to-play):**", "");
      if (keys.length === 0) body.push("- (none)");
      for (const key of keys) {
        const ms = clipMs(ffmpeg, key);
        const kind = AUDIO_CLIPS_BY_KEY.get(key)?.kind;
        const note =
          ms === null ? "MISSING FILE" : kind && SHORT_KINDS.has(kind) && ms > MAX_SHORT_MS ? "SUSPICIOUSLY LONG" : ms < MIN_MS ? "SUSPICIOUSLY SHORT" : "";
        if (note) flagged.push(`step ${n}: \`${key}\` (${kind}, ${ms ?? "?"} ms) ${note}`);
        body.push(`- \`${key}\` · ${kind} · ${ms ?? "?"} ms${note ? ` · **${note}**` : ""}`);
      }
      body.push("");
    }
    const warnings = [...(desk?.warnings ?? []).map((w) => `desktop: ${w}`), ...(mob?.warnings ?? []).map((w) => `mobile: ${w}`)];
    body.push("**Warnings:**", "", ...(warnings.length ? warnings.map((w) => `- ${w}`) : ["- none"]), "");
    for (const w of warnings) problems.push(`step ${n} ${w}`);
  }

  md.push("## Summary", "");
  md.push(`- Steps: ${plan.length} (desktop ${runs.desktop.count}, mobile ${runs.mobile.count})`);
  md.push(`- Console / hydration / overflow / auto-play problems: ${problems.length}`);
  md.push(...problems.map((p) => `  - ${p}`));
  md.push(`- Audio clips flagged for an ear check: ${flagged.length}`);
  md.push(...flagged.map((f) => `  - ${f}`));
  md.push("", ...body);
  writeFileSync(join(outDir, "lesson-dump.md"), `${md.join("\n")}\n`);
  console.log(`Wrote tmp/qa/${lessonId}/lesson-dump.md and ${runs.desktop.steps.length + runs.mobile.steps.length} screenshots.`);
  console.log(`${problems.length} problems, ${flagged.length} audio clips flagged.`);
  for (const p of problems) console.log(`  ${p}`);
  if (problems.length > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
