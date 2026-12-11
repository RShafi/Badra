/**
 * Daily Warm-Up + Root Mastery QA walk (SPEC §13). Run: `npx tsx scripts/crawl-mastery.ts`
 *
 * Options:
 *   --base=http://localhost:3000   use a server that is already running (also `QA_BASE_URL`)
 *   --dev                          when it has to start one: `next dev` instead of `next start` (start needs a prior `npm run build`)
 *   --port=3218                    port for a server it starts
 *   --theme=light                  walk in the light theme (default: the app's default, dark); shots go to tmp/qa/mastery-light/
 *
 * At 1440x900 and 390x844, each in a fresh browser profile, it walks the real learner flow (the `?dev=1` QA drawer
 * seeds state; Dev Mode stays off, so everything saves like a learner's run):
 *   1. Home, locked: no warm-up card before Lesson 1-1.
 *   2. "Seed 12 overdue" → Home, ready: "Daily Warm-Up · 8 cards".
 *   3. A full warm-up (one deliberate miss, its hint and its end-of-batch retry) → the handoff: live 2× clock,
 *      the Root Mastery panel, "Jump into Lesson …", "Review 4 more cards".
 *   4. Home, boost active: the header pill and "Practice 4 extra cards"; the extra batch never restarts the timer.
 *   5. "Reset today" → Home, all caught up.
 *   6. A fresh profile at M3 with a 60m boost: Lesson 1-P played through → the lesson's mastery panel, boost cue.
 *   7. "Simulate 14 days away" → /roots shows the root's tier and "Ready to sharpen · muscle memory active".
 * Screenshots go to `tmp/qa/mastery/`. Exits non-zero on a console error, a hydration warning, horizontal
 * overflow, audio that played without a tap, or a failed expectation.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { wordTemplate } from "../src/data/entities/patterns";
import { ROOTS, WORDS } from "../src/data/mvpLexicon";
import type { WordId } from "../src/data/types";
import { getWordClusterRoles } from "../src/engine/arabicUtils";
import type { GameState } from "../src/engine/gameTypes";
import { buildLessonPlan, type LessonStep } from "../src/engine/lessonPlan";
import { buildWarmUpQueue, warmUpFormats, type WarmUpFormat } from "../src/engine/warmUp";

const ROOT = join(__dirname, "..");
const args = process.argv.slice(2);
const flag = (name: string) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
/** `--theme=light|dark`: saved as `badra-theme` before the first paint, as a returning learner's choice would be. */
const theme = flag("theme");
const OUT = join(ROOT, "tmp", "qa", theme ? `mastery-${theme}` : "mastery");
const port = Number(flag("port") ?? 3218);
const useDev = args.includes("--dev");
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
] as const;
const NOISE = /Download the React DevTools|\[HMR\]|\[Fast Refresh\]|webpack-hmr|turbopack-hmr/i;
const HYDRATION = /hydrat|did not match|server rendered/i;

const problems: string[] = [];
const fail = (where: string, msg: string) => problems.push(`${where}: ${msg}`);
function expect(where: string, ok: boolean, msg: string) {
  if (!ok) fail(where, msg);
}

/* ---------- Server ---------- */

async function reachable(url: string): Promise<boolean> {
  try {
    return (await fetch(url, { signal: AbortSignal.timeout(3000) })).status < 500;
  } catch {
    return false;
  }
}

