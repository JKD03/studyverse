// Turns a selection in rendered notes back into Markdown, so a highlight keeps its formatting
// (bold, code, lists, headings, code blocks, tables) when it's shown again in the notebook.
// Browser-only: it reads the DOM. Interface chrome (tab bars, copy buttons, icons) is skipped.

const SKIP = new Set(["BUTTON", "SVG", "SCRIPT", "STYLE", "TEXTAREA", "INPUT"]);
const MAX = 8000;

const skipped = (el: Element) =>
  SKIP.has(el.tagName.toUpperCase()) || el.getAttribute("role") === "tablist" || el.hasAttribute("data-chrome") || el.getAttribute("aria-hidden") === "true";

/** Escapes characters that would otherwise turn plain text into Markdown syntax. */
const esc = (s: string) => s.replace(/([\\`*_[\]<>~|])/g, "\\$1");

function codeSpan(s: string) {
  const runs = s.match(/`+/g)?.map((r) => r.length) ?? [];
  const fence = "`".repeat(Math.max(0, ...runs) + 1);
  return fence.length > 1 || /^\s|\s$/.test(s) ? `${fence} ${s} ${fence}` : `${fence}${s}${fence}`;
}

const wrap = (s: string, mark: string) => {
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s)!;
  return m[2] ? `${m[1]}${mark}${m[2]}${mark}${m[3]}` : s;
};

function inline(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return esc((node as Text).data.replace(/\s+/g, " "));
  if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.DOCUMENT_FRAGMENT_NODE) return "";
  const el = node as Element;
  if (node.nodeType === Node.ELEMENT_NODE && skipped(el)) return "";
  const kids = () => Array.from(node.childNodes).map(inline).join("");
  switch (node.nodeType === Node.ELEMENT_NODE ? el.tagName : "") {
    case "STRONG": case "B": return wrap(kids(), "**");
    case "EM": case "I": return wrap(kids(), "*");
    case "DEL": case "S": return wrap(kids(), "~~");
    case "CODE": return codeSpan(el.textContent ?? "");
    case "BR": return "  \n";
    case "A": {
      const href = el.getAttribute("href");
      const text = kids();
      return href && text.trim() ? `[${text}](${href.replace(/[()\s]/g, encodeURIComponent)})` : text;
    }
    default: return kids();
  }
}

const isBlock = (n: Node) => n.nodeType === Node.ELEMENT_NODE &&
  /^(P|DIV|H[1-6]|UL|OL|LI|PRE|BLOCKQUOTE|TABLE|THEAD|TBODY|TR|FIGURE|HR|SECTION|ARTICLE)$/.test((n as Element).tagName);

const indent = (s: string, pad: string) => s.split("\n").map((l, i) => (i === 0 || !l ? l : pad + l)).join("\n");

