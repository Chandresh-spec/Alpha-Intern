"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { User } from "@/types";
import { mockUser } from "@/mocks/user-and-plans";

interface LearningState {
  user: User | null;
  isLoginModalOpen: boolean;
  enrolledCourseSlugs: string[];
  completedLessonIds: string[];
  bookmarkedLessonIds: string[];
  solvedProblemSlugs: string[];
  revisionProblemSlugs: string[];
  bookmarkedProblemSlugs: string[];
  completedRoadmapTopics: string[];
  completedInterviewIds: string[];
  bookmarkedInterviewIds: string[];
  lessonNotes: Record<string, string>;

  setLoginModalOpen: (open: boolean) => void;
  loginAsMockUser: (email?: string, name?: string) => void;
  logout: () => void;
  updateUserProfile: (updates: Partial<User>) => void;

  enrollCourse: (slug: string) => void;
  toggleLessonCompleted: (lessonId: string) => void;
  toggleLessonBookmarked: (lessonId: string) => void;
  toggleProblemSolved: (slug: string) => void;
  toggleProblemRevision: (slug: string) => void;
  toggleProblemBookmarked: (slug: string) => void;
  toggleRoadmapTopic: (topicId: string) => void;
  toggleInterviewCompleted: (id: string) => void;
  toggleInterviewBookmarked: (id: string) => void;
  setLessonNote: (lessonId: string, note: string) => void;
  useAiCredit: () => void;
}

const toggleItem = (list: string[], item: string) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

export const useLearningStore = create<LearningState>()(
  persist(
    (set) => ({
      user: mockUser,
      isLoginModalOpen: false,
      enrolledCourseSlugs: ["dsa-mastery-a-to-z", "fastapi-production-backend"],
      completedLessonIds: ["l-1"],
      bookmarkedLessonIds: ["l-2"],
      solvedProblemSlugs: ["two-sum", "valid-anagram", "binary-search"],
      revisionProblemSlugs: ["maximum-subarray"],
      bookmarkedProblemSlugs: ["two-sum", "number-of-islands"],
      completedRoadmapTopics: ["t-b-1", "t-d-1"],
      completedInterviewIds: ["iq-1", "iq-4"],
      bookmarkedInterviewIds: ["iq-8"],
      lessonNotes: {
        "l-1": "Remember: store complement -> index in dict for O(1) lookup.",
      },

      setLoginModalOpen: (open) => set({ isLoginModalOpen: open }),
      loginAsMockUser: (email, name) =>
        set({
          user: {
            ...mockUser,
            email: email || mockUser.email,
            name: name || mockUser.name,
          },
          isLoginModalOpen: false,
        }),
      logout: () => set({ user: null }),
      updateUserProfile: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),

      enrollCourse: (slug) =>
        set((state) => ({
          enrolledCourseSlugs: state.enrolledCourseSlugs.includes(slug)
            ? state.enrolledCourseSlugs
            : [...state.enrolledCourseSlugs, slug],
        })),
      toggleLessonCompleted: (lessonId) =>
        set((state) => ({
          completedLessonIds: toggleItem(state.completedLessonIds, lessonId),
        })),
      toggleLessonBookmarked: (lessonId) =>
        set((state) => ({
          bookmarkedLessonIds: toggleItem(state.bookmarkedLessonIds, lessonId),
        })),
      toggleProblemSolved: (slug) =>
        set((state) => ({
          solvedProblemSlugs: toggleItem(state.solvedProblemSlugs, slug),
        })),
      toggleProblemRevision: (slug) =>
        set((state) => ({
          revisionProblemSlugs: toggleItem(state.revisionProblemSlugs, slug),
        })),
      toggleProblemBookmarked: (slug) =>
        set((state) => ({
          bookmarkedProblemSlugs: toggleItem(
            state.bookmarkedProblemSlugs,
            slug
          ),
        })),
      toggleRoadmapTopic: (topicId) =>
        set((state) => ({
          completedRoadmapTopics: toggleItem(
            state.completedRoadmapTopics,
            topicId
          ),
        })),
      toggleInterviewCompleted: (id) =>
        set((state) => ({
          completedInterviewIds: toggleItem(state.completedInterviewIds, id),
        })),
      toggleInterviewBookmarked: (id) =>
        set((state) => ({
          bookmarkedInterviewIds: toggleItem(state.bookmarkedInterviewIds, id),
        })),
      setLessonNote: (lessonId, note) =>
        set((state) => ({
          lessonNotes: { ...state.lessonNotes, [lessonId]: note },
        })),
      useAiCredit: () =>
        set((state) => ({
          user: state.user
            ? {
                ...state.user,
                aiCreditsRemaining: Math.max(
                  0,
                  state.user.aiCreditsRemaining - 1
                ),
              }
            : null,
        })),
    }),
    {
      name: "alpha-intern-learning-store",
    }
  )
);