async function startServer(): Promise<{ base: string; child: ChildProcess }> {
  const base = `http://localhost:${port}`;
  const bin = require.resolve("next/dist/bin/next", { paths: [ROOT] });
  console.log(`Starting next ${useDev ? "dev" : "start"} on port ${port}…`);
  const child = spawn(process.execPath, [bin, useDev ? "dev" : "start", "-p", String(port)], { cwd: ROOT, stdio: "ignore" });
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next exited with code ${child.exitCode}`);
    if (await reachable(`${base}/learn`)) return { base, child };
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`no server on ${base} after 120 s`);
}

function stopServer(child: ChildProcess) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

/* ---------- Page helpers ---------- */

interface Watch {
  console: string[];
  plays: () => Promise<{ total: number; untapped: number }>;
}

/** Console errors / hydration warnings, and every audio play (with whether a tap came first). */
async function watch(context: BrowserContext, page: Page): Promise<Watch> {
  const lines: string[] = [];
  page.on("console", (m) => {
    const text = m.text();
    if (NOISE.test(text)) return;
    if (m.type() === "error" || HYDRATION.test(text)) lines.push(`${m.type()}: ${text}`);
  });
  page.on("pageerror", (e) => lines.push(`pageerror: ${e.message}`));
  await context.addInitScript(() => {
    const w = window as unknown as { __plays: { total: number; untapped: number }; __lastTap: number };
    w.__plays = { total: 0, untapped: 0 };
    w.__lastTap = 0;
    window.addEventListener("pointerdown", () => (w.__lastTap = performance.now()), true);
    window.addEventListener("keydown", () => (w.__lastTap = performance.now()), true);
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function (...a) {
      w.__plays.total += 1;
      if (performance.now() - w.__lastTap > 1500) w.__plays.untapped += 1;
      return play.apply(this, a);
    };
    // A play right after a tap is the tap's own sound; a play long after one is auto-play.
    const speak = window.speechSynthesis?.speak?.bind(window.speechSynthesis);
    if (speak) window.speechSynthesis.speak = (u) => (performance.now() - w.__lastTap > 1500 && (w.__plays.untapped += 1), speak(u));
  });
  return { console: lines, plays: () => page.evaluate(() => (window as unknown as { __plays: { total: number; untapped: number } }).__plays) };
}

async function overflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function shot(page: Page, name: string, vp: string) {
  await page.waitForTimeout(350);
  const over = await overflow(page);
  if (over > 1) fail(`${name} (${vp})`, `horizontal overflow of ${over}px`);
  // The floating QA button is test chrome: hidden for the shot only.
  const style = await page.addStyleTag({ content: "[data-qa=dev-toggle]{visibility:hidden!important}" }).catch(() => null);
  await page.screenshot({ path: join(OUT, `${name}-${vp}.png`), fullPage: true });
  await style?.evaluate((el) => (el as Element).remove()).catch(() => {});
}

async function drawer(page: Page, qa: string) {
  await page.click("[data-qa=dev-toggle]");
  await page.click(`[data-qa=${qa}]`);
  await page.click("[data-qa=dev-toggle]");
}

async function storeState(page: Page): Promise<GameState> {
  return page.evaluate(() => JSON.parse(window.localStorage.getItem("badra-storage") ?? "{}").state);
}

async function homeState(page: Page): Promise<string | null> {
  await page.goto(`${base}/`);
  await page.waitForSelector("[data-qa=warmup-card], section[aria-label='Next step']:visible", { timeout: 20_000 });
  return page.locator("[data-qa=warmup-card]").first().getAttribute("data-state").catch(() => null);
}

/* ---------- Driving cards ---------- */

/** Answers the current warm-up card: right, or (`miss`) deliberately wrong. */
async function answerCard(page: Page, wordId: WordId, format: WarmUpFormat, miss: boolean, where: string) {
  const step = page.locator("[data-qa=warmup-card-step]");
  await step.waitFor();
  const word = WORDS[wordId];
  if (format === "root_spot") {
    const roles = getWordClusterRoles(word.voweled, ROOTS[word.rootId!].letters, { template: wordTemplate(wordId) });
    const rootIdx = roles.flatMap((c, i) => (c.role === "root" ? [i] : []));
    const pick = miss ? roles.map((_, i) => i).filter((i) => !rootIdx.includes(i)).concat(rootIdx).slice(0, 3) : rootIdx;
    for (const i of pick) await page.click(`[aria-label="Letter ${i + 1}"]`);
    await page.click("[data-qa=root-spot-check]");
    await page.click("[data-qa=root-spot-check]");
    return;
  }
  const options = format === "ear" ? page.locator("[data-option]") : page.locator("[data-qa=meaning-recall] [data-qa=option]");
  const count = await options.count();
  let right = -1;
  for (let i = 0; i < count; i++) {
    const text = (await options.nth(i).innerText()).trim();
    if (format === "ear" ? text.includes(word.voweled) : text === word.english) right = i;
  }
  expect(where, right >= 0, `no option for ${wordId} (${format})`);
  await options.nth(miss ? (right + 1) % count : right).click();
  await page.click("[data-qa=exercise-check]");
  if (miss) {
    // The one-line hint names the word as a popover (or the root), before the retry.
    const fb = page.locator("[data-qa=guided-feedback], [data-qa=meaning-recall] [aria-live=polite]");
    expect(where, (await fb.count()) > 0, "a missed card shows a one-line hint");
  }
  await page.click("[data-qa=exercise-continue]");
}

/** Plays a whole batch: the planned queue, then any retry, using the formats the modal uses. */
async function playBatch(page: Page, missFirst: boolean, where: string): Promise<number> {
  const state = await storeState(page);
  const entries = (Object.keys(state.unlockedWords) as WordId[]).map((wordId) => ({ wordId, card: state.unlockedWords[wordId]!.fsrsCard }));
  const queue = buildWarmUpQueue(entries, Date.now() + (state.devClockOffsetMs ?? 0));
  const formats = warmUpFormats(queue);
  const items = queue.map((wordId, i) => ({ wordId, format: formats[i], retry: false }));
  for (let i = 0; i < items.length; i++) {
    const { wordId, format, retry } = items[i];
    stage = `${where} card ${i + 1} (${format}, ${wordId}${retry ? ", retry" : ""})`;
    const miss = missFirst && i === 0;
    if (retry) expect(where, (await page.locator("text=One more try at a card you missed.").count()) === 1, "the retry is announced");
    await answerCard(page, wordId, format, miss, `${where} card ${i + 1}`);
    if (miss) items.push({ wordId, format, retry: true });
  }
  await page.waitForSelector("[data-qa=warmup-summary]", { timeout: 15_000 });
  return queue.length;
}

/** Plays a lesson to its wrap-up, answering every check right (plan computed with the same seeds). */
async function playLesson(page: Page, steps: readonly LessonStep[], where: string) {
  for (let guard = 0; guard < 80; guard++) {
    if (await page.locator("[data-qa=lesson-summary]").count()) return;
    const holder = page.locator("[data-step-index]").first();
    await holder.waitFor({ timeout: 15_000 });
    const index = Number(await holder.getAttribute("data-step-index"));
    const step = steps[index];
    if (await page.locator("[data-qa=step-intro][data-phase=teach]").count()) {
      await page.click("[data-qa=teach-continue]");
      continue;
    }
    const ci = step && "check" in step && step.check ? step.check.correctIndex : step && "correctIndex" in step ? (step as { correctIndex: number }).correctIndex : null;
    if (ci !== null && (await page.locator("[data-qa=exercise-check]").count())) {
      const tiles = page.locator(`[data-option="${ci + 1}"]`);
      await ((await tiles.count()) ? tiles.first() : page.locator("[data-qa=option]").nth(ci)).click();
      await page.click("[data-qa=exercise-check]");
      await page.click("[data-qa=exercise-continue]");
    } else {
      const primary = page.locator("[data-qa=lesson-primary] button:not([disabled]), [data-qa=lesson-primary] a").first();
      if (!(await primary.count())) {
        fail(where, `step ${index + 1} (${step?.kind}) has no enabled primary button`);
        return;
      }
      await primary.click();
    }
    await page.waitForTimeout(150);
  }
  fail(where, "the lesson never reached its wrap-up");
}

/* ---------- The walk ---------- */

let base = "";
/** The walk's current stage, named in any failure. */
let stage = "start";

async function walk(browser: Browser, vp: (typeof VIEWPORTS)[number]) {
  const tag = vp.name;
  const ctx = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  if (theme) await ctx.addInitScript((t) => window.localStorage.setItem("badra-theme", t), theme);
  const page = await ctx.newPage();
  const w = await watch(ctx, page);
  await page.goto(`${base}/?dev=1`);
  // `?dev=1` is saved for the tab after hydration: wait for the QA button before the next navigation drops it.
  await page.waitForSelector("[data-qa=dev-toggle]");

  // 1. Locked.
  stage = "1. Locked.";
  const locked = await homeState(page);
  expect(`home locked (${tag})`, locked === null, `expected no warm-up card before Lesson 1-1, got ${locked}`);
  await shot(page, "home-1-locked", tag);

  // 2. Ready: 12 overdue cards → an 8-card batch.
  stage = "2. Ready: 12 overdue cards → an 8-card batc";
  await drawer(page, "dev-seed-overdue");
  const ready = await homeState(page);
  expect(`home ready (${tag})`, ready === "ready", `state ${ready}`);
  const title = await page.locator("[data-qa=warmup-card] h2").innerText();
  expect(`home ready (${tag})`, title.includes("Daily Warm-Up · 8 cards"), `title "${title}"`);
  expect(`home ready (${tag})`, (await page.locator("[data-qa=warmup-card]").innerText()).includes("Complete to activate 1 hour of 2× Root Mastery."), "subline");
  await shot(page, "home-2-ready", tag);

  // 3. The warm-up, with one miss (its hint, then its retry), to the handoff.
  stage = "3. The warm-up, with one miss (its hint, th";
  await page.click("[data-qa=warmup-start]");
  await page.waitForSelector("[data-qa=warmup-card-step]");
  await shot(page, "warmup-card-1", tag);
  const answered = await playBatch(page, true, `warm-up (${tag})`);
  expect(`warm-up (${tag})`, answered === 8, `batch of ${answered}, expected the 8-card cap`);
  const summary = page.locator("[data-qa=warmup-summary]");
  const clock = await summary.locator("[data-qa=boost-pill]").innerText().catch(() => "");
  expect(`handoff (${tag})`, /2× Root Mastery active · (60:00|59:\d\d)/.test(clock), `boost clock "${clock}"`);
  expect(`handoff (${tag})`, (await summary.locator("[data-qa=mastery-root]").count()) > 0, "roots sharpened");
  expect(`handoff (${tag})`, (await summary.locator("[data-qa=cue-clean]").count()) === 0, "a batch with a miss is not a clean run (and shows no penalty either)");
  expect(`handoff (${tag})`, /Jump into Lesson \d-\w/.test(await summary.locator("[data-qa=warmup-jump]").innerText()), "jump into the next lesson");
  expect(`handoff (${tag})`, (await summary.locator("[data-qa=warmup-more]").innerText()).includes("Review 4 more cards"), "review more");
  await shot(page, "warmup-handoff", tag);

  // 4. Boost active on Home, the header pill, and an extra batch that never restarts the timer.
  stage = "4. Boost active on Home, the header pill, a";
  const expiresBefore = (await storeState(page)).mastery.boostExpiresAt;
  await summary.locator("[data-qa=warmup-home]").click();
  const boost = await homeState(page);
  expect(`home boost (${tag})`, boost === "boost_active", `state ${boost}`);
  const pills = await page.locator("[data-qa=boost-pill]").allInnerTexts();
  expect(`home boost (${tag})`, pills.some((p) => /^2× Mastery · (60:00|59:\d\d)$/.test(p.trim())), `pills ${JSON.stringify(pills)}`);
  expect(`home boost (${tag})`, (await page.locator("[data-qa=warmup-extra]").innerText()).includes("Practice 4 extra cards"), "extra cards link");
  await shot(page, "home-3-boost", tag);
  await page.click("[data-qa=warmup-extra]");
  await playBatch(page, false, `extra batch (${tag})`);
  expect(`extra batch (${tag})`, (await page.locator("[data-qa=boost-note]").innerText()).startsWith("Today's boost was already earned"), "anti-farming note");
  expect(`extra batch (${tag})`, (await page.locator("[data-qa=cue-clean]").count()) === 1, "a clean batch says so");
  expect(`extra batch (${tag})`, (await page.locator("[data-qa=cue-boost]").count()) === 1, "the running boost doubled this batch");
  expect(`extra batch (${tag})`, (await storeState(page)).mastery.boostExpiresAt === expiresBefore, "the timer was not restarted or extended");
  await shot(page, "warmup-extra-handoff", tag);

  // 5. All caught up.
  stage = "5. All caught up.";
  await page.locator("[data-qa=warmup-home]").click();
  await drawer(page, "dev-reset-boost");
  const caught = await homeState(page);
  expect(`home caught up (${tag})`, caught === "caught_up", `state ${caught}`);
  expect(`home caught up (${tag})`, (await page.locator("[data-qa=warmup-card] h2").innerText()).includes("All caught up for today—your roots are locked in."), "caught-up title");
  await shot(page, "home-4-caught-up", tag);
  await page.goto(`${base}/learn`);
  await page.waitForSelector("[data-qa=warmup-card]");
  await shot(page, "learn-caught-up", tag);
  await checkPage(w, `flow (${tag})`);
  await ctx.close();

  // 6. A lesson's mastery panel, with a boost that was running when it started.
  stage = "6. A lesson's mastery panel, with a boost t";
  const ctx2 = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
  if (theme) await ctx2.addInitScript((t) => window.localStorage.setItem("badra-theme", t), theme);
  const page2 = await ctx2.newPage();
  const w2 = await watch(ctx2, page2);
  await page2.goto(`${base}/?dev=1`);
  await page2.waitForSelector("section[aria-label='Next step']:visible");
  await page2.click("[data-qa=dev-toggle]");
  await page2.click("[aria-label='Jump to Milestone 3']");
  await page2.click("[data-qa=dev-boost-60m]");
  await page2.click("[data-qa=dev-toggle]");
  await page2.goto(`${base}/learn/L1-P`);
  await playLesson(page2, buildLessonPlan("L1-P", { starOf: () => 1 }).steps, `L1-P (${tag})`);
  const panel = page2.locator("[data-qa=mastery-panel]");
  expect(`lesson panel (${tag})`, (await panel.count()) === 1, "the lesson wrap-up shows the Root Mastery panel");
  expect(`lesson panel (${tag})`, (await panel.locator("[data-qa=mastery-root]").count()) === 2, "L1-P practices ك-ت-ب and ف-ت-ح");
  expect(`lesson panel (${tag})`, (await panel.locator("[data-qa=cue-boost]").count()) === 1, "2× Mastery Boost applied");
  expect(`lesson panel (${tag})`, (await panel.locator("[data-qa=cue-clean]").count()) === 1, "clean run (no hints, no Root lens)");
  await page2.waitForTimeout(500);
  await shot(page2, "lesson-mastery-panel", tag);

  // 7. /roots after 14 days away: the tier and the calm muscle-memory cue.
  stage = "7. /roots after 14 days away: the tier and ";
  await page2.goto(`${base}/?dev=1`);
  await drawer(page2, "dev-decay-14d");
  await page2.goto(`${base}/roots`);
  await page2.waitForSelector("[data-qa=root-tier]");
  expect(`roots (${tag})`, (await page2.locator("[data-qa=root-rebound]").count()) === 1, "one root ready to sharpen");
  expect(`roots (${tag})`, (await page2.locator("[data-qa=root-rebound]").innerText()) === "Ready to sharpen · muscle memory active", "rebound copy");
  await shot(page2, "roots-muscle-memory", tag);
  await checkPage(w2, `lesson + roots (${tag})`);
  await ctx2.close();
}

async function checkPage(w: Watch, where: string) {
  for (const line of w.console) fail(where, line);
  const plays = await w.plays().catch(() => ({ total: 0, untapped: 0 }));
  if (plays.untapped > 0) fail(where, `${plays.untapped} audio play(s) without a tap (auto-play)`);
}

async function main() {
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });
  const given = flag("base") ?? process.env.QA_BASE_URL;
  let child: ChildProcess | null = null;
  if (given && (await reachable(given))) base = given;
  else ({ base, child } = await startServer());
  const browser = await chromium.launch();
  try {
    for (const vp of VIEWPORTS) {
      console.log(`Walking ${vp.name} (${vp.width}x${vp.height})…`);
      await walk(browser, vp).catch((e) => fail(`${vp.name} @ ${stage}`, (e as Error).message.split("\n").slice(0, 3).join(" | ")));
    }
  } finally {
    await browser.close();
    if (child) stopServer(child);
  }
  console.log(`Screenshots: ${OUT}`);
  if (problems.length) {
    for (const p of problems) console.error(`✗ ${p}`);
    process.exit(1);
  }
  console.log("✓ mastery walk: 0 problems");
}

void main();
