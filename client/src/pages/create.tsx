import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useLocation } from "wouter";
import {
  Youtube,
  Loader2,
  Brain,
  Sparkles,
  Play,
} from "lucide-react";

export default function Create() {
  const [, setLocation] = useLocation();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const extractVideoId = (url: string) => {
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([^&\n?#]+)/,
      /^([a-zA-Z0-9_-]{11})$/,
    ];
    for (const pattern of patterns) {
      const match = url.match(pattern);
      if (match) return match[1];
    }
    return null;
  };

  const handleSummarize = async () => {
    if (!youtubeUrl) return;
    const videoId = extractVideoId(youtubeUrl);
    if (videoId) {
      setIsAnalyzing(true);
      setLocation(`/video/${videoId}`);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(56,189,248,0.15),transparent)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_50%,rgba(168,85,247,0.08),transparent)]" />
      
      <div className="relative p-8 max-w-4xl mx-auto">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 mb-4">
            <Brain className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Create Study Materials</h1>
          <p className="text-slate-400">Transform any YouTube video into AI-powered study notes</p>
        </div>

        <Card className="bg-[#12121a]/90 border-white/[0.06] p-8 mb-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-br from-indigo-500/10 to-transparent rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
          
          <div className="relative">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 flex items-center justify-center">
                <Youtube className="w-5 h-5 text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-white">YouTube Video</h2>
                <p className="text-sm text-slate-500">Paste any YouTube link or video ID</p>
              </div>
              <div className="ml-auto flex items-center gap-2 text-indigo-400">
                <Sparkles className="w-4 h-4" />
                <span className="text-sm">Powered by Gemini AI</span>
              </div>
            </div>

            <div className="flex gap-4">
              <Input
                placeholder="https://youtube.com/watch?v=... or video ID"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSummarize()}
                className="flex-1 h-12 bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 rounded-xl focus:border-indigo-500/50"
                data-testid="input-youtube-url"
              />
              <Button
                onClick={handleSummarize}
                disabled={!youtubeUrl || isAnalyzing}
                className="h-12 px-6 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-400 hover:to-purple-500 text-white font-medium rounded-xl shadow-lg shadow-indigo-500/25"
                data-testid="button-summarize"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Play className="w-5 h-5 mr-2" />
                    Analyze
                  </>
                )}
              </Button>
            </div>
          </div>
        </Card>

        <div className="grid grid-cols-3 gap-6">
          <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:border-indigo-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4">
              <Brain className="w-6 h-6 text-indigo-400" />
            </div>
            <h3 className="text-white font-medium mb-1">AI Summary</h3>
            <p className="text-slate-500 text-sm">Get a concise overview of key concepts</p>
          </Card>
          <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:border-purple-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4">
              <Sparkles className="w-6 h-6 text-purple-400" />
            </div>
            <h3 className="text-white font-medium mb-1">Study Notes</h3>
            <p className="text-slate-500 text-sm">Organized sections with bullet points</p>
          </Card>
          <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:border-cyan-500/30 transition-all">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center mb-4">
              <Youtube className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-white font-medium mb-1">Mind Maps</h3>
            <p className="text-slate-500 text-sm">Visual learning with diagrams</p>
          </Card>
        </div>
      </div>
    </div>
  );
}
