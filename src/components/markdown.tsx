import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { chunkMarkdown } from "@/lib/markdown-chunks";
import { CodeGroup } from "./code-group";

/** Renders curriculum notes. Code blocks become tabbed groups that default to the learner's language. */
export function Markdown({ source, preferredLanguage }: { source: string; preferredLanguage?: string }) {
  const chunks = chunkMarkdown(source);
  return (
    <div className="prose-sv">
      {chunks.map((chunk, i) =>
        chunk.type === "md" ? (
          <ReactMarkdown
            key={i}
            remarkPlugins={[remarkGfm]}
            components={{
              a: ({ href, children }) => (
                <a href={href} target={href?.startsWith("http") ? "_blank" : undefined} rel="noopener noreferrer">{children}</a>
              ),
            }}
          >
            {chunk.text}
          </ReactMarkdown>
        ) : (
          <CodeGroup key={i} blocks={chunk.blocks} preferred={preferredLanguage} />
        ),
      )}
    </div>
  );
}
