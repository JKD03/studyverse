import { NextResponse, type NextRequest } from "next/server";
import { search } from "@/lib/data/search-index";

/**
 * Live results for the header search box. Only the public curriculum catalog is searched (the same
 * rows anonymous visitors can already read); the proxy still requires a session for normal use.
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q") ?? "";
  const hits = await search(q, 8);
  return NextResponse.json({ hits: hits.map(({ kind, id, title, href, meta }) => ({ kind, id, title, href, meta })) });
}
