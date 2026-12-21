import { quickFill } from "./quick-fill.ts";
import { reportLink, readReport, reportCsv } from "./share.ts";
declare const STATIC_BUILD: boolean;
import {
  createElement,
  Plus,
  BookOpen,
  SlidersHorizontal,
  MessageSquareText,
  Share2,
  Mail,
  ChevronDown,
  Trash2,
  Copy,
  Check,
  ArrowDownRight,
  Layers3,
  Database,
  Network,
  Boxes,
  BadgePercent,
  Info,
  X,
  Calculator,
  FileDown,
  Table2,
  ShieldCheck,
  ChevronRight,
  type IconNode,
} from "lucide";
import { analyze } from "./engine.ts";
import {
  catalog,
  tasks,
  requirements,
  byId,
  tiers,
  sources,
  type Provider,
} from "./catalog.ts";
import {
  example,
  reportSchema,
  intakeSchema,
  type Line,
  type Report,
  type Intake,
} from "./schema.ts";
const $ = <T extends HTMLElement = HTMLElement>(s: string) =>
  document.querySelector<T>(s)!;
const ic = (icon: IconNode, size = 18) =>
  createElement(icon, {
    width: size,
    height: size,
    "stroke-width": 1.85,
    "aria-hidden": "true",
  }).outerHTML;
const cash = (v: number, d = 2) =>
  v.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: d,
    minimumFractionDigits: d,
  });
const num = (v: number) => v.toLocaleString("en-US");
const html = (s: string) =>
  s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const state = JSON.parse($("#state").textContent!) as {
  ai: boolean;
  mail: boolean;
  report: Report | null;
};
const startUrl = STATIC_BUILD ? "./" : "/";
if (STATIC_BUILD) {
  state.ai = false;
  state.mail = false;
  window.addEventListener("hashchange", () => location.reload());
  try {
    state.report = readReport(new URL(location.href));
    if (state.report) document.title = "Your cost report · Tokenfold";
  } catch {
    $("#app").innerHTML =
      '<main class="wrap intro"><h1>We couldn’t open this report.</h1><p>The link may be incomplete. Check that you copied the whole address.</p><a href="./">Start a new estimate</a></main>';
  }
}
const shared = !!state.report;
const STORE = "tokenfold.1";
let report: Report = state.report ?? { lines: [{ ...example }], commit: false };
let selected = 0,
  mode: "manual" | "ai" = "manual",
  draft = "",
  notice = "",
  valid = true,
  isExample = !shared;
let cachedLink = shared ? location.href : "",
  flags: Intake["lines"][number]["inferred"][] = [],
  review = false;
if (!shared)
  try {
    const saved = reportSchema.safeParse(
      JSON.parse(localStorage.getItem(STORE) ?? "null"),
    );
    if (saved.success) {
      report = saved.data;
      isExample =
        JSON.stringify(report) ===
        JSON.stringify({ lines: [example], commit: false });
    }
  } catch {
    /* Storage can be disabled. */
  }
