// Temporary frontend-only fallback thumbnails for course/subject cards.
// Any non-empty `thumbnail_url` returned by the backend takes precedence.

export const TEMP_SUBJECT_THUMBNAILS: Record<string, string> = {
  dsa: "/images/courses/dsa.jpg",
  oops: "/images/courses/old-vs-new.jpg",
  "computer-networks": "/images/courses/degree.jpg",
  "operating-systems": "/images/courses/ai-course.jpg",
  dbms: "/images/courses/dsa.jpg",
  "system-design": "/images/courses/old-vs-new.jpg",
};

export function getCourseThumbnail(slug: string, thumbnailUrl?: string | null): string | null {
  const backendUrl = thumbnailUrl?.trim();
  if (backendUrl) return backendUrl;
  return TEMP_SUBJECT_THUMBNAILS[slug] ?? null;
}
