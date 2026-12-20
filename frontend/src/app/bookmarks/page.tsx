"use client";

import React from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, ExternalLink, Trash2 } from "lucide-react";
import { learningService } from "@/services/learning";
import { ProtectedGuard } from "@/components/layout/ProtectedGuard";
import { isSafeHttpUrl } from "@/lib/utils";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/progress";

function BookmarksContent() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["bookmarks"],
    queryFn: learningService.getBookmarks,
  });

  const removeMutation = useMutation({
    mutationFn: (resourceId: string) => learningService.toggleBookmark(resourceId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["bookmarks"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Saved Bookmarks</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Quick access to problems, videos, and revision notes you bookmarked
        </p>
      </div>

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : (data?.results || []).length === 0 ? (
        <Card className="p-10 text-center text-sm text-muted-foreground">
          <Bookmark className="mx-auto mb-2 h-6 w-6 text-[#5B4EF5]" />
          No bookmarks saved yet. Click the bookmark icon on any learning sheet resource!
        </Card>
      ) : (
        <Card className="divide-y">
          {(data?.results || []).map((bm) => (
            <div key={bm.id} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div>
                <div className="font-semibold">{bm.resource_title}</div>
                <div className="text-xs text-muted-foreground">
                  {bm.subject_title} · {bm.topic_title} · {bm.resource_type}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link href={`/subjects/${bm.subject_slug}`}>
                  <Button variant="outline" size="sm">Open Sheet</Button>
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    isSafeHttpUrl(bm.external_url) &&
                    window.open(bm.external_url, "_blank", "noopener,noreferrer")
                  }
                >
                  <ExternalLink className="h-3.5 w-3.5" /> Open
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeMutation.mutate(bm.resource)}
                  aria-label="Remove bookmark"
                >
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

export default function BookmarksPage() {
  return (
    <ProtectedGuard>
      <BookmarksContent />
    </ProtectedGuard>
  );
}
