"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  Play,
  Send,
  Loader2,
} from "lucide-react";
import { useTheme } from "next-themes";
import { mockProblems } from "@/mocks/problems";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { problemsService, ExecutionResult } from "@/services/problems.service";
import { useLearningStore } from "@/stores/use-learning-store";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <Skeleton className="h-[360px] w-full rounded-lg" />,
});

type Lang = "python" | "javascript" | "cpp" | "java";

export default function CodingProblemWorkspacePage() {
  const params = useParams<{ problemSlug: string }>();
  const problem = mockProblems.find((p) => p.slug === params.problemSlug);
  const { resolvedTheme } = useTheme();
  const { solvedProblemSlugs, toggleProblemSolved } = useLearningStore();

  const [language, setLanguage] = React.useState<Lang>("python");
  const [code, setCode] = React.useState(
    problem?.starterCode.python || ""
  );
  const [leftTab, setLeftTab] = React.useState("description");
  const [showHint, setShowHint] = React.useState(false);
  const [running, setRunning] = React.useState(false);
  const [result, setResult] = React.useState<ExecutionResult | null>(null);

  if (!problem) {
    return (
      <div className="py-16 text-center space-y-4">
        <p className="text-muted-foreground">Problem not found.</p>
        <Link href="/practice">
          <Button>Back to DSA Sheet</Button>
        </Link>
      </div>
    );
  }

  const isSolved = solvedProblemSlugs.includes(problem.slug);

  const handleRun = async (isSubmit: boolean) => {
    setRunning(true);
    const res = await problemsService.runCode(
      problem.slug,
      language,
      code,
      isSubmit
    );
    setResult(res);
    if (isSubmit && !isSolved) {
      toggleProblemSolved(problem.slug);
    }
    setRunning(false);
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-3">
          <Link href="/practice">
            <Button variant="ghost" size="sm" className="gap-1.5">
              <ArrowLeft className="h-4 w-4" />
              DSA Sheet
            </Button>
          </Link>
          <h1 className="text-base font-bold sm:text-lg">{problem.title}</h1>
          <Badge
            variant={
              problem.difficulty === "Easy"
                ? "success"
                : problem.difficulty === "Medium"
                ? "warning"
                : "destructive"
            }
          >
            {problem.difficulty}
          </Badge>
        </div>

        <Badge variant="outline" className="text-xs">
          Simulated Code Execution
        </Badge>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Pane: Problem, Editorial, Solution */}
        <Card className="lg:col-span-5 p-4 h-fit lg:max-h-[80vh] lg:overflow-y-auto">
          <Tabs value={leftTab} onValueChange={setLeftTab}>
            <TabsList className="w-full grid grid-cols-3">
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="editorial">Editorial</TabsTrigger>
              <TabsTrigger value="solution">Solution</TabsTrigger>
            </TabsList>

            <TabsContent value="description" className="space-y-4 text-sm">
              <p className="whitespace-pre-wrap leading-relaxed">
                {problem.description}
              </p>

              <div className="space-y-2">
                <p className="font-semibold">Examples</p>
                {problem.examples.map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg bg-secondary/50 p-3 font-mono text-xs space-y-1"
                  >
                    <p>
                      <strong>Input:</strong> {ex.input}
                    </p>
                    <p>
                      <strong>Output:</strong> {ex.output}
                    </p>
                    {ex.explanation && (
                      <p className="text-muted-foreground">{ex.explanation}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <p className="font-semibold">Constraints</p>
                <ul className="list-disc pl-5 text-xs text-muted-foreground space-y-1">
                  {problem.constraints.map((c) => (
                    <li key={c}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowHint((s) => !s)}
                  className="gap-1.5"
                >
                  <Lightbulb className="h-4 w-4 text-amber-500" />
                  {showHint ? "Hide AI Hint" : "Show AI Hint"}
                </Button>
                {showHint && (
                  <p className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs">
                    {problem.hint}
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="editorial" className="text-sm leading-relaxed">
              <p>{problem.editorial}</p>
            </TabsContent>

            <TabsContent value="solution">
              <pre className="overflow-x-auto rounded-lg bg-slate-950 p-4 font-mono text-xs text-slate-100">
                <code>{problem.solutionCode}</code>
              </pre>
            </TabsContent>
          </Tabs>
        </Card>

        {/* Right Pane: Monaco Editor + Output */}
        <div className="lg:col-span-7 space-y-4">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5 bg-secondary/30">
              <select
                aria-label="Select programming language"
                value={language}
                onChange={(e) => {
                  const nextLang = e.target.value as Lang;
                  setLanguage(nextLang);
                  setCode(problem.starterCode[nextLang]);
                }}
                className="h-8 rounded-md border border-input bg-background px-2.5 text-xs font-medium"
              >
                <option value="python">Python</option>
                <option value="javascript">JavaScript</option>
                <option value="cpp">C++</option>
                <option value="java">Java</option>
              </select>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleRun(false)}
                  disabled={running}
                  className="gap-1.5"
                >
                  {running ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Play className="h-3.5 w-3.5" />
                  )}
                  Run Code
                </Button>
                <Button
                  size="sm"
                  onClick={() => handleRun(true)}
                  disabled={running}
                  className="gap-1.5"
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit
                </Button>
              </div>
            </div>

            <div className="h-[360px] sm:h-[420px]">
              <MonacoEditor
                height="100%"
                language={language === "cpp" ? "cpp" : language}
                theme={resolvedTheme === "dark" ? "vs-dark" : "light"}
                value={code}
                onChange={(val) => setCode(val || "")}
                options={{
                  minimap: { enabled: false },
                  fontSize: 13,
                  scrollBeyondLastLine: false,
                  padding: { top: 12 },
                }}
              />
            </div>
          </Card>

          {/* Simulated Execution Output */}
          <Card className="p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Test Result (Simulated)
              </span>
              {result && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="h-3 w-3" />
                  {result.status} • {result.runtimeMs}ms
                </Badge>
              )}
            </div>
            {result ? (
              <pre className="rounded-lg bg-secondary/50 p-3 font-mono text-xs whitespace-pre-wrap">
                {result.output}
              </pre>
            ) : (
              <p className="text-xs text-muted-foreground">
                Click &ldquo;Run Code&rdquo; or &ldquo;Submit&rdquo; to see simulated test case results.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
