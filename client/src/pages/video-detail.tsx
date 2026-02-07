import { useState, useEffect, useRef } from "react";
import { useRoute } from "wouter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useMutation } from "@tanstack/react-query";
import {
  FileText,
  MessageSquare,
  Download,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Copy,
  Share,
  Send,
  Sparkles,
  Presentation,
  FileDown,
  Layers,
  Check,
} from "lucide-react";
import MindMap from "@/components/mind-map";

interface TranscriptItem {
  text: string;
  start: number;
  duration: number;
}

interface AnalysisResult {
  summary: string;
  notes: { heading: string; points: string[] }[];
  agentic_plan: { step: number; concept: string; explanation: string; diagram: string }[];
  transcript?: TranscriptItem[];
}

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  diagram?: string;
}

interface SlideContent {
  title: string;
  points: string[];
}

export default function VideoDetail() {
  const [, params] = useRoute("/video/:id");
  const videoId = params?.id || "";
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeTab, setActiveTab] = useState("transcript");
  const [rightTab, setRightTab] = useState("notes");
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [expandedTranscript, setExpandedTranscript] = useState(false);
  const [pdfGenerated, setPdfGenerated] = useState(false);
  const [presentationSlides, setPresentationSlides] = useState<SlideContent[]>([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const backendUrl = window.location.origin;

  const analyzeMutation = useMutation({
    mutationFn: async (id: string) => {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 120000); // 2 minute timeout
      
      try {
        const response = await fetch(`${backendUrl}/api/analyze-video`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ video_id: id }),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        
        if (!response.ok) {
          let errorMsg = "Analysis failed";
          try {
            const error = await response.json();
            errorMsg = error.details || error.error || error.detail?.error || errorMsg;
          } catch {}
          if (response.status === 503) {
            errorMsg = "The AI backend is still starting up. Please wait a moment and try again.";
          } else if (response.status === 502) {
            errorMsg = "The AI backend is temporarily unavailable. Please try again in a few seconds.";
          }
          throw new Error(errorMsg);
        }
        const data = await response.json();
        if (data.error) {
          throw new Error(data.error);
        }
        return data;
      } catch (err: any) {
        clearTimeout(timeoutId);
        if (err.name === 'AbortError') {
          throw new Error("Analysis timed out. Please try again.");
        }
        throw err;
      }
    },
    onSuccess: (data) => {
      setResult(data);
      
      // Save to localStorage for My Notes page - only if we have a valid summary
      if (data.summary && data.summary.length > 0) {
        try {
          const savedNotes = localStorage.getItem("studytube_notes");
          const notes = savedNotes ? JSON.parse(savedNotes) : [];
          const existingIndex = notes.findIndex((n: any) => n.videoId === videoId);
          
          const noteEntry = {
            id: existingIndex >= 0 ? notes[existingIndex].id : Date.now().toString(),
            title: data.summary.slice(0, 60) + (data.summary.length > 60 ? "..." : ""),
            videoId: videoId,
            summary: data.summary.slice(0, 150) + (data.summary.length > 150 ? "..." : ""),
            date: new Date().toISOString().split("T")[0],
          };
          
          if (existingIndex >= 0) {
            notes[existingIndex] = noteEntry;
          } else {
            notes.unshift(noteEntry);
          }
          
          localStorage.setItem("studytube_notes", JSON.stringify(notes.slice(0, 50)));
        } catch (e) {
          console.error("Failed to save note:", e);
        }
      }
    },
  });

  const chatMutation = useMutation({
    mutationFn: async ({ message }: { message: string }) => {
      const context = result ? `Summary: ${result.summary}` : "";
      const response = await fetch(`${backendUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, context, request_type: "question" }),
      });
      if (!response.ok) throw new Error("Chat failed");
      return response.json();
    },
    onSuccess: (data) => {
      setChatMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response, diagram: data.diagram },
      ]);
    },
  });

  const pdfMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`${backendUrl}/api/generate-pdf`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          video_id: videoId,
          summary: result?.summary || "",
          notes: result?.notes || [],
        }),
      });
      if (!response.ok) throw new Error("PDF generation failed");
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `study-guide-${videoId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      return true;
    },
    onSuccess: () => {
      setPdfGenerated(true);
    },
  });

  const presentationMutation = useMutation({
    mutationFn: async () => {
      const slides: SlideContent[] = [];
      slides.push({
        title: "Study Guide",
        points: [result?.summary?.slice(0, 100) + "..." || "Video Summary"],
      });
      result?.notes?.forEach((section) => {
        slides.push({
          title: section.heading,
          points: section.points.slice(0, 4),
        });
      });
      result?.agentic_plan?.slice(0, 3).forEach((step) => {
        slides.push({
          title: `Step ${step.step}: ${step.concept}`,
          points: [step.explanation],
        });
      });
      return slides;
    },
    onSuccess: (slides) => {
      setPresentationSlides(slides);
      setCurrentSlide(0);
    },
  });

  useEffect(() => {
    if (videoId) {
      setResult(null);
      setChatMessages([]);
      setPdfGenerated(false);
      setPresentationSlides([]);
      setCurrentSlide(0);
      analyzeMutation.mutate(videoId);
    }
  }, [videoId]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages]);

  const handleSendChat = () => {
    if (!chatInput.trim()) return;
    setChatMessages((prev) => [...prev, { role: "user", content: chatInput }]);
    chatMutation.mutate({ message: chatInput });
    setChatInput("");
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (analyzeMutation.isPending) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Analyzing Video...</h2>
          <p className="text-slate-400">Extracting transcript and generating AI summary</p>
        </div>
      </div>
    );
  }

  if (analyzeMutation.isError) {
    const errorMessage = analyzeMutation.error?.message || "Unable to analyze this video";
    const isTranscriptError = errorMessage.toLowerCase().includes("transcript") || 
                              errorMessage.toLowerCase().includes("unavailable");
    
    return (
      <div className="flex items-center justify-center h-full">
        <Card className="p-8 bg-red-500/5 border-red-500/20 max-w-md">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white text-center mb-2">Analysis Failed</h2>
          <p className="text-slate-400 text-center mb-4">{errorMessage}</p>
          {isTranscriptError && (
            <p className="text-slate-500 text-sm text-center">
              This video may not have captions/subtitles enabled. Try a different video that has closed captions available.
            </p>
          )}
          <div className="mt-6 flex justify-center gap-3">
            <Button
              variant="outline"
              onClick={() => analyzeMutation.mutate(videoId)}
              className="border-indigo-500/30 text-indigo-400"
              data-testid="button-retry"
            >
              Try Again
            </Button>
            <Button
              variant="outline"
              onClick={() => window.history.back()}
              className="border-white/10 text-slate-300"
              data-testid="button-go-back"
            >
              Go Back
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="aspect-video bg-black max-h-[400px]">
          <iframe
            src={`https://www.youtube.com/embed/${videoId}`}
            className="w-full h-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        </div>

        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <div className="border-b border-white/[0.06] px-4">
              <TabsList className="bg-transparent h-12">
                <TabsTrigger
                  value="transcript"
                  className="text-slate-400 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none px-4"
                  data-testid="tab-transcript"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Transcript
                </TabsTrigger>
                <TabsTrigger
                  value="chapters"
                  className="text-slate-400 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none px-4"
                  data-testid="tab-chapters"
                >
                  Chapters
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="transcript" className="flex-1 overflow-hidden m-0">
              <ScrollArea className="h-full">
                <div className="p-4 space-y-3">
                  {result?.transcript?.slice(0, expandedTranscript ? undefined : 10).map((item, idx) => (
                    <div
                      key={idx}
                      className="flex gap-3 p-3 rounded-lg hover:bg-white/[0.02] cursor-pointer group"
                      data-testid={`transcript-item-${idx}`}
                    >
                      <button 
                        className="text-indigo-400 text-sm font-mono whitespace-nowrap hover:text-indigo-300"
                        data-testid={`button-timestamp-${idx}`}
                      >
                        {formatTime(item.start)}
                      </button>
                      <p className="text-slate-300 text-sm leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                  {result?.transcript && result.transcript.length > 10 && (
                    <button
                      onClick={() => setExpandedTranscript(!expandedTranscript)}
                      className="w-full py-3 text-indigo-400 hover:text-indigo-300 flex items-center justify-center gap-2"
                      data-testid="button-show-more"
                    >
                      {expandedTranscript ? (
                        <>Show Less <ChevronUp className="w-4 h-4" /></>
                      ) : (
                        <>Show More ({result.transcript.length - 10} more) <ChevronDown className="w-4 h-4" /></>
                      )}
                    </button>
                  )}
                  {!result?.transcript && (
                    <div className="text-center py-8 text-slate-500">
                      <FileText className="w-8 h-8 mx-auto mb-2 opacity-50" />
                      <p>Transcript not available</p>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="chapters" className="flex-1 overflow-hidden m-0">
              <div className="p-4">
                <p className="text-slate-500 text-center py-8">No chapters detected</p>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>

      <div className="w-[400px] border-l border-white/[0.06] flex flex-col overflow-hidden">
        <Tabs value={rightTab} onValueChange={setRightTab} className="h-full flex flex-col">
          <div className="border-b border-white/[0.06] px-4">
            <TabsList className="bg-transparent h-12">
              <TabsTrigger
                value="notes"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none px-4"
                data-testid="tab-ai-notes"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                AI Notes
              </TabsTrigger>
              <TabsTrigger
                value="chat"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none px-4"
                data-testid="tab-ai-chat"
              >
                <MessageSquare className="w-4 h-4 mr-2" />
                Chat
              </TabsTrigger>
              <TabsTrigger
                value="export"
                className="text-slate-400 data-[state=active]:text-white data-[state=active]:border-b-2 data-[state=active]:border-indigo-500 rounded-none px-4"
                data-testid="tab-export"
              >
                <Layers className="w-4 h-4 mr-2" />
                Export
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="notes" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-4">
                <div className="flex items-center justify-between mb-4">
                  <Badge className="bg-indigo-500/20 text-indigo-400 border-0">
                    <Sparkles className="w-3 h-3 mr-1" />
                    Summarized
                  </Badge>
                  <div className="flex gap-2">
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-400" data-testid="button-copy">
                      <Copy className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-400" data-testid="button-share">
                      <Share className="w-4 h-4" />
                    </Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8 text-slate-400" data-testid="button-download">
                      <Download className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {result?.summary && (
                  <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
                    <h3 className="font-medium text-white mb-2">Summary</h3>
                    <p className="text-slate-300 text-sm leading-relaxed">{result.summary}</p>
                  </Card>
                )}

                {result?.notes?.map((section, idx) => (
                  <Card key={idx} className="p-4 bg-white/[0.02] border-white/[0.06]">
                    <h3 className="font-medium text-white mb-2">{section.heading}</h3>
                    <ul className="space-y-1">
                      {section.points.map((point, pIdx) => (
                        <li key={pIdx} className="text-slate-400 text-sm flex items-start gap-2">
                          <span className="text-indigo-400 mt-1">•</span>
                          {point}
                        </li>
                      ))}
                    </ul>
                  </Card>
                ))}

                <MindMap summary={result?.summary} notes={result?.notes} />
              </div>
            </ScrollArea>
          </TabsContent>

          <TabsContent value="chat" className="flex-1 overflow-hidden m-0 flex flex-col">
            <ScrollArea className="flex-1">
              <div className="p-4 space-y-4">
                {chatMessages.length === 0 && (
                  <div className="text-center py-8">
                    <MessageSquare className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                    <p className="text-slate-400 mb-2">Ask questions about this video</p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {["Explain the main concept", "Create a flowchart", "Generate quiz questions"].map(
                        (suggestion, idx) => (
                          <Button
                            key={suggestion}
                            variant="outline"
                            size="sm"
                            className="text-xs border-white/10 text-slate-400"
                            onClick={() => {
                              setChatInput(suggestion);
                            }}
                            data-testid={`button-suggestion-${idx}`}
                          >
                            {suggestion}
                          </Button>
                        )
                      )}
                    </div>
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`p-3 rounded-lg ${
                      msg.role === "user"
                        ? "bg-indigo-500/20 ml-8"
                        : "bg-white/[0.02] mr-8"
                    }`}
                  >
                    <p className="text-sm text-slate-300">{msg.content}</p>
                    {msg.diagram && (
                      <pre className="mt-2 p-2 bg-black/30 rounded text-xs text-slate-400 overflow-x-auto">
                        {msg.diagram}
                      </pre>
                    )}
                  </div>
                ))}
                <div ref={chatEndRef} />
              </div>
            </ScrollArea>
            <div className="p-4 border-t border-white/[0.06]">
              <div className="flex gap-2">
                <Textarea
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendChat();
                    }
                  }}
                  placeholder="Ask anything about this video..."
                  className="min-h-[60px] bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 resize-none"
                  data-testid="chat-input"
                />
                <Button
                  onClick={handleSendChat}
                  disabled={!chatInput.trim() || chatMutation.isPending}
                  className="bg-indigo-600 hover:bg-indigo-500 self-end"
                  data-testid="button-send-chat"
                >
                  {chatMutation.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                </Button>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="export" className="flex-1 overflow-hidden m-0">
            <ScrollArea className="h-full">
              <div className="p-4 space-y-4">
                <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                      <FileDown className="w-5 h-5 text-red-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-white">PDF Study Guide</h3>
                      <p className="text-xs text-slate-500">Download comprehensive notes as PDF</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => pdfMutation.mutate()}
                    disabled={pdfMutation.isPending || !result}
                    className="w-full bg-red-600 hover:bg-red-500"
                    data-testid="button-generate-pdf"
                  >
                    {pdfMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Generating...
                      </>
                    ) : pdfGenerated ? (
                      <>
                        <Check className="w-4 h-4 mr-2" />
                        Downloaded
                      </>
                    ) : (
                      <>
                        <FileDown className="w-4 h-4 mr-2" />
                        Generate PDF
                      </>
                    )}
                  </Button>
                </Card>

                <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                      <Presentation className="w-5 h-5 text-orange-400" />
                    </div>
                    <div>
                      <h3 className="font-medium text-white">AI Presentation</h3>
                      <p className="text-xs text-slate-500">Generate slides from video content</p>
                    </div>
                  </div>
                  <Button
                    onClick={() => presentationMutation.mutate()}
                    disabled={presentationMutation.isPending || !result}
                    className="w-full bg-orange-600 hover:bg-orange-500"
                    data-testid="button-generate-presentation"
                  >
                    {presentationMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating Slides...
                      </>
                    ) : (
                      <>
                        <Presentation className="w-4 h-4 mr-2" />
                        Generate Presentation
                      </>
                    )}
                  </Button>
                </Card>

                {presentationSlides.length > 0 && (
                  <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="font-medium text-white">Preview Slides</h3>
                      <Badge className="bg-orange-500/20 text-orange-400 border-0">
                        {currentSlide + 1} / {presentationSlides.length}
                      </Badge>
                    </div>
                    <div className="aspect-video bg-gradient-to-br from-indigo-600 to-purple-700 rounded-lg p-6 flex flex-col justify-center mb-4">
                      <h4 className="text-xl font-bold text-white mb-4 text-center">
                        {presentationSlides[currentSlide]?.title}
                      </h4>
                      <ul className="space-y-2">
                        {presentationSlides[currentSlide]?.points.map((point, idx) => (
                          <li key={idx} className="text-white/90 text-sm flex items-start gap-2">
                            <span className="text-white/60">•</span>
                            {point.slice(0, 80)}{point.length > 80 ? "..." : ""}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex justify-between gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentSlide(Math.max(0, currentSlide - 1))}
                        disabled={currentSlide === 0}
                        className="border-white/10 text-slate-300"
                        data-testid="button-prev-slide"
                      >
                        Previous
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentSlide(Math.min(presentationSlides.length - 1, currentSlide + 1))}
                        disabled={currentSlide === presentationSlides.length - 1}
                        className="border-white/10 text-slate-300"
                        data-testid="button-next-slide"
                      >
                        Next
                      </Button>
                    </div>
                  </Card>
                )}
              </div>
            </ScrollArea>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
