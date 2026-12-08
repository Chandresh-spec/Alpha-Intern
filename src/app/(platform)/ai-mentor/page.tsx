"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bot,
  Code2,
  Copy,
  Check,
  GraduationCap,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
  Square,
} from "lucide-react";
import { AIMessage, AIMode, AIConversation } from "@/types";
import { aiService } from "@/services/ai.service";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { useLearningStore } from "@/stores/use-learning-store";
import { cn } from "@/lib/utils";

const MODES: { id: AIMode; label: string; icon: React.ElementType; desc: string }[] = [
  {
    id: "course",
    label: "Course Assistant",
    icon: GraduationCap,
    desc: "Clarify concepts from FastAPI, DSA, and System Design.",
  },
  {
    id: "coding",
    label: "Coding Mentor",
    icon: Code2,
    desc: "Debug logic, optimize complexity, and get hints.",
  },
  {
    id: "interview",
    label: "Interview Coach",
    icon: Bot,
    desc: "Practice mock technical and system design interviews.",
  },
];

const SUGGESTED_PROMPTS: Record<AIMode, string[]> = {
  course: [
    "When should I use async def vs def in FastAPI?",
    "Explain consistent hashing in simple terms.",
  ],
  coding: [
    "How do I optimize Two Sum from O(n^2) to O(n)?",
    "Why does Kadane's algorithm reset current sum?",
  ],
  interview: [
    "Ask me a backend system design question.",
    "Simulate a Python + SQL technical round.",
  ],
};

