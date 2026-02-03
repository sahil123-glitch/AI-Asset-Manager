import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { useLocation } from "wouter";
import {
  BookOpen,
  Download,
  Play,
  Check,
  FileText,
  Lightbulb,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Sparkles,
  Youtube,
  Brain,
  ArrowRight,
  MessageSquare,
  Send,
  GitBranch,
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

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  diagram?: string;
  diagramType?: string;
}

export default function Home() {
  const [, setLocation] = useLocation();
  const [videoId, setVideoId] = useState("");
  const [currentVideoId, setCurrentVideoId] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [activeResultTab, setActiveResultTab] = useState<"summary" | "notes" | "plan" | "chat">("summary");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isDownloading, setIsDownloading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  const backendUrl = window.location.origin;

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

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
      setCurrentVideoId(extractVideoId(videoId));
      setChatMessages([]);
    },
  });

  const chatMutation = useMutation({
    mutationFn: async ({ message, requestType }: { message: string; requestType: string }) => {
      const context = result ? `Summary: ${result.summary}` : "";
      const response = await fetch(`${backendUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          message, 
          context,
          request_type: requestType 
        }),
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.detail?.error || error.detail?.details || "Chat failed");
      }
      return response.json();
    },
    onSuccess: (data) => {
      setChatMessages(prev => [...prev, {
        role: "assistant",
        content: data.response,
        diagram: data.diagram,
        diagramType: data.diagram_type,
      }]);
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
      setLocation(`/video/${id}`);
    }
  };

  const handleDownloadPDF = async () => {
    if (!result || !currentVideoId) return;
    
    setIsDownloading(true);
    try {
      const response = await fetch(`${backendUrl}/api/generate-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          video_id: currentVideoId,
          data: result,
        }),
      });
      
      if (!response.ok) throw new Error("PDF generation failed");
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `study-notes-${currentVideoId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("PDF download failed:", error);
    } finally {
      setIsDownloading(false);
    }
  };

  const handleSendChat = (requestType: string = "question") => {
    if (!chatInput.trim()) return;
    
    setChatMessages(prev => [...prev, { role: "user", content: chatInput }]);
    chatMutation.mutate({ message: chatInput, requestType });
    setChatInput("");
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

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(56,189,248,0.15),transparent)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_50%,rgba(168,85,247,0.08),transparent)]" />
      
      <div className="relative">
        <header className="border-b border-white/[0.06] bg-[#0a0a0f]/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative group">
                <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-purple-600 rounded-2xl blur opacity-40 group-hover:opacity-60 transition duration-500" />
                <div className="relative w-12 h-12 rounded-xl bg-gradient-to-br from-cyan-400 via-cyan-500 to-purple-600 flex items-center justify-center shadow-lg">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <h1 className="font-semibold text-xl text-white tracking-tight">
                  StudyTube AI
                </h1>
                <p className="text-sm text-slate-500">Transform videos into study materials</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Badge className="bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 text-cyan-400 px-3 py-1.5">
                <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                Gemini AI
              </Badge>
            </div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto px-6 py-10">
          <div className="space-y-8">
            <div className="relative">
              <div className="absolute -inset-px bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-cyan-500/20 rounded-2xl blur-sm" />
              <Card className="relative p-8 bg-[#12121a]/90 border-white/[0.06] rounded-2xl backdrop-blur-sm">
                <div className="flex items-start justify-between gap-6 mb-6">
                  <div>
                    <h2 className="text-xl font-semibold text-white mb-2 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400/20 to-cyan-600/20 flex items-center justify-center">
                        <Youtube className="w-5 h-5 text-cyan-400" />
                      </div>
                      Analyze Video
                    </h2>
                    <p className="text-slate-500 text-sm">Enter any YouTube URL or video ID to generate AI-powered study materials</p>
                  </div>
                </div>
                
                <div className="flex gap-4">
                  <div className="relative flex-1">
                    <Input
                      placeholder="https://youtube.com/watch?v=... or video ID"
                      value={videoId}
                      onChange={(e) => setVideoId(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleAnalyze()}
                      className="h-12 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-slate-600 rounded-xl pl-4 pr-4 focus:border-cyan-500/50 focus:ring-cyan-500/20 transition-all"
                      data-testid="input-video-url"
                    />
                  </div>
                  <Button
                    onClick={handleAnalyze}
                    disabled={!videoId || analyzeMutation.isPending}
                    className="h-12 px-6 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white font-medium rounded-xl shadow-lg shadow-cyan-500/25 disabled:opacity-50 disabled:shadow-none transition-all duration-300"
                    data-testid="button-analyze"
                  >
                    {analyzeMutation.isPending ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <>
                        <Brain className="w-5 h-5 mr-2" />
                        Analyze
                      </>
                    )}
                  </Button>
                </div>
                
                {analyzeMutation.isPending && (
                  <div className="mt-6 p-6 bg-gradient-to-br from-cyan-500/5 to-purple-500/5 border border-cyan-500/20 rounded-xl" data-testid="loading-state">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center flex-shrink-0">
                        <Loader2 className="w-6 h-6 text-cyan-400 animate-spin" />
                      </div>
                      <div className="flex-1">
                        <p className="text-white font-medium text-lg">Processing Video...</p>
                        <p className="text-slate-400 text-sm mt-1">
                          Extracting transcript and generating study materials with Gemini AI.
                        </p>
                        <p className="text-slate-500 text-xs mt-2">
                          This typically takes 30-60 seconds for longer videos.
                        </p>
                      </div>
                    </div>
                    <div className="mt-5 relative h-1.5 bg-white/[0.05] rounded-full overflow-hidden">
                      <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full animate-pulse" style={{width: '65%'}} />
                    </div>
                  </div>
                )}
                
                {analyzeMutation.isError && (
                  <div className="mt-6 p-5 bg-red-500/5 border border-red-500/20 rounded-xl flex items-start gap-4" data-testid="error-state">
                    <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center flex-shrink-0">
                      <AlertCircle className="w-5 h-5 text-red-400" />
                    </div>
                    <div>
                      <p className="text-red-400 font-medium">Analysis Failed</p>
                      <p className="text-red-300/70 text-sm mt-1">
                        {analyzeMutation.error?.message || "An error occurred while processing the video."}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {!result && !analyzeMutation.isPending && !analyzeMutation.isError && (
              <div className="grid grid-cols-3 gap-6">
                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300 group">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <FileText className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h3 className="text-white font-medium mb-1">Smart Summaries</h3>
                  <p className="text-slate-500 text-sm">Concise overview of key concepts</p>
                </Card>
                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300 group">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <BookOpen className="w-6 h-6 text-purple-400" />
                  </div>
                  <h3 className="text-white font-medium mb-1">Study Notes</h3>
                  <p className="text-slate-500 text-sm">Organized sections with bullet points</p>
                </Card>
                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-white/[0.1] transition-all duration-300 group">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                    <MessageSquare className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h3 className="text-white font-medium mb-1">Ask AI</h3>
                  <p className="text-slate-500 text-sm">Get diagrams, flowcharts & explanations</p>
                </Card>
              </div>
            )}

            {result && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center justify-between flex-wrap gap-4">
                  <div className="inline-flex p-1 bg-white/[0.03] rounded-xl border border-white/[0.06]">
                    {[
                      { id: "summary" as const, icon: FileText, label: "Summary" },
                      { id: "notes" as const, icon: BookOpen, label: "Notes" },
                      { id: "plan" as const, icon: Lightbulb, label: "Learning Plan" },
                      { id: "chat" as const, icon: MessageSquare, label: "Ask AI" },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveResultTab(tab.id)}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2 ${
                          activeResultTab === tab.id
                            ? "bg-cyan-500/15 text-cyan-400"
                            : "text-slate-500 hover:text-slate-300"
                        }`}
                        data-testid={`tab-result-${tab.id}`}
                      >
                        <tab.icon className="w-4 h-4" />
                        {tab.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-3">
                    <Badge className="bg-emerald-500/10 border-emerald-500/20 text-emerald-400">
                      <Check className="w-3.5 h-3.5 mr-1.5" />
                      Analysis Complete
                    </Badge>
                    <Button
                      onClick={handleDownloadPDF}
                      disabled={isDownloading}
                      className="bg-gradient-to-r from-purple-500 to-purple-600 hover:from-purple-400 hover:to-purple-500 text-white shadow-lg shadow-purple-500/25"
                      data-testid="button-download-pdf"
                    >
                      {isDownloading ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Download className="w-4 h-4 mr-2" />
                      )}
                      Download PDF
                    </Button>
                  </div>
                </div>

                {activeResultTab === "summary" && (
                  <Card className="p-8 bg-[#12121a]/90 border-white/[0.06] rounded-2xl">
                    <div className="flex items-center gap-3 mb-5">
                      <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                        <FileText className="w-5 h-5 text-cyan-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Video Summary</h3>
                    </div>
                    <p className="text-slate-300 leading-relaxed text-[15px]" data-testid="text-summary">
                      {result.summary}
                    </p>
                  </Card>
                )}

                {activeResultTab === "notes" && (
                  <Card className="p-8 bg-[#12121a]/90 border-white/[0.06] rounded-2xl">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-purple-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Study Notes</h3>
                    </div>
                    <ScrollArea className="max-h-[500px] pr-4">
                      <div className="space-y-5">
                        {result.notes.map((section, idx) => (
                          <div
                            key={idx}
                            className="p-5 bg-white/[0.02] border border-white/[0.06] rounded-xl hover:border-purple-500/20 transition-all"
                            data-testid={`note-section-${idx}`}
                          >
                            <h4 className="font-medium text-white mb-3 flex items-center gap-2">
                              <span className="w-6 h-6 rounded-md bg-purple-500/20 flex items-center justify-center text-purple-400 text-xs font-bold">
                                {idx + 1}
                              </span>
                              {section.heading}
                            </h4>
                            <ul className="space-y-2 pl-8">
                              {section.points.map((point, pIdx) => (
                                <li
                                  key={pIdx}
                                  className="text-slate-400 text-sm flex items-start gap-3 leading-relaxed"
                                >
                                  <ArrowRight className="w-4 h-4 text-purple-400/60 mt-0.5 flex-shrink-0" />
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
                  <Card className="p-8 bg-[#12121a]/90 border-white/[0.06] rounded-2xl">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                        <Lightbulb className="w-5 h-5 text-emerald-400" />
                      </div>
                      <h3 className="text-lg font-semibold text-white">Learning Plan</h3>
                    </div>
                    <div className="space-y-4">
                      {result.agentic_plan.map((step) => (
                        <div
                          key={step.step}
                          className="bg-white/[0.02] border border-white/[0.06] rounded-xl overflow-hidden hover:border-emerald-500/20 transition-all"
                          data-testid={`plan-step-${step.step}`}
                        >
                          <button
                            onClick={() => toggleStep(step.step)}
                            className="w-full p-5 flex items-center gap-4 hover:bg-white/[0.02] transition-colors text-left"
                          >
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center text-white font-bold shadow-lg shadow-emerald-500/20">
                              {step.step}
                            </div>
                            <span className="flex-1 font-medium text-white">
                              {step.concept}
                            </span>
                            <div className={`w-8 h-8 rounded-lg bg-white/[0.05] flex items-center justify-center transition-transform duration-300 ${expandedSteps.has(step.step) ? 'rotate-180' : ''}`}>
                              <ChevronDown className="w-4 h-4 text-slate-400" />
                            </div>
                          </button>
                          {expandedSteps.has(step.step) && (
                            <div className="px-5 pb-5 pt-0">
                              <div className="pl-14">
                                <p className="text-slate-400 text-sm leading-relaxed">
                                  {step.explanation}
                                </p>
                                {step.diagram && (
                                  <pre className="mt-4 p-4 bg-black/40 rounded-xl text-xs text-slate-400 overflow-x-auto font-mono border border-white/[0.05]">
                                    {step.diagram}
                                  </pre>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </Card>
                )}

                {activeResultTab === "chat" && (
                  <Card className="bg-[#12121a]/90 border-white/[0.06] rounded-2xl overflow-hidden">
                    <div className="p-5 border-b border-white/[0.06]">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center">
                          <MessageSquare className="w-5 h-5 text-indigo-400" />
                        </div>
                        <div>
                          <h3 className="text-lg font-semibold text-white">Ask AI</h3>
                          <p className="text-slate-500 text-sm">Ask questions about the video content</p>
                        </div>
                      </div>
                    </div>
                    
                    <ScrollArea className="h-[350px] p-5">
                      <div className="space-y-4">
                        {chatMessages.length === 0 && (
                          <div className="text-center py-12">
                            <div className="w-14 h-14 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
                              <MessageSquare className="w-7 h-7 text-indigo-400" />
                            </div>
                            <p className="text-slate-400">Ask anything about the video content</p>
                            <p className="text-slate-600 text-sm mt-2">Try: "Create a diagram" or "Explain the main concept"</p>
                          </div>
                        )}
                        
                        {chatMessages.map((msg, idx) => (
                          <div
                            key={idx}
                            className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                          >
                            <div
                              className={`max-w-[85%] p-4 rounded-2xl ${
                                msg.role === "user"
                                  ? "bg-indigo-500 text-white"
                                  : "bg-white/[0.03] border border-white/[0.08] text-slate-300"
                              }`}
                            >
                              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                              {msg.diagram && (
                                <pre className="mt-3 p-3 bg-black/30 rounded-xl text-xs text-slate-400 overflow-x-auto font-mono">
                                  {msg.diagram}
                                </pre>
                              )}
                            </div>
                          </div>
                        ))}
                        
                        {chatMutation.isPending && (
                          <div className="flex justify-start">
                            <div className="p-4 bg-white/[0.03] border border-white/[0.08] rounded-2xl">
                              <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
                            </div>
                          </div>
                        )}
                        <div ref={chatEndRef} />
                      </div>
                    </ScrollArea>
                    
                    <div className="p-4 border-t border-white/[0.06]">
                      <div className="flex gap-3">
                        <div className="flex-1 relative">
                          <Textarea
                            placeholder="Ask about the video, request a flowchart, diagram..."
                            value={chatInput}
                            onChange={(e) => setChatInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleSendChat("question");
                              }
                            }}
                            className="min-h-[50px] max-h-[120px] bg-white/[0.03] border-white/[0.08] text-white placeholder:text-slate-600 rounded-xl resize-none"
                            data-testid="input-chat"
                          />
                        </div>
                        <div className="flex flex-col gap-2">
                          <Button
                            onClick={() => handleSendChat("question")}
                            disabled={!chatInput.trim() || chatMutation.isPending}
                            className="h-[50px] px-4 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500"
                            data-testid="button-send-chat"
                          >
                            <Send className="w-4 h-4" />
                          </Button>
                          <Button
                            onClick={() => handleSendChat("diagram")}
                            disabled={!chatInput.trim() || chatMutation.isPending}
                            variant="outline"
                            className="h-[50px] px-4 border-purple-500/30 text-purple-400 hover:bg-purple-500/10"
                            title="Generate Diagram"
                            data-testid="button-send-diagram"
                          >
                            <GitBranch className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            )}
          </div>
        </main>

        <footer className="border-t border-white/[0.06] mt-16">
          <div className="max-w-6xl mx-auto px-6 py-6 flex items-center justify-between">
            <p className="text-slate-600 text-sm">Powered by Google Gemini AI</p>
            <div className="flex items-center gap-1 text-slate-600 text-sm">
              <span>Built with</span>
              <span className="text-red-400 mx-1">FastAPI</span>
              <span>&</span>
              <span className="text-cyan-400 mx-1">React</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
