import { getCurriculum, getResources } from "@/lib/data/curriculum";
import { PageHeader } from "@/components/ui/primitives";
import { VideoLibrary } from "./video-library";

export const metadata = { title: "Video lessons" };

export default async function VideosPage() {
  const [cur, resources] = await Promise.all([getCurriculum(), getResources()]);
  const rows = resources.map((r) => {
    const topic = r.topic_id ? cur.topicById.get(r.topic_id) : null;
    return {
      ...r,
      trackId: topic?.track_id ?? r.track_id ?? "",
      topicTitle: topic?.title ?? (r.track_id ? `${cur.trackById.get(r.track_id)?.title} (full course)` : ""),
    };
  });
  const verified = resources.filter((r) => r.verification_status === "verified").length;
  return (
    <>
      <PageHeader eyebrow="Watch" title="Video lessons"
        subtitle={`${resources.length} curated lessons and playlists — Love Babbar first for DSA, plus other established instructors. ${verified} of ${resources.length} verified against YouTube.`} />
      <VideoLibrary rows={rows} tracks={cur.tracks.map((t) => ({ id: t.id, title: t.title }))} />
    </>
  );
}