export default function AiMentorPage() {
  const { user, useAiCredit: consumeAiCredit } = useLearningStore();
  const msgCounter = React.useRef(1);
  const [mode, setMode] = React.useState<AIMode>("course");
  const [conversations, setConversations] = React.useState<AIConversation[]>([
    {
      id: "conv-1",
      title: "FastAPI Async & Concurrency",
      mode: "course",
      updatedAt: "Just now",
      messages: [
        {
          id: "m-init",
          role: "assistant",
          content:
            "Hi! I'm your **Alpha Intern AI Mentor**. Choose a mode above and ask any question about courses, coding problems, or interview prep.",
          timestamp: "Now",
        },
      ],
    },
  ]);
  const [activeId, setActiveId] = React.useState("conv-1");
  const [input, setInput] = React.useState("");
  const [generating, setGenerating] = React.useState(false);
  const [copiedId, setCopiedId] = React.useState<string | null>(null);
  const [upgradeOpen, setUpgradeOpen] = React.useState(false);

  const activeConv =
    conversations.find((c) => c.id === activeId) || conversations[0];

  const startNewChat = () => {
    const newId = `conv-${Date.now()}`;
    const next: AIConversation = {
      id: newId,
      title: `New ${mode} chat`,
      mode,
      updatedAt: "Just now",
      messages: [
        {
          id: `m-${Date.now()}`,
          role: "assistant",
          content: `Started a new **${mode.toUpperCase()}** session. How can I help?`,
          timestamp: "Now",
        },
      ],
    };
    setConversations((prev) => [next, ...prev]);
    setActiveId(newId);
  };

  const sendPrompt = async (promptText: string) => {
    if (!promptText.trim() || generating) return;
    if (user && user.aiCreditsRemaining <= 0) {
      setUpgradeOpen(true);
      return;
    }

    const userMsg: AIMessage = {
      id: `u-${++msgCounter.current}`,
      role: "user",
      content: promptText,
      timestamp: "Now",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? {
              ...c,
              title:
                c.messages.length <= 1
                  ? promptText.slice(0, 32)
                  : c.title,
              messages: [...c.messages, userMsg],
            }
          : c
      )
    );
    setInput("");
    setGenerating(true);
    consumeAiCredit();

    const res = await aiService.generateResponse(mode, promptText);
    const botMsg: AIMessage = {
      id: `a-${++msgCounter.current}`,
      role: "assistant",
      content: res.reply,
      timestamp: "Now",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConv.id
          ? { ...c, messages: [...c.messages, botMsg] }
          : c
      )
    );
    setGenerating(false);
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            AI Mentor
          </h1>
          <p className="text-sm text-muted-foreground">
            Simulated AI learning assistant ready for FastAPI integration.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant="secondary" className="gap-1.5 py-1 px-3">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            {user?.aiCreditsRemaining ?? 42} / {user?.aiCreditsLimit ?? 100} credits
          </Badge>
          <Button size="sm" variant="outline" onClick={() => setUpgradeOpen(true)}>
            Get Unlimited
          </Button>
        </div>
      </div>

      {/* Mode Selector */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMode(m.id)}
            className={cn(
              "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer",
              mode === m.id
                ? "border-primary bg-primary/5"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            <m.icon className="mt-0.5 h-5 w-5 text-primary shrink-0" />
            <div>
              <p className="text-sm font-semibold">{m.label}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{m.desc}</p>
            </div>
          </button>
        ))}
      </div>

      {/* Chat Layout */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* History Sidebar */}
        <Card className="lg:col-span-3 p-3 space-y-3 h-fit">
          <Button
            size="sm"
            className="w-full gap-1.5"
            onClick={startNewChat}
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Chat
          </Button>
          <div className="space-y-1">
            {conversations.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveId(c.id)}
                className={cn(
                  "w-full rounded-lg px-3 py-2 text-left text-xs transition-colors truncate cursor-pointer",
                  c.id === activeConv.id
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:bg-secondary"
                )}
              >
                {c.title}
              </button>
            ))}
          </div>
        </Card>

        {/* Main Chat */}
        <Card className="lg:col-span-9 flex flex-col h-[560px]">
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeConv.messages.map((msg) => (
              <div
                key={msg.id}
                className={cn(
                  "flex flex-col max-w-[85%] space-y-1",
                  msg.role === "user" ? "ml-auto items-end" : "items-start"
                )}
              >
                <div
                  className={cn(
                    "rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed",
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary/60 text-foreground"
                  )}
                >
                  {msg.content}
                </div>
                {msg.role === "assistant" && (
                  <div className="flex items-center gap-2 px-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      {copiedId === msg.id ? (
                        <Check className="h-3 w-3 text-emerald-500" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Copy
                    </button>
                    <button
                      type="button"
                      onClick={() => sendPrompt("Regenerate last explanation")}
                      className="inline-flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <RefreshCw className="h-3 w-3" />
                      Regenerate
                    </button>
                  </div>
                )}
              </div>
            ))}

            {generating && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="animate-pulse">AI Mentor is typing...</span>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setGenerating(false)}
                  className="h-6 px-2 text-xs gap-1"
                >
                  <Square className="h-3 w-3" />
                  Stop
                </Button>
              </div>
            )}
          </div>

          {/* Suggested Prompts + Input */}
          <div className="border-t border-border p-3 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS[mode].map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendPrompt(q)}
                  className="rounded-full border border-border bg-background px-3 py-1 text-xs text-muted-foreground hover:border-primary hover:text-foreground transition-colors cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendPrompt(input);
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={`Ask ${mode} mentor...`}
                className="flex-1 rounded-lg border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <Button type="submit" disabled={generating || !input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </Card>
      </div>

      <Modal
        open={upgradeOpen}
        onClose={() => setUpgradeOpen(false)}
        title="Upgrade to Alpha Premium"
        description="Unlock unlimited AI Mentor messages, mock interviews, and priority code reviews."
      >
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">
            You are currently on the simulated Pro credit tier. Upgrade to
            Alpha Premium for unlimited daily AI mentorship.
          </p>
          <Link href="/pricing" className="block">
            <Button className="w-full">View Membership Plans</Button>
          </Link>
        </div>
      </Modal>
    </div>
  );
}