const save = () => {
  cachedLink = "";
  isExample = false;
  if (!review && !shared)
    try {
      localStorage.setItem(STORE, JSON.stringify(report));
    } catch {
      /* Calculation still works. */
    }
};
function tradeOff(id: string, task: Line["task"]) {
  const m = byId(id);
  const taskCheck = {
    Chat: "tone in escalations",
    "Classification / extraction": "rare-label recall",
    Summarisation: "omitted exceptions",
    "Code generation": "regression tests",
    "RAG / Q&A": "citation accuracy",
    "Agentic / multi-step": "tool-call success",
  }[task];
  if (m.id === "qwen")
    return "Preview model. Check availability before rollout.";
  if (m.id === "mini")
    return "Low output price. Check " + taskCheck + " on ambiguous inputs.";
  if (!m.batch) return "No batch discount modeled. Check " + taskCheck + ".";
  if (m.read === null)
    return "No cache discount modeled. Check " + taskCheck + ".";
  if (m.provider === "Groq")
    return "Open weights. Compare tail latency and " + taskCheck + ".";
  if (m.write > m.input)
    return "Cache writes cost extra. Verify the hit rate on real traffic.";
  return (
    "Check " + taskCheck + " and prefix reuse above " + num(m.min) + " tokens."
  );
}
const examples: Record<string, Line> = {
  chat: example,
  tickets: {
    ...example,
    model: "terra",
    task: "Classification / extraction",
    requests: 200000,
    input: 850,
    output: 22,
    prefix: 25,
    batch: 100,
  },
  code: {
    ...example,
    model: "astra",
    task: "Code generation",
    quality: "Must stay frontier",
    requests: 12000,
    input: 7000,
    output: 1100,
    prefix: 65,
    batch: 15,
  },
};
function checkFor(task: Line["task"]) {
  return {
    Chat: "Replay a few angry customer chats. Does the bot still know when to hand off to a person?",
    "Classification / extraction":
      "Start with the rarest ticket tags. A high overall score can hide the labels you miss.",
    Summarisation:
      "Compare names, dates and exceptions in the summaries against the original notes.",
    "Code generation":
      "Run the same failing tests on both answers and compare which fixes pass.",
    "RAG / Q&A":
      "Open the cited pages. Check that they actually support each answer.",
    "Agentic / multi-step":
      "Trace a failed tool call. Can the cheaper model recover without repeating the action?",
  }[task];
}
const iconMap = {
  model: Layers3,
  routing: Network,
  cache: Database,
  batch: Boxes,
  capacity: BadgePercent,
};
const labels = {
  model: "Model switch",
  routing: "Routing easier requests",
  cache: "Prompt caching",
  batch: "Batch pricing",
  capacity: "Committed capacity",
};
const infoText = {
  model: "Compare the cheapest qualifying model with your existing setup.",
  routing: "Send only a trial share of easier jobs to a less expensive model.",
  cache:
    "Estimate an 80% hit rate above the minimum prefix size. Subtract cache-write charges.",
  batch:
    "Apply the better of caching or the batch rate to requests that can wait 24 hours.",
  capacity: "Optional Meterline scenario. Take 20% off the remaining bill.",
};
type Lever = keyof typeof labels;
function boot() {
  $("#app").innerHTML =
    `<header><nav class="wrap"><a href="${startUrl}" class="brand"><img src="${startUrl}icon.svg" width="34" height="34" alt="">Tokenfold</a><span class="by">by Meterline</span><div class="push"></div><button data-a="prices" class="plain">${ic(Table2, 16)}Price list</button><button data-a="guide" class="plain">${ic(BookOpen, 16)}How it works</button></nav></header>
 <main class="wrap"><div class="intro"><div><h1>${shared ? "Your monthly model bill" : "Where’s your API budget going?"}</h1><p>${shared ? "Here’s what changes if you switch models, reuse prompts or let some jobs wait." : "Start with a sample or enter your own numbers. See what each change would save."}</p></div>
 ${shared ? '<a class="button primary" href="' + startUrl + '">New estimate</a>' : '<label class="presets"><span>Try an example</span><span class="select"><select id="preset" aria-label="Try an example"><option value="">Choose a workload</option><option value="chat">Support chats</option><option value="tickets">Nightly ticket tags</option><option value="code">Code reviews</option></select>' + ic(ChevronDown, 16) + "</span></label>"}</div>
 <div class="grid"><section id="editor" class="panel"></section><section id="results" aria-label="Estimated savings" aria-live="polite"></section></div>
 <section id="comparison"></section>
 <footer><span>Tokenfold by Meterline</span><button class="plain" data-a="prices">Prices checked Dec 21, 2026</button><button class="plain" data-a="privacy">Privacy</button></footer></main>
 <dialog aria-labelledby="modalTitle"><div class="modalHead"><h2 id="modalTitle"></h2><button aria-label="Close dialog" class="square" data-a="close">${ic(X, 20)}</button></div><div id="modalBody"></div></dialog><div id="toast" role="status"></div>`;
  editor();
  results();
}
function option(value: string, shown: string, sel: string) {
  return `<option value="${html(value)}"${value === sel ? " selected" : ""}>${html(shown)}</option>`;
}
function editor() {
  const l = report.lines[selected],
    m = byId(l.model);
  const inferred = (key: string) =>
    flags[selected]?.some((f) => f === key)
      ? '<small class="flag">Inferred</small>'
      : "";
  const select = (
    key: string,
    title: string,
    items: string[],
    val: string,
    model = false,
  ) =>
    `<label><span>${title} ${inferred(key)}</span><span class="select"><select name="${key}">${items.map((v) => option(v, model ? byId(v).name : v, val)).join("")}</select>${ic(ChevronDown, 16)}</span></label>`;
  const input = (
    key: "requests" | "input" | "output",
    title: string,
    max: number,
  ) =>
    `<label><span>${title} ${inferred(key)}</span><input name="${key}" inputmode="numeric" required pattern="[0-9,]+" data-max="${max}" value="${num(l[key])}" maxlength="14" autocomplete="off"><small class="error" hidden>Enter 1–${num(max)}</small></label>`;
  const range = (key: "prefix" | "batch", title: string, hint: string) =>
    `<label class="range"><span>${title} ${inferred(key)} <output id="${key}Value">${l[key]}%</output></span><input type="range" aria-label="${title}" min="0" max="100" name="${key}" value="${l[key]}" style="--v:${l[key]}%"><small>${hint}</small></label>`;
  $("#editor").innerHTML =
    `<div class="sectionHead"><h2>${shared ? "Workload details" : "Your workload"}</h2>${!shared && isExample ? '<span class="tag">Example</span>' : ""}<div class="push"></div>${!shared ? '<button class="add" data-a="add" ' + (report.lines.length >= 8 ? "disabled" : "") + ">" + ic(Plus, 16) + "Add workload</button>" : ""}</div>
 ${!shared ? `<div class="tabs"><button data-a="manual" aria-pressed="${mode === "manual"}">${ic(SlidersHorizontal, 16)}Enter numbers</button><button data-a="ai" aria-pressed="${mode === "ai"}">${ic(MessageSquareText, 16)}Describe the job</button></div>` : ""}
 ${mode === "ai" ? `<form id="intake"><label>Describe your monthly usage<textarea name="text" minlength="8" maxlength="1500" required placeholder="We run 40k support chats a month with Claude Sonnet, plus a nightly job tagging 200k tickets…">${html(draft)}</textarea></label><p class="muted">${state.ai ? "Leave out private data. Your description will be sent to Groq." : "We’ll ask you to check the numbers before calculating."}</p><button class="primary">${ic(MessageSquareText)}Review the numbers</button></form>` : ""}
 ${notice ? '<p role="status" class="notice">' + html(notice) + "</p>" : ""}
 ${report.lines.length > 1 ? `<div class="lines">${report.lines.map((x, i) => `<button data-a="line" data-i="${i}" aria-pressed="${selected === i}">${i + 1}. ${x.task.split(" /")[0]}</button>`).join("")}${shared ? "" : '<button class="square" aria-label="Delete selected workload" data-a="delete">' + ic(Trash2, 16) + "</button>"}</div>` : ""}
 <form id="line"><fieldset ${shared ? "disabled" : ""}>
 <div class="two">${select("provider", "Provider", Object.keys(sources), m.provider)}${select(
   "model",
   "Current model",
   catalog.filter((a) => a.provider === m.provider).map((a) => a.id),
   l.model,
   true,
 )}</div>
 <div class="three">${input("requests", "Requests / month", 1e9)}${input("input", "Input tokens", 100000)}${input("output", "Output tokens", 8192)}</div>
 <div class="two">${select("task", "Task type", [...tasks], l.task)}${select("quality", "Quality target", [...requirements].reverse(), l.quality)}</div>
 <div class="sliders">${range("prefix", "How much of each prompt repeats?", "Count instructions and context you send every time.")}${range("batch", "What can wait until tomorrow?", "Nightly jobs often qualify for lower batch rates.")}</div>
 ${m.provider === "DeepSeek" ? '<label class="switch"><input name="offPeak" type="checkbox" ' + (l.offPeak ? "checked" : "") + ">Use DeepSeek off-peak prices " + inferred("offPeak") + "</label>" : ""}
 </fieldset></form>
 ${review ? '<div class="actions"><button class="primary" data-a="confirm">Confirm all workloads</button><button class="outline" data-a="discard">Discard</button></div>' : ""}
 <div class="fine">${ic(ShieldCheck, 16)} ${shared ? "Only workload settings are included in this link." : "Your numbers stay in this browser until you share them."}</div>`;
}
function results() {
  if (review || !valid) {
    $("#results").innerHTML =
      '<div class="panel pending">' +
      ic(Calculator, 28) +
      "<h2>" +
      (review ? "Review your inputs" : "Check your inputs") +
      "</h2><p>" +
      (review
        ? "Confirm all extracted workloads to calculate your estimate."
        : "Correct the highlighted fields to resume calculation.") +
      "</p></div>";
    $("#comparison").innerHTML = "";
    return;
  }
  const r = analyze(report),
    pct = r.before > 0 ? (100 * r.saving) / r.before : 0;
  const keys = (Object.keys(labels) as Lever[]).filter(
    (k) => k !== "capacity" || report.commit,
  );
  const amount = (n: number) => cash(n, Math.abs(n) >= 10000 ? 0 : 2);
  const cta = STATIC_BUILD
    ? "Save report"
    : r.saving > 1000
      ? "Request a Meterline call"
      : r.saving < 50
        ? "Get price alerts"
        : "Save report";
  $("#results").innerHTML = `<div class="panel summary"><div class="hero">
 <div class="eyebrow">Estimated monthly savings</div><div class="bigrow"><strong>${amount(r.saving)}</strong><span class="badge">${ic(ArrowDownRight, 17)}${pct.toFixed(1)}%</span></div><div class="perYear">${amount(r.annual)} <span>over a year</span></div>
 <div class="numbers"><div>Today’s bill<b>${amount(r.before)}</b></div><div>With changes<b>${amount(r.after)}</b></div></div></div>
 <div class="breakdown">${r.rows.some((x) => x.needsUpgrade) ? '<p class="notice">One of your models falls short of the quality you picked. Its estimate only includes discounts on your current setup.</p>' : ""}<div class="sectionHead"><h2>Where the savings come from</h2><div class="push"></div><button class="square" data-a="guide" aria-label="How savings are calculated">${ic(Info, 17)}</button></div>
 <div class="stack" role="img" aria-label="Proportion of savings by lever">${keys.map((k) => `<i class="${k}" style="width:${r.saving ? (100 * r.levers[k]) / r.saving : 0}%"></i>`).join("")}</div>
 ${keys.map((k) => `<div class="lever" title="${infoText[k]}"><i class="${k}"></i>${labels[k]}<b>${cash(r.levers[k])}</b></div>`).join("")}
 <label class="switch"><input type="checkbox" id="commit" ${report.commit ? "checked" : ""} ${shared ? "disabled" : ""}><span>Include Meterline’s 20% discount<small>Assumes a capacity commitment</small></span></label>
 ${r.saving < 50 ? '<p class="notice">The difference is under $50 a month. Keeping your setup may be worth more than the time it takes to switch.</p>' : r.saving > 1000 ? '<p class="notice">Try the proposed change on a week of real requests before moving all your traffic.</p>' : ""}
 <div class="actions"><button data-a="save" class="primary">${ic(STATIC_BUILD ? FileDown : Mail, 17)}${cta}</button><button data-a="share" class="outline">${ic(Share2, 16)}Share</button></div>
 </div></div>`;
  $("#comparison").innerHTML =
    `<div class="sectionHead"><h2>What to try first</h2><div class="push"></div><button data-a="print" class="plain">${ic(FileDown, 16)}Print report</button></div>${r.rows
      .map((x, i) => {
        const target = x.route
          ? Math.round(x.route.fraction * 100) + "% to " + x.route.model.name
          : x.target.name;
        const alt = x.alternative;
        return `<article class="panel"><div class="rec"><span class="recIcon">${ic(iconMap[x.route ? "routing" : "model"], 22)}</span><div><small>Workload ${i + 1} · ${x.line.task}</small><h3>${x.current.name} ${ic(ChevronRight, 16)} ${target}</h3><p>${x.reason}</p></div><div class="net"><b>${cash(x.savings)} saved</b><small>${cash(x.baseline.list)} to ${cash(x.cost)} / mo</small></div></div>
 <details ${i === 0 ? "open" : ""}><summary>Compare three models ${ic(ChevronDown, 16)}</summary>
 <div class="tbl"><table><thead><tr><th>Model</th><th>Quality</th><th>Monthly cost</th><th>Trade-off to test</th></tr></thead><tbody>${x.options.map((o) => `<tr><td>${o.m.name}<small>${o.m.provider}</small></td><td>${tiers[o.tier - 1]}</td><td>${cash(o.cost)}</td><td>${tradeOff(o.m.id, x.line.task)}</td></tr>`).join("")}</tbody></table></div>
 <p><b>Before switching.</b> ${checkFor(x.line.task)}</p><p>The table includes caching and batch discounts. It leaves out contracts and split traffic. ${alt ? "Trial split: " + Math.round(alt.fraction * 100) + "% to " + alt.model.name + ", rest on " + x.current.name + " for " + cash(alt.cost) + "/month." : "No easy split assumed for this task and quality floor."} If you keep ${x.current.name}, caching saves ${cash(x.baseline.cache)} and batching saves another ${cash(x.baseline.batch)}. The total uses just one plan.</p></details></article>`;
      })
      .join("")}`;
}
function modal(title: string, body: string) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML = body;
  if (!$<HTMLDialogElement>("dialog").open)
    $<HTMLDialogElement>("dialog").showModal();
}
function close() {
  $<HTMLDialogElement>("dialog").close();
}
let timer = 0;
function toast(s: string) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = window.setTimeout(() => ($("#toast").textContent = ""), 3600);
}
async function post(path: string, data: unknown) {
  if (STATIC_BUILD) throw Error("Server features are disabled.");
  const res = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(15000),
  });
  const out = await res.json();
  if (!res.ok)
    throw Error(out.error ?? "Could not save this report. Please retry.");
  return out;
}
async function getLink() {
  if (STATIC_BUILD) return reportLink(location.href, report);
  if (!cachedLink) {
    const snapshot = JSON.stringify(report);
    const { id } = await post("reports", report);
    if (snapshot !== JSON.stringify(report))
      throw Error("Inputs changed. Please try again.");
    cachedLink = location.origin + "/r/" + id;
  }
  return cachedLink;
}
function linkBox(url: string) {
  return `<label>Report link<input readonly id="link" value="${html(url)}"></label><button class="primary" data-a="copy">${ic(Copy, 16)}Copy link</button>`;
}
function downloadReport() {
  const file = new Blob([reportCsv(report)], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(file);
  const a = document.createElement("a");
  a.href = url;
  a.download = "tokenfold-report.csv";
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function lead() {
  const saving = analyze(report).saving;
  modal(
    "Save your report",
    `<p>Creates a public link to your model choices, volumes and estimates. Contact details stay private.</p>
 <form id="lead"><label>Email<input name="email" type="email" required maxlength="254" autocomplete="email" placeholder="you@company.com"></label><div class="two"><label>Company (optional)<input name="company" maxlength="100" autocomplete="organization"></label><label>Role (optional)<input name="role" maxlength="80"></label></div><label>Monthly spend (optional)<select name="band"><option value="">Choose a range</option><option>Under $100</option><option>$100–1,000</option><option>$1,000–10,000</option><option>$10,000+</option></select></label>
 ${saving > 1000 || saving < 50 ? `<label class="switch"><input type="checkbox" name="intent" value="${saving > 1000 ? "call" : "alert"}">${saving > 1000 ? "Request a Meterline call" : "Notify me if prices drop"}</label>` : ""}
 <p class="muted">${state.mail ? "You’ll receive an email with your report link." : "Email delivery is off. You can save your details and copy the link here."} Meterline is fictional. Call and alert requests are recorded only.</p><button class="primary">${state.mail ? "Save and email report" : "Save and show link"}</button><span role="status" id="err"></span></form>`,
  );
}
let backup: Report | undefined;
document.addEventListener("click", async (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(
    "button[data-a]",
  );
  if (!btn) return;
  const action = btn.dataset.a;
  if (["line", "add", "ai", "manual"].includes(action!) && !valid) {
    toast("Correct the highlighted fields first.");
    return;
  }
  switch (action) {
    case "manual":
      mode = "manual";
      if (!review) notice = "";
      break;
    case "ai":
      if (review) {
        toast("Confirm or discard this draft first.");
        return;
      }
      mode = "ai";
      notice = state.ai
        ? ""
        : "Quick fill runs in this browser. Use one line per job and include a count, like 40k chats a month.";
      break;
    case "line":
      selected = Number(btn.dataset.i);
      break;
    case "add":
      if (report.lines.length >= 8) return;
      report.lines.push({ ...example, requests: 10000, prefix: 0, batch: 0 });
      selected = report.lines.length - 1;
      save();
      break;
    case "delete":
      if (report.lines.length < 2) return;
      report.lines.splice(selected, 1);
      flags.splice(selected, 1);
      selected = Math.max(0, selected - 1);
      valid = true;
      save();
      break;
    case "confirm":
      if (!valid) return;
      flags = [];
      review = false;
      notice = "";
      save();
      break;
    case "discard":
      if (backup) report = backup;
      flags = [];
      selected = 0;
      review = false;
      valid = true;
      notice = "";
      break;
    case "close":
      close();
      return;
    case "prices":
      modal(
        "Price list",
        `<p>USD per million text tokens, checked December 21, 2026. Select a model to see its official rates. DeepSeek defaults to peak pricing.</p><div class="tbl"><table><thead><tr><th>Model</th><th>Input</th><th>Output</th><th>Cached</th></tr></thead><tbody>${catalog.map((m) => `<tr><td><a href="${m.source}" target="_blank" rel="noopener">${m.name}</a><small>${m.provider}</small></td><td>$${m.input}</td><td>$${m.output}</td><td>${m.read === null ? "—" : "$" + m.read}</td></tr>`).join("")}</tbody></table></div><p>DeepSeek off-peak costs half the displayed rates. Peak windows are weekdays 01:00–04:00 and 06:00–10:00 UTC except Chinese public holidays.</p>`,
      );
      return;
    case "guide":
      modal(
        "How it works",
        `<p>Monthly list cost equals requests × (input tokens × input rate + output tokens × output rate) ÷ 1,000,000. Enter average tokens per request. Count billed reasoning tokens as output.</p><h3>What changes the bill</h3>${(Object.keys(labels) as Lever[]).map((k) => "<p><b>" + labels[k] + ".</b> " + infoText[k] + "</p>").join("")}<p>We compare full replacements against a routing trial, using one winning plan per workload. For balanced quality, trial shares are 35% for labels, 25% for summaries, 20% for chat, 15% for Q&A and 10% for code. More structured tasks are easier to check. Agents stay together.</p><p>Quality tiers are estimates. Replay representative examples before changing providers. Costs exclude storage, network, tool charges and taxes.</p>`,
      );
      return;
    case "privacy":
      modal(
        "Privacy",
        STATIC_BUILD
          ? `<p>Tokenfold calculates costs and reads job descriptions in your browser. Your last estimate stays on this device. You can clear it by removing this site’s browser data.</p><p>A shared link contains your model choices and usage. Anyone with the link can read them. It leaves out the description you typed. Saving a file keeps a copy on your device.</p>`
          : `<p>Manual edits are saved in this browser. AI extraction, when enabled, sends your description to Groq. Leave out secrets and personal data.</p><p>Sharing or saving stores a public snapshot. Anyone with the link can see your model choices, usage and savings. The public page excludes your email, company and free text. Optional contact details are stored separately.</p>`,
      );
      return;
    case "print":
      close();
      window.print();
      return;
    case "download":
      downloadReport();
      close();
      return;
    case "save":
      if (STATIC_BUILD) {
        modal(
          "Save your report",
          `<p>Download the numbers for each workload, or choose “Save as PDF” in the print window to keep the charts and recommendations.</p><div class="actions"><button class="primary" data-a="download">${ic(FileDown, 17)}Download CSV</button><button class="outline" data-a="print">Print / PDF</button></div>`,
        );
      } else lead();
      return;
    case "share":
      if (STATIC_BUILD) {
        modal(
          "Share report",
          "<p>Anyone with this link can see your models, usage and estimated savings. It leaves out the description you typed.</p>" +
            linkBox(await getLink()),
        );
        return;
      }
      modal(
        "Share report",
        '<p>Anyone with the link can see the models, volumes and estimates. No email or company details appear.</p><button class="primary" data-a="create">Create or view link</button>',
      );
      return;
    case "create":
      btn.disabled = true;
      try {
        modal("Share report", linkBox(await getLink()));
      } catch {
        modal(
          "Could not save",
          "<p>Try again shortly. Your local estimate still works.</p>",
        );
      }
      return;
    case "copy": {
      const box = $<HTMLInputElement>("#link");
      try {
        await navigator.clipboard.writeText(box.value);
        btn.innerHTML = ic(Check) + "Copied";
      } catch {
        box.select();
        toast("Copy the selected link manually.");
      }
      return;
    }
  }
  editor();
  results();
  if (action === "ai") $("textarea").focus();
});
document.addEventListener("input", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.id === "preset" && examples[el.value]) {
    report = { lines: [{ ...examples[el.value] }], commit: false };
    selected = 0;
    valid = true;
    review = false;
    flags = [];
    mode = "manual";
    notice = "";
    save();
    isExample = true;
    editor();
    results();
    el.value = "";
    return;
  }
  if (el.id === "commit") {
    report.commit = el.checked;
    save();
    results();
    $("#commit").focus();
    return;
  }
  if (el.name === "text") {
    draft = el.value;
    return;
  }
  if (!el.closest("#line") || shared) return;
  const l = report.lines[selected],
    k = el.name as keyof Line | "provider";
  if (!valid && (k === "provider" || k === "model" || k === "task")) {
    el.value = k === "provider" ? byId(l.model).provider : l[k];
    toast("Correct the highlighted fields first.");
    return;
  }
  if (k === "provider") {
    l.model = catalog.find((m) => m.provider === (el.value as Provider))!.id;
    l.offPeak = false;
  } else if (k === "input" || k === "output" || k === "requests") {
    const str = el.value.replaceAll(",", ""),
      value = Number(str);
    const ok =
      /^\d+$/.test(str) && value >= 1 && value <= Number(el.dataset.max);
    el.setAttribute("aria-invalid", String(!ok));
    (el.nextElementSibling as HTMLElement).hidden = ok;
    valid = !$('#line [aria-invalid="true"]');
    if (ok) l[k] = value;
  } else if (k === "batch" || k === "prefix") {
    l[k] = +el.value;
    el.style.setProperty("--v", el.value + "%");
    $("#" + k + "Value").textContent = el.value + "%";
  } else if (k === "offPeak") l.offPeak = el.checked;
  else if (k === "model") l.model = el.value;
  else if (k === "task") l.task = el.value as Line["task"];
  else if (k === "quality") l.quality = el.value as Line["quality"];
  if (flags[selected]) {
    flags[selected] = flags[selected].filter(
      (f) => f !== (k === "provider" ? "model" : k),
    );
    el.closest("label")?.querySelector(".flag")?.remove();
  }
  save();
  $(".tag")?.remove();
  if (k === "provider" || k === "model" || k === "task") {
    if (valid) {
      editor();
      $('#line [name="' + k + '"]').focus();
    }
  }
  results();
});
document.addEventListener("focusout", (e) => {
  const el = e.target as HTMLInputElement;
  if (el.dataset?.max && el.getAttribute("aria-invalid") !== "true")
    el.value = num(Number(el.value.replaceAll(",", "")));
});
document.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target as HTMLFormElement,
    btn = f.querySelector("button");
  if (!btn) return;
  const input = Object.fromEntries(new FormData(f));
  btn.disabled = true;
  if (f.id === "intake") {
    try {
      const out =
        !STATIC_BUILD && state.ai
          ? intakeSchema.parse(await post("intake", input))
          : quickFill(String(input.text));
      isExample = false;
      backup = structuredClone(report);
      flags = out.lines.map((l) => l.inferred);
      report = {
        lines: out.lines.map(({ inferred: _, ...l }) => l),
        commit: false,
      };
      selected = 0;
      review = true;
      valid = true;
      notice = "Check the fields marked “Inferred” before you calculate.";
    } catch (e) {
      notice =
        e instanceof Error && e.message.length < 110
          ? e.message
          : "AI intake failed. Please use the manual fields.";
    }
    mode = "manual";
    editor();
    results();
  } else if (!STATIC_BUILD && f.id === "lead") {
    try {
      const url = await getLink();
      const out = await post("leads", {
        intent: "report",
        ...input,
        id: new URL(url).pathname.split("/").pop(),
      });
      modal(
        "Report saved",
        "<p>" +
          (out.sent
            ? "Delivery requested. Check your inbox."
            : "Your details were saved. Email was not sent. Copy the link below.") +
          "</p>" +
          linkBox(url),
      );
    } catch {
      $("#err").textContent =
        "Could not save your details. Check the fields or try again later.";
      btn.disabled = false;
    }
  }
});
if (!$("#app").hasChildNodes()) boot();
