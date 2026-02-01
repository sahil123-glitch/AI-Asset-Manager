import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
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
  Sparkles,
  Youtube,
  Brain,
  Target,
  ArrowRight,
  MessageSquare,
  Send,
  GitBranch,
  Image,
  HelpCircle,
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
  const [videoId, setVideoId] = useState("");
  const [currentVideoId, setCurrentVideoId] = useState("");
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [expandedSteps, setExpandedSteps] = useState<Set<number>>(new Set());
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [activeTab, setActiveTab] = useState<"test" | "setup">("test");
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
      analyzeMutation.mutate(id);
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

  const copyBackendUrl = () => {
    navigator.clipboard.writeText(backendUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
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
                  YouTube Study Assistant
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
            <div className="inline-flex p-1 bg-white/[0.03] rounded-xl border border-white/[0.06]">
              <button
                onClick={() => setActiveTab("test")}
                className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2.5 ${
                  activeTab === "test"
                    ? "bg-gradient-to-r from-cyan-500/20 to-cyan-500/10 text-cyan-400 shadow-lg shadow-cyan-500/10"
                    : "text-slate-500 hover:text-slate-300"
                }`}
                data-testid="tab-test"
              >
                <Play className="w-4 h-4" />
                Analyze Video
              </button>
              <button
                onClick={() => setActiveTab("setup")}
                className={`px-5 py-2.5 rounded-lg text-sm font-medium transition-all duration-300 flex items-center gap-2.5 ${
                  activeTab === "setup"
                    ? "bg-gradient-to-r from-purple-500/20 to-purple-500/10 text-purple-400 shadow-lg shadow-purple-500/10"
                    : "text-slate-500 hover:text-slate-300"
                }`}
                data-testid="tab-setup"
              >
                <Settings className="w-4 h-4" />
                Extension Setup
              </button>
            </div>

            {activeTab === "test" && (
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
                                  <ChevronDown className="w-4 h-4 text-slate-500" />
                                </div>
                              </button>
                              {expandedSteps.has(step.step) && (
                                <div className="px-5 pb-5 space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                  <p className="text-slate-400 text-sm leading-relaxed pl-14">
                                    {step.explanation}
                                  </p>
                                  <div className="ml-14 p-4 bg-[#0a0a0f] rounded-xl border border-white/[0.06]">
                                    <p className="text-xs text-slate-600 mb-2 font-medium uppercase tracking-wider">Mermaid Diagram</p>
                                    <pre className="text-xs text-cyan-300/80 font-mono overflow-x-auto whitespace-pre-wrap">
                                      {step.diagram}
                                    </pre>
                                  </div>
                                  {step.animation && (
                                    <div className="ml-14 p-4 bg-purple-500/5 rounded-xl border border-purple-500/10">
                                      <p className="text-purple-300 text-sm flex items-start gap-2">
                                        <Play className="w-4 h-4 mt-0.5 flex-shrink-0 text-purple-400" />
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

                    {activeResultTab === "chat" && (
                      <Card className="bg-[#12121a]/90 border-white/[0.06] rounded-2xl overflow-hidden">
                        <div className="p-6 border-b border-white/[0.06]">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400/20 to-cyan-500/20 flex items-center justify-center">
                              <MessageSquare className="w-5 h-5 text-emerald-400" />
                            </div>
                            <div>
                              <h3 className="text-lg font-semibold text-white">Ask AI About This Video</h3>
                              <p className="text-slate-500 text-sm">Get explanations, flowcharts, diagrams, and more</p>
                            </div>
                          </div>
                        </div>
                        
                        <ScrollArea className="h-[400px] p-6">
                          <div className="space-y-4">
                            {chatMessages.length === 0 && (
                              <div className="text-center py-12">
                                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-cyan-500/10 flex items-center justify-center mx-auto mb-4">
                                  <HelpCircle className="w-8 h-8 text-emerald-400/60" />
                                </div>
                                <p className="text-slate-400 mb-6">Ask any question about the video content</p>
                                <div className="flex flex-wrap justify-center gap-2">
                                  {[
                                    "Create a flowchart of the main concepts",
                                    "Explain the key points in simple terms",
                                    "Generate a mind map of this topic",
                                  ].map((suggestion, idx) => (
                                    <button
                                      key={idx}
                                      onClick={() => setChatInput(suggestion)}
                                      className="px-3 py-1.5 bg-white/[0.03] border border-white/[0.08] rounded-lg text-sm text-slate-400 hover:text-white hover:border-cyan-500/30 transition-all"
                                    >
                                      {suggestion}
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}
                            
                            {chatMessages.map((msg, idx) => (
                              <div key={idx} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                                <div className={`max-w-[80%] ${msg.role === "user" ? "bg-cyan-500/20 border-cyan-500/30" : "bg-white/[0.03] border-white/[0.08]"} border rounded-2xl p-4`}>
                                  <p className="text-slate-200 text-sm whitespace-pre-wrap">{msg.content}</p>
                                  {msg.diagram && (
                                    <div className="mt-3 p-4 bg-[#0a0a0f] rounded-xl border border-white/[0.06]">
                                      <div className="flex items-center gap-2 mb-2">
                                        <GitBranch className="w-4 h-4 text-cyan-400" />
                                        <p className="text-xs text-slate-500 font-medium uppercase tracking-wider">
                                          {msg.diagramType || "Diagram"}
                                        </p>
                                      </div>
                                      <pre className="text-xs text-cyan-300/80 font-mono overflow-x-auto whitespace-pre-wrap">
                                        {msg.diagram}
                                      </pre>
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                            
                            {chatMutation.isPending && (
                              <div className="flex justify-start">
                                <div className="bg-white/[0.03] border border-white/[0.08] rounded-2xl p-4">
                                  <Loader2 className="w-5 h-5 text-cyan-400 animate-spin" />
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
            )}

            {activeTab === "setup" && (
              <div className="space-y-8">
                <div className="relative">
                  <div className="absolute -inset-px bg-gradient-to-r from-purple-500/20 via-cyan-500/20 to-purple-500/20 rounded-2xl blur-sm" />
                  <Card className="relative p-8 bg-[#12121a]/90 border-white/[0.06] rounded-2xl backdrop-blur-sm overflow-hidden">
                    <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-br from-cyan-500/10 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-64 h-64 bg-gradient-to-tr from-purple-500/10 to-transparent rounded-full blur-3xl translate-y-1/2 -translate-x-1/2" />
                    
                    <div className="relative">
                      <div className="flex items-center gap-5 mb-10">
                        <div className="relative">
                          <div className="absolute -inset-1 bg-gradient-to-r from-purple-500 to-cyan-500 rounded-2xl blur opacity-40" />
                          <div className="relative w-16 h-16 rounded-2xl bg-gradient-to-br from-purple-400 via-purple-500 to-cyan-600 flex items-center justify-center shadow-xl">
                            <Download className="w-7 h-7 text-white" />
                          </div>
                        </div>
                        <div>
                          <h2 className="text-2xl font-bold text-white tracking-tight">
                            Chrome Extension Setup
                          </h2>
                          <p className="text-slate-400 mt-1">Get started in just 2 minutes</p>
                        </div>
                      </div>

                      <div className="relative">
                        <div className="absolute left-[23px] top-12 bottom-12 w-[2px] bg-gradient-to-b from-cyan-500 via-purple-500 to-emerald-500 rounded-full" />
                        
                        <div className="space-y-8">
                          <div className="relative flex gap-6 group">
                            <div className="relative z-10">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-400 to-cyan-600 flex items-center justify-center shadow-xl shadow-cyan-500/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="text-white font-bold text-lg">1</span>
                              </div>
                            </div>
                            <div className="flex-1 p-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] hover:border-cyan-500/30 rounded-2xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-2 text-lg">Copy Your API Endpoint</h3>
                              <p className="text-slate-400 text-sm mb-5">
                                This is your unique backend URL that connects the extension to this server.
                              </p>
                              <div className="flex items-center gap-3">
                                <div className="flex-1 px-4 py-3.5 bg-[#0a0a0f] border border-white/[0.08] rounded-xl font-mono text-sm text-cyan-300 overflow-x-auto">
                                  {backendUrl}
                                </div>
                                <Button
                                  onClick={copyBackendUrl}
                                  className={`h-12 px-5 font-medium rounded-xl transition-all duration-300 ${
                                    copiedUrl 
                                      ? "bg-emerald-500 hover:bg-emerald-600 shadow-lg shadow-emerald-500/25" 
                                      : "bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 shadow-lg shadow-cyan-500/25"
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
                                      Copy URL
                                    </>
                                  )}
                                </Button>
                              </div>
                            </div>
                          </div>

                          <div className="relative flex gap-6 group">
                            <div className="relative z-10">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-400 to-purple-600 flex items-center justify-center shadow-xl shadow-purple-500/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="text-white font-bold text-lg">2</span>
                              </div>
                            </div>
                            <div className="flex-1 p-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] hover:border-purple-500/30 rounded-2xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-2 text-lg">Download Extension Files</h3>
                              <p className="text-slate-400 text-sm mb-5">
                                Download the extension folder from the project files panel on the left sidebar.
                              </p>
                              <div className="inline-flex items-center gap-4 p-4 bg-purple-500/5 border border-purple-500/20 rounded-xl">
                                <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center">
                                  <FileText className="w-6 h-6 text-purple-400" />
                                </div>
                                <div>
                                  <p className="font-mono text-purple-300 font-medium">/extension</p>
                                  <p className="text-sm text-slate-500">Right-click and "Download as zip"</p>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="relative flex gap-6 group">
                            <div className="relative z-10">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center shadow-xl shadow-amber-500/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="text-white font-bold text-lg">3</span>
                              </div>
                            </div>
                            <div className="flex-1 p-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] hover:border-amber-500/30 rounded-2xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-4 text-lg">Install in Chrome</h3>
                              <div className="space-y-4">
                                {[
                                  { letter: "a", text: <>Navigate to <code className="px-2 py-1 bg-amber-500/10 border border-amber-500/20 rounded-lg text-amber-300 text-xs font-mono">chrome://extensions</code></> },
                                  { letter: "b", text: <>Enable <span className="text-white font-medium">Developer mode</span> toggle in the top right</> },
                                  { letter: "c", text: <>Click <span className="text-white font-medium">"Load unpacked"</span> and select the unzipped folder</> },
                                ].map((item) => (
                                  <div key={item.letter} className="flex items-start gap-4">
                                    <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                                      <span className="text-amber-400 text-xs font-bold">{item.letter}</span>
                                    </div>
                                    <p className="text-slate-300 text-sm leading-relaxed pt-0.5">{item.text}</p>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          <div className="relative flex gap-6 group">
                            <div className="relative z-10">
                              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center shadow-xl shadow-emerald-500/30 group-hover:scale-110 transition-transform duration-300">
                                <span className="text-white font-bold text-lg">4</span>
                              </div>
                            </div>
                            <div className="flex-1 p-6 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] hover:border-emerald-500/30 rounded-2xl transition-all duration-300">
                              <h3 className="font-semibold text-white mb-2 text-lg">Connect & Start Learning</h3>
                              <p className="text-slate-400 text-sm mb-5">
                                Click the extension icon, open Settings, paste your API endpoint, and you're ready to analyze any YouTube video.
                              </p>
                              <a
                                href="https://www.youtube.com"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2.5 px-5 py-3 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 rounded-xl text-white font-medium shadow-lg shadow-emerald-500/25 transition-all duration-300"
                              >
                                <Youtube className="w-5 h-5" />
                                Open YouTube
                                <ExternalLink className="w-4 h-4 opacity-70" />
                              </a>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>

                <Card className="p-6 bg-[#12121a]/60 border-white/[0.06] rounded-2xl">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-10 h-10 rounded-xl bg-slate-500/10 flex items-center justify-center">
                      <FileText className="w-5 h-5 text-slate-400" />
                    </div>
                    <h2 className="text-lg font-semibold text-white">API Reference</h2>
                  </div>
                  <div className="grid gap-3">
                    {[
                      { method: "POST", path: "/api/analyze-video", desc: "Analyze YouTube video and generate study materials" },
                      { method: "GET", path: "/api/health", desc: "Check API health and configuration status" },
                      { method: "POST", path: "/api/generate-pdf", desc: "Export analysis results to downloadable PDF" },
                      { method: "POST", path: "/api/chat", desc: "Ask AI questions and generate diagrams" },
                    ].map((endpoint, idx) => (
                      <div key={idx} className="p-4 bg-white/[0.02] hover:bg-white/[0.04] border border-white/[0.06] rounded-xl transition-all duration-300 group">
                        <div className="flex items-center gap-3 mb-1.5">
                          <Badge className={`${endpoint.method === "GET" ? "bg-cyan-500/10 border-cyan-500/20 text-cyan-400" : "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"} font-mono text-xs px-2`}>
                            {endpoint.method}
                          </Badge>
                          <code className="text-slate-200 font-mono text-sm group-hover:text-cyan-300 transition-colors">{endpoint.path}</code>
                        </div>
                        <p className="text-slate-500 text-sm pl-16">{endpoint.desc}</p>
                      </div>
                    ))}
                  </div>
                </Card>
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
