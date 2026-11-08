"use client";

import { Download } from "lucide-react";
import { Button } from "@/components/ui/primitives";
import { notebookMarkdown, type StudyMark } from "@/lib/marks";

/** Downloads the notebook as a Markdown file, built in the browser from what's on screen. */
export function ExportNotebook({ topics, marks, videos, filename }: {
  topics: { id: string; title: string }[]; marks: StudyMark[]; videos: Record<string, { title: string; url: string }>; filename: string;
}) {
  const download = () => {
    const md = notebookMarkdown(topics, marks, (id) => videos[id]);
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown;charset=utf-8" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: filename });
    a.click();
    URL.revokeObjectURL(url);
  };
  return <Button variant="secondary" size="sm" onClick={download} disabled={!marks.length}><Download className="size-4" aria-hidden />Export as Markdown</Button>;
}
