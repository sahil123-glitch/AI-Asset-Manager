import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useLocation } from "wouter";
import {
  Youtube,
  FileText,
  Podcast,
  Link as LinkIcon,
  PenTool,
  Loader2,
} from "lucide-react";

const inputTabs = [
  { id: "youtube", label: "YouTube", icon: Youtube, active: true },
  { id: "pdf", label: "PDF, Image & More Files", icon: FileText },
  { id: "audio", label: "Audio, Video", icon: Podcast },
  { id: "link", label: "Link", icon: LinkIcon },
  { id: "text", label: "Long Text", icon: PenTool },
];

export default function Create() {
  const [, setLocation] = useLocation();
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [activeInputTab, setActiveInputTab] = useState("youtube");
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
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2">Create</h1>
        <p className="text-slate-400">Start creating study materials from various sources</p>
      </div>

      <Card className="bg-white/[0.02] border-white/[0.06] p-6 mb-8">
        <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
          {inputTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveInputTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full whitespace-nowrap transition-all ${
                activeInputTab === tab.id
                  ? "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30"
                  : "text-slate-400 hover:text-white border border-transparent"
              }`}
              data-testid={`input-tab-${tab.id}`}
            >
              <tab.icon className="w-4 h-4" />
              <span className="text-sm">{tab.label}</span>
            </button>
          ))}
          <select 
            className="ml-auto bg-transparent border border-white/10 rounded-lg px-3 py-1 text-sm text-slate-400"
            data-testid="select-language"
          >
            <option>English</option>
            <option>Spanish</option>
            <option>Chinese</option>
          </select>
        </div>

        {activeInputTab === "youtube" && (
          <>
            <Input
              placeholder="Enter the YouTube video link, for example: https://www.youtube.com/watch?v=jhEtBuuYNj4"
              value={youtubeUrl}
              onChange={(e) => setYoutubeUrl(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSummarize()}
              className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 mb-4"
              data-testid="input-youtube-url"
            />

            <div className="flex gap-4">
              <Button
                onClick={handleSummarize}
                disabled={!youtubeUrl || isAnalyzing}
                className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white"
                data-testid="button-summarize"
              >
                {isAnalyzing ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : null}
                Summarize Now
              </Button>
              <Button
                variant="outline"
                className="flex-1 border-indigo-500/30 text-indigo-400 hover:bg-indigo-500/10"
                data-testid="button-batch"
              >
                Batch Summarize
              </Button>
            </div>
          </>
        )}

        {activeInputTab === "pdf" && (
          <div className="border-2 border-dashed border-white/[0.1] rounded-xl p-12 text-center">
            <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400 mb-2">Drag and drop your PDF, or click to upload</p>
            <Button variant="outline" className="border-white/10 text-slate-300" data-testid="button-select-pdf">
              Select File
            </Button>
          </div>
        )}

        {activeInputTab === "audio" && (
          <div className="border-2 border-dashed border-white/[0.1] rounded-xl p-12 text-center">
            <Podcast className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <p className="text-slate-400 mb-2">Drag and drop audio/video files</p>
            <Button variant="outline" className="border-white/10 text-slate-300" data-testid="button-select-audio">
              Select File
            </Button>
          </div>
        )}

        {activeInputTab === "link" && (
          <Input
            placeholder="Paste any web link..."
            className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
            data-testid="input-web-link"
          />
        )}

        {activeInputTab === "text" && (
          <textarea
            placeholder="Paste or type your long text here..."
            className="w-full h-48 bg-white/[0.03] border border-white/[0.1] rounded-lg p-4 text-white placeholder:text-slate-500 resize-none"
            data-testid="textarea-long-text"
          />
        )}
      </Card>

      <div className="grid grid-cols-3 gap-4">
        <Card 
          className="bg-white/[0.02] border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
          data-testid="sample-video-1"
        >
          <div className="aspect-video bg-gradient-to-br from-indigo-500/20 to-purple-500/20 flex items-center justify-center">
            <Youtube className="w-12 h-12 text-indigo-400" />
          </div>
          <div className="p-3">
            <p className="text-sm text-white font-medium">Harvard University - Justice</p>
            <p className="text-xs text-slate-500">Sample video</p>
          </div>
        </Card>
        <Card 
          className="bg-white/[0.02] border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
          data-testid="sample-video-2"
        >
          <div className="aspect-video bg-gradient-to-br from-cyan-500/20 to-blue-500/20 flex items-center justify-center">
            <Youtube className="w-12 h-12 text-cyan-400" />
          </div>
          <div className="p-3">
            <p className="text-sm text-white font-medium">Introduction to Machine Learning</p>
            <p className="text-xs text-slate-500">Sample video</p>
          </div>
        </Card>
        <Card 
          className="bg-white/[0.02] border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
          data-testid="sample-video-3"
        >
          <div className="aspect-video bg-gradient-to-br from-emerald-500/20 to-teal-500/20 flex items-center justify-center">
            <Youtube className="w-12 h-12 text-emerald-400" />
          </div>
          <div className="p-3">
            <p className="text-sm text-white font-medium">Advanced Mathematics Explained</p>
            <p className="text-xs text-slate-500">Sample video</p>
          </div>
        </Card>
      </div>
    </div>
  );
}
