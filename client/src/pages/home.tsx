import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen,
  Download,
  Play,
  Check,
  Copy,
  ExternalLink,
  Zap,
  FileText,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Settings,
} from "lucide-react";
import { useMutation } from "@tanstack/react-query";

interface NoteSection {
  heading: string;
  points: string[];
}

interface AgenticStep {
  step: number;
  concept: string;
  explanation: string;
  diagram: string;
  animation?: string;
}

interface AnalysisResult {
  summary: string;
  notes: NoteSection[];
  agentic_plan: AgenticStep[];
}

export default function Home() {
  const [videoId, setVideoId] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [activeTab, setActiveTab] = useState<"test" | "setup">("test");
  const [activeResultTab, setActiveResultTab] = useState<"summary" | "notes" | "plan">("summary");

  const backendUrl = window.location.origin;

  const analyzeMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await fetch(`${backendUrl}/api/analyze-video`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ video_id: id }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail?.error || error.detail?.details || "Analysis failed");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setResult(data);
    },
  });

  const extractVideoId = (input: string): string => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = input.match(pattern);
      if (match) return match[1];
    }
    return input;
  };

  const handleAnalyze = () => {
    const id = extractVideoId(videoId);
    if (id) {
      analyzeMutation.mutate(id);
    }
  };

  const toggleStep = (stepNum: number) => {
    const newExpanded = new Set(expandedSteps);
    if (newExpanded.has(stepNum)) {
      newExpanded.delete(stepNum);
    } else {
      newExpanded.add(stepNum);
    }
    setExpandedSteps(newExpanded);
  };

  const copyBackendUrl = () => {
    navigator.clipboard.writeText(backendUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-cyan-900/20 via-transparent to-transparent pointer-events-none" />
      
      <div className="relative">
        <header className="border-b border-slate-800/50 backdrop-blur-sm bg-slate-950/50 sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="font-mono font-bold text-lg bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                  YouTube Study Assistant
                </h1>
                <p className="text-xs text-slate-500">AI-Powered Learning</p>
              </div>
            </div>
            <Badge variant="outline" className="border-cyan-500/30 text-cyan-400 bg-cyan-500/10">
              Gemini AI
            </Badge>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-8">
          <div className="space-y-6">
            <div className="flex gap-2 p-1 bg-slate-900/50 rounded-lg border border-slate-800 w-fit">
              <button
                onClick={() => setActiveTab("test")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === "test"
                    ? "bg-cyan-500/20 text-cyan-400"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                data-testid="tab-test"
              >
                <Play className="w-4 h-4" />
                Test API
              </button>
              <button
                onClick={() => setActiveTab("setup")}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all flex items-center gap-2 ${
                  activeTab === "setup"
                    ? "bg-cyan-500/20 text-cyan-400"
                    : "text-slate-400 hover:text-slate-200"
                }`}
                data-testid="tab-setup"
              >
                <Settings className="w-4 h-4" />
                Extension Setup
              </button>
            </div>

            {activeTab === "test" && (
              <div className="space-y-6">
                <Card className="p-6 bg-slate-900/50 border-slate-800">
                  <h2 className="text-lg font-semibold text-slate-200 mb-4 flex items-center gap-2">
                    <Zap className="w-5 h-5 text-cyan-400" />
                    Test Video Analysis
                  </h2>
                  <div className="flex gap-3">
                    <Input
                      placeholder="Enter YouTube video URL or ID..."
                      value={videoId}
                      onChange={(e) => setVideoId(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                      className="bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                      data-testid="input-video-url"
                    />
                    <Button
                      onClick={handleAnalyze}
                      disabled={!videoId || analyzeMutation.isPending}
                      className="bg-gradient-to-r from-cyan-500 to-purple-500 hover:from-cyan-400 hover:to-purple-400"
                      data-testid="button-analyze"
                    >
                      {analyzeMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        "Analyze"
                      )}
                    </Button>
                  </div>
                  
                  {analyzeMutation.isPending && (
                    <div className="mt-4 p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-lg" data-testid="loading-state">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                        </div>
                        <div>
                          <p className="text-cyan-400 font-medium">Processing Video...</p>
                          <p className="text-cyan-300/70 text-sm mt-1">
                            This may take 30-60 seconds. Extracting transcript and generating study materials with AI.
                          </p>
                        </div>
                      </div>
                      <div className="mt-3 w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                        <div className="bg-gradient-to-r from-cyan-400 to-purple-400 h-full animate-pulse" style={{width: '70%'}} />
                      </div>
                    </div>
                  )}
                  
                  {analyzeMutation.isError && (
                    <div className="mt-4 p-4 bg-red-500/10 border border-red-500/30 rounded-lg flex items-start gap-3" data-testid="error-state">
                      <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                      <div>
                        <p className="text-red-400 font-medium">Analysis Failed</p>
                        <p className="text-red-300/70 text-sm mt-1">
                          {analyzeMutation.error?.message || "An error occurred"}
                        </p>
                      </div>
                    </div>
                  )}
                </Card>

                {result && (
                  <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                    <div className="flex gap-2 p-1 bg-slate-900/50 rounded-lg border border-slate-800 w-fit">
                      <button
                        onClick={() => setActiveResultTab("summary")}
                        className={`px-3 py-1.5 rounded text-sm font-medium transition-all flex items-center gap-2 ${
                          activeResultTab === "summary"
                            ? "bg-cyan-500/20 text-cyan-400"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <FileText className="w-4 h-4" />
                        Summary
                      </button>
                      <button
                        onClick={() => setActiveResultTab("notes")}
                        className={`px-3 py-1.5 rounded text-sm font-medium transition-all flex items-center gap-2 ${
                          activeResultTab === "notes"
                            ? "bg-cyan-500/20 text-cyan-400"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <BookOpen className="w-4 h-4" />
                        Notes
                      </button>
                      <button
                        onClick={() => setActiveResultTab("plan")}
                        className={`px-3 py-1.5 rounded text-sm font-medium transition-all flex items-center gap-2 ${
                          activeResultTab === "plan"
                            ? "bg-cyan-500/20 text-cyan-400"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        <Lightbulb className="w-4 h-4" />
                        Learning Plan
                      </button>
                    </div>

                    {activeResultTab === "summary" && (
                      <Card className="p-6 bg-slate-900/50 border-slate-800">
                        <h3 className="text-sm font-mono font-semibold text-cyan-400 mb-3 flex items-center gap-2">
                          <FileText className="w-4 h-4" />
                          Summary
                        </h3>
                        <p className="text-slate-300 leading-relaxed" data-testid="text-summary">
                          {result.summary}
                        </p>
                      </Card>
                    )}

                    {activeResultTab === "notes" && (
                      <Card className="p-6 bg-slate-900/50 border-slate-800">
                        <h3 className="text-sm font-mono font-semibold text-purple-400 mb-4 flex items-center gap-2">
                          <BookOpen className="w-4 h-4" />
                          Study Notes
                        </h3>
                        <ScrollArea className="max-h-[400px]">
                          <div className="space-y-4">
                            {result.notes.map((section, idx) => (
                              <div
                                key={idx}
                                className="p-4 bg-slate-800/50 rounded-lg border border-slate-700/50"
                                data-testid={`note-section-${idx}`}
                              >
                                <h4 className="font-medium text-slate-200 mb-2 flex items-center gap-2">
                                  <span className="text-emerald-400">#</span>
                                  {section.heading}
                                </h4>
                                <ul className="space-y-1.5">
                                  {section.points.map((point, pIdx) => (
                                    <li
                                      key={pIdx}
                                      className="text-slate-400 text-sm flex items-start gap-2"
                                    >
                                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 mt-2 flex-shrink-0" />
                                      {point}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            ))}
                          </div>
                        </ScrollArea>
                      </Card>
                    )}

                    {activeResultTab === "plan" && (
                      <Card className="p-6 bg-slate-900/50 border-slate-800">
                        <h3 className="text-sm font-mono font-semibold text-emerald-400 mb-4 flex items-center gap-2">
                          <Lightbulb className="w-4 h-4" />
                          Learning Plan
                        </h3>
                        <div className="space-y-3">
                          {result.agentic_plan.map((step) => (
                            <div
                              key={step.step}
                              className="bg-slate-800/50 rounded-lg border border-slate-700/50 overflow-hidden"
                              data-testid={`plan-step-${step.step}`}
                            >
                              <button
                                onClick={() => toggleStep(step.step)}
                                className="w-full p-4 flex items-center gap-3 hover:bg-slate-700/30 transition-colors text-left"
                              >
                                <span className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white font-mono text-sm font-semibold">
                                  {step.step}
                                </span>
                                <span className="flex-1 font-medium text-slate-200">
                                  {step.concept}
                                </span>
                                {expandedSteps.has(step.step) ? (
                                  <ChevronUp className="w-4 h-4 text-slate-500" />
                                ) : (
                                  <ChevronDown className="w-4 h-4 text-slate-500" />
                                )}
                              </button>
                              {expandedSteps.has(step.step) && (
                                <div className="px-4 pb-4 space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <p className="text-slate-400 text-sm leading-relaxed">
                                    {step.explanation}
                                  </p>
                                  <div className="p-3 bg-slate-900 rounded border border-slate-700">
                                    <p className="text-xs text-slate-500 mb-2">Diagram (Mermaid.js):</p>
                                    <pre className="text-xs text-cyan-300 font-mono overflow-x-auto whitespace-pre-wrap">
                                      {step.diagram}
                                    </pre>
                                  </div>
                                  {step.animation && (
                                    <div className="p-3 bg-purple-500/10 rounded border border-purple-500/20">
                                      <p className="text-purple-400 text-sm flex items-start gap-2">
                                        <Play className="w-4 h-4 mt-0.5 flex-shrink-0" />
                                        {step.animation}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </Card>
                    )}
                  </div>
                )}
              </div>
            )}

            {activeTab === "setup" && (
              <div className="space-y-8">
                <div className="relative">
                  <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-purple-500/10 to-cyan-500/10 rounded-2xl blur-xl" />
                  <Card className="relative p-8 bg-slate-900/80 border-slate-700/50 backdrop-blur-sm rounded-2xl overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-cyan-500/20 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-48 h-48 bg-gradient-to-tr from-purple-500/20 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
                    
                    <div className="relative">
                      <div className="flex items-center gap-4 mb-8">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-cyan-400 via-cyan-500 to-purple-600 p-[2px]">
                          <div className="w-full h-full rounded-2xl bg-slate-900 flex items-center justify-center">
                            <Download className="w-6 h-6 text-cyan-400" />
                          </div>
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-white">
                            Chrome Extension Setup
                          </h2>
                          <p className="text-slate-400 mt-1">Get started in under 2 minutes</p>
                        </div>
                      </div>

                      <div className="relative">
                        <div className="absolute left-6 top-8 bottom-8 w-px bg-gradient-to-b from-cyan-500 via-purple-500 to-emerald-500" />
                        
                        <div className="space-y-6 pl-16">
                          <div className="relative group">
                            <div className="absolute -left-[52px] w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 group-hover:scale-110 transition-transform">
                              <span className="text-white font-bold">1</span>
                            </div>
                            <div className="p-5 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 hover:border-cyan-500/30 rounded-xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Copy className="w-4 h-4 text-cyan-400" />
                                Copy Your API Endpoint
                              </h3>
                              <p className="text-slate-400 text-sm mb-4">
                                This is your unique backend URL. You'll need it to connect the extension.
                              </p>
                              <div className="flex items-center gap-3">
                                <div className="flex-1 px-4 py-3 bg-slate-900/80 border border-slate-600/50 rounded-lg font-mono text-sm text-cyan-300 overflow-x-auto scrollbar-thin">
                                  {backendUrl}
                                </div>
                                <Button
                                  onClick={copyBackendUrl}
                                  className={`min-w-[100px] transition-all duration-300 ${
                                    copiedUrl 
                                      ? "bg-emerald-500 hover:bg-emerald-600" 
                                      : "bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500"
                                  }`}
                                  data-testid="button-copy-url"
                                >
                                  {copiedUrl ? (
                                    <>
                                      <Check className="w-4 h-4 mr-2" />
                                      Copied
                                    </>
                                  ) : (
                                    <>
                                      <Copy className="w-4 h-4 mr-2" />
                                      Copy
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>

                          <div className="relative group">
                            <div className="absolute -left-[52px] w-10 h-10 rounded-xl bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center shadow-lg shadow-purple-500/25 group-hover:scale-110 transition-transform">
                              <span className="text-white font-bold">2</span>
                            </div>
                            <div className="p-5 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 hover:border-purple-500/30 rounded-xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Download className="w-4 h-4 text-purple-400" />
                                Download Extension Files
                              </h3>
                              <p className="text-slate-400 text-sm mb-4">
                                Download the extension folder from the project files panel on the left.
                              </p>
                              <div className="flex items-center gap-3 p-3 bg-purple-500/10 border border-purple-500/20 rounded-lg">
                                <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                                  <FileText className="w-5 h-5 text-purple-400" />
                                </div>
                                <div>
                                  <p className="font-mono text-sm text-purple-300">/extension</p>
                                  <p className="text-xs text-slate-500">Right-click folder and select "Download as zip"</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="relative group">
                            <div className="absolute -left-[52px] w-10 h-10 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-lg shadow-amber-500/25 group-hover:scale-110 transition-transform">
                              <span className="text-white font-bold">3</span>
                            </div>
                            <div className="p-5 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 hover:border-amber-500/30 rounded-xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Settings className="w-4 h-4 text-amber-400" />
                                Install in Chrome
                              </h3>
                              <div className="space-y-3">
                                <div className="flex items-start gap-3 text-sm">
                                  <div className="w-6 h-6 rounded-md bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-amber-400 text-xs font-medium">a</span>
                                  </div>
                                  <p className="text-slate-300">
                                    Open Chrome and navigate to <code className="px-2 py-0.5 bg-slate-700/80 rounded text-xs text-amber-300 font-mono">chrome://extensions</code>
                                  </p>
                                </div>
                                <div className="flex items-start gap-3 text-sm">
                                  <div className="w-6 h-6 rounded-md bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-amber-400 text-xs font-medium">b</span>
                                  </div>
                                  <p className="text-slate-300">Enable <span className="text-white font-medium">Developer mode</span> in the top right corner</p>
                                </div>
                                <div className="flex items-start gap-3 text-sm">
                                  <div className="w-6 h-6 rounded-md bg-amber-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                                    <span className="text-amber-400 text-xs font-medium">c</span>
                                  </div>
                                  <p className="text-slate-300">Click <span className="text-white font-medium">"Load unpacked"</span> and select the unzipped extension folder</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="relative group">
                            <div className="absolute -left-[52px] w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-lg shadow-emerald-500/25 group-hover:scale-110 transition-transform">
                              <span className="text-white font-bold">4</span>
                            </div>
                            <div className="p-5 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 hover:border-emerald-500/30 rounded-xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-3 flex items-center gap-2">
                                <Zap className="w-4 h-4 text-emerald-400" />
                                Connect & Start Learning
                              </h3>
                              <p className="text-slate-400 text-sm mb-4">
                                Click the extension icon, open Settings, paste your API endpoint from Step 1, and you're ready to go.
                              </p>
                              <a
                                href="https://www.youtube.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-emerald-500/20 to-cyan-500/20 border border-emerald-500/30 hover:border-emerald-400/50 rounded-lg text-emerald-400 hover:text-emerald-300 text-sm font-medium transition-all duration-300"
                              >
                                <Play className="w-4 h-4" />
                                Open YouTube to Test
                                <ExternalLink className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>

                <Card className="p-6 bg-slate-900/60 border-slate-700/50 rounded-xl">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-600 to-slate-700 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-slate-300" />
                    </div>
                    <h2 className="text-lg font-semibold text-white">API Reference</h2>
                  </div>
                  <div className="grid gap-4">
                    <div className="p-4 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 rounded-xl transition-all group">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 font-mono text-xs">POST</Badge>
                        <code className="text-slate-200 font-mono text-sm group-hover:text-cyan-300 transition-colors">/api/analyze-video</code>
                      </div>
                      <p className="text-slate-500 text-sm">Analyze a YouTube video and generate comprehensive study materials</p>
                    </div>

                    <div className="p-4 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 rounded-xl transition-all group">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className="bg-cyan-500/20 text-cyan-400 border-cyan-500/30 font-mono text-xs">GET</Badge>
                        <code className="text-slate-200 font-mono text-sm group-hover:text-cyan-300 transition-colors">/api/health</code>
                      </div>
                      <p className="text-slate-500 text-sm">Check API health status and configuration</p>
                    </div>

                    <div className="p-4 bg-slate-800/50 hover:bg-slate-800/80 border border-slate-700/50 rounded-xl transition-all group">
                      <div className="flex items-center gap-3 mb-2">
                        <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 font-mono text-xs">POST</Badge>
                        <code className="text-slate-200 font-mono text-sm group-hover:text-cyan-300 transition-colors">/api/generate-pdf</code>
                      </div>
                      <p className="text-slate-500 text-sm">Export study materials to a downloadable PDF</p>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        </main>

        <footer className="border-t border-slate-800/50 mt-16">
          <div className="max-w-6xl mx-auto px-6 py-6 text-center text-slate-500 text-sm">
            Powered by Gemini AI • Built with FastAPI & Chrome Extension
          </div>
        </footer>
      </div>
    </div>
  );
}