function fenced(code: string, lang: string) {
  const runs = code.match(/`{3,}/g)?.map((r) => r.length) ?? [];
  const fence = "`".repeat(Math.max(3, ...runs.map((n) => n + 1)));
  return `${fence}${lang}\n${code.replace(/\n$/, "")}\n${fence}`;
}

const langOf = (el: Element | null) => el?.getAttribute("data-lang") || /language-(\S+)/.exec(el?.className ?? "")?.[1] || "";

function table(el: Element) {
  const rows = Array.from(el.querySelectorAll("tr")).map((tr) => Array.from(tr.children).map((c) => inline(c).trim().replace(/\n+/g, " ")));
  if (!rows.length) return "";
  const width = Math.max(...rows.map((r) => r.length));
  const line = (r: string[]) => `| ${Array.from({ length: width }, (_, i) => r[i] ?? "").join(" | ")} |`;
  return [line(rows[0]), line(Array(width).fill("---")), ...rows.slice(1).map(line)].join("\n");
}

/** Block-level Markdown for a list of sibling nodes. `list` says which list they sit directly in. */
function blocks(nodes: Node[], list: "ul" | "ol" | null = null): string {
  const out: string[] = [];
  let run = "";
  let n = 0;
  const flush = () => { if (run.trim()) out.push(run.trim()); run = ""; };
  for (const node of nodes) {
    if (!isBlock(node)) { run += inline(node); continue; }
    flush();
    const el = node as Element;
    if (skipped(el)) continue;
    const kids = Array.from(el.childNodes);
    switch (el.tagName) {
      case "H1": case "H2": case "H3": case "H4": case "H5": case "H6": {
        const text = inline(el).trim();
        if (text) out.push(`${"#".repeat(Math.max(3, Number(el.tagName[1])))} ${text}`);
        break;
      }
      case "UL": case "OL": {
        const s = blocks(kids, el.tagName === "OL" ? "ol" : "ul");
        if (s) out.push(s);
        break;
      }
      case "LI": {
        const marker = list === "ol" ? `${++n}.` : "-";
        const body = blocks(kids);
        if (body) out.push(`${marker} ${indent(body, " ".repeat(marker.length + 1))}`);
        break;
      }
      case "PRE": {
        const code = el.textContent ?? "";
        if (code.trim()) out.push(fenced(code, langOf(el.querySelector("code")) || langOf(el)));
        break;
      }
      case "BLOCKQUOTE": {
        const s = blocks(kids);
        if (s) out.push(s.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n"));
        break;
      }
      case "TABLE": case "THEAD": case "TBODY": case "TR": {
        const t = table(el.tagName === "TABLE" ? el : wrapIn(el, "table"));
        if (t) out.push(t);
        break;
      }
      case "HR": break;
      default: {
        const s = blocks(kids);
        if (s) out.push(s);
      }
    }
  }
  flush();
  // Tight list items stay on consecutive lines; everything else is separated by a blank line.
  return list ? out.join("\n") : out.join("\n\n");
}

function wrapIn(el: Element, tag: string) {
  const w = document.createElement(tag);
  w.appendChild(el.cloneNode(true));
  return w;
}

/**
 * Markdown for what `range` selects inside `root`. Formatting that encloses the whole selection
 * (it sits inside a bold phrase, a code block, a heading or a list item) is applied too.
 */
export function rangeToMarkdown(range: Range, root: Element): string {
  const frag = range.cloneContents();
  // Selecting rows of a table clones bare <tr>s; selecting list items clones bare <li>s.
  let start: Node | null = range.commonAncestorContainer;
  if (start.nodeType !== Node.ELEMENT_NODE) start = start.parentNode;
  const ancestors: Element[] = [];
  for (let el = start as Element | null; el && el !== root && root.contains(el); el = el.parentElement) ancestors.push(el);

  const nodes = Array.from(frag.childNodes);
  const list = ancestors.find((a) => a.tagName === "UL" || a.tagName === "OL");
  const directList = ancestors[0] && (ancestors[0].tagName === "UL" || ancestors[0].tagName === "OL") ? (ancestors[0].tagName === "OL" ? "ol" : "ul") : null;
  let md: string;
  if (ancestors.some((a) => a.tagName === "TR" || a.tagName === "TBODY" || a.tagName === "THEAD" || a.tagName === "TABLE") && nodes.some((n) => isBlock(n))) {
    const t = document.createElement("table");
    nodes.forEach((n) => t.appendChild(n));
    md = table(t);
  } else {
    md = blocks(nodes, directList);
  }
  md = md.trim();
  if (!md) return "";

  // Enclosing formatting, innermost first.
  const pre = ancestors.find((a) => a.tagName === "PRE");
  if (pre) return fenced(range.toString(), langOf(pre.querySelector("code")) || langOf(pre)).slice(0, MAX);
  for (const a of ancestors) {
    switch (a.tagName) {
      case "CODE": md = codeSpan(range.toString()); break;
      case "STRONG": case "B": md = wrap(md, "**"); break;
      case "EM": case "I": md = wrap(md, "*"); break;
      case "DEL": case "S": md = wrap(md, "~~"); break;
      case "A": { const href = a.getAttribute("href"); if (href) md = `[${md}](${href})`; break; }
      case "H1": case "H2": case "H3": case "H4": case "H5": case "H6":
        md = `${"#".repeat(Math.max(3, Number(a.tagName[1])))} ${md}`; break;
      case "LI":
        if (!directList) md = `${list?.tagName === "OL" ? "1." : "-"} ${indent(md, "   ")}`;
        break;
      case "BLOCKQUOTE": md = md.split("\n").map((l) => `> ${l}`.trimEnd()).join("\n"); break;
    }
    if (a.tagName === "LI") break; // outer list levels add nothing useful to a quote
  }
  return md.slice(0, MAX);
}
