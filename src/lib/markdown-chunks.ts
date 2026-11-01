export interface CodeBlock {
  lang: string;
  code: string;
}

export type Chunk = { type: "md"; text: string } | { type: "code"; blocks: CodeBlock[] };

const LANG_ALIASES: Record<string, string> = { py: "python", c: "cpp", "c++": "cpp", js: "javascript", ts: "typescript" };

/**
 * Splits markdown into prose chunks and code groups. Consecutive fenced blocks separated
 * only by blank lines become one group, rendered as language tabs.
 */
export function chunkMarkdown(md: string): Chunk[] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const chunks: Chunk[] = [];
  let prose: string[] = [];
  let i = 0;

  const flushProse = () => {
    const text = prose.join("\n").trim();
    if (text) chunks.push({ type: "md", text });
    prose = [];
  };

  while (i < lines.length) {
    const open = lines[i].match(/^```\s*([\w+#-]*)\s*$/);
    if (!open) {
      prose.push(lines[i]);
      i++;
      continue;
    }
    // Collect a run of fenced blocks.
    const blocks: CodeBlock[] = [];
    while (i < lines.length) {
      const fence = lines[i].match(/^```\s*([\w+#-]*)\s*$/);
      if (!fence) break;
      const raw = fence[1].toLowerCase();
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) {
        body.push(lines[i]);
        i++;
      }
      i++; // closing fence
      blocks.push({ lang: LANG_ALIASES[raw] ?? (raw || "text"), code: body.join("\n") });
      // Allow blank lines between blocks in a group.
      let j = i;
      while (j < lines.length && lines[j].trim() === "") j++;
      if (j < lines.length && /^```\s*[\w+#-]*\s*$/.test(lines[j]) && blocks.length > 0) {
        i = j;
        continue;
      }
      break;
    }
    flushProse();
    chunks.push({ type: "code", blocks });
  }
  flushProse();
  return chunks;
}

export const LANG_DISPLAY: Record<string, string> = {
  python: "Python", cpp: "C++", java: "Java", javascript: "JavaScript", typescript: "TypeScript", go: "Go",
  sql: "SQL", bash: "Shell", text: "Text", http: "HTTP", json: "JSON", lua: "Lua", markdown: "Markdown",
};
