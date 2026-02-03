import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import {
  FileText,
  Search,
  Grid,
  List,
  Filter,
  Youtube,
  FileText as PDF,
  Presentation,
  Trash2,
  MoreVertical,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const mockNotes = [
  {
    id: "1",
    title: "Machine Learning Fundamentals",
    type: "youtube",
    thumbnail: "bg-gradient-to-br from-red-500/20 to-orange-500/20",
    date: "2024-01-15",
    summary: "Introduction to machine learning concepts including supervised and unsupervised learning...",
  },
  {
    id: "2",
    title: "React Best Practices",
    type: "youtube",
    thumbnail: "bg-gradient-to-br from-cyan-500/20 to-blue-500/20",
    date: "2024-01-14",
    summary: "Modern React patterns and best practices for building scalable applications...",
  },
  {
    id: "3",
    title: "Business Strategy Q4",
    type: "pdf",
    thumbnail: "bg-gradient-to-br from-purple-500/20 to-pink-500/20",
    date: "2024-01-13",
    summary: "Quarterly business strategy review and planning for the upcoming year...",
  },
  {
    id: "4",
    title: "Team Presentation",
    type: "presentation",
    thumbnail: "bg-gradient-to-br from-green-500/20 to-teal-500/20",
    date: "2024-01-12",
    summary: "Team introduction and project roadmap presentation...",
  },
];

const typeIcons: Record<string, React.ComponentType<{ className?: string }>> = {
  youtube: Youtube,
  pdf: PDF,
  presentation: Presentation,
};

export default function MyNotes() {
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [filter, setFilter] = useState("all");

  const filteredNotes = mockNotes.filter((note) => {
    const matchesSearch = note.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = filter === "all" || note.type === filter;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
          <FileText className="w-6 h-6 text-indigo-400" />
          My Notes
        </h1>
        <p className="text-slate-400">All your saved summaries and notes in one place</p>
      </div>

      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search notes..."
            className="pl-10 bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
            data-testid="input-search"
          />
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="border-white/10 text-slate-300" data-testid="button-filter">
              <Filter className="w-4 h-4 mr-2" />
              {filter === "all" ? "All Types" : filter}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="bg-[#1a1a2e] border-white/10">
            <DropdownMenuItem onClick={() => setFilter("all")} className="text-slate-300" data-testid="filter-all">
              All Types
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilter("youtube")} className="text-slate-300" data-testid="filter-youtube">
              YouTube
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilter("pdf")} className="text-slate-300" data-testid="filter-pdf">
              PDF
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setFilter("presentation")} className="text-slate-300" data-testid="filter-presentation">
              Presentation
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <div className="flex border border-white/10 rounded-lg overflow-hidden">
          <Button
            variant="ghost"
            size="icon"
            className={viewMode === "grid" ? "bg-white/[0.05]" : ""}
            onClick={() => setViewMode("grid")}
            data-testid="button-grid-view"
          >
            <Grid className="w-4 h-4 text-slate-400" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={viewMode === "list" ? "bg-white/[0.05]" : ""}
            onClick={() => setViewMode("list")}
            data-testid="button-list-view"
          >
            <List className="w-4 h-4 text-slate-400" />
          </Button>
        </div>
      </div>

      {viewMode === "grid" ? (
        <div className="grid grid-cols-3 gap-4">
          {filteredNotes.map((note) => {
            const Icon = typeIcons[note.type] || FileText;
            return (
              <Link href={`/video/${note.id}`} key={note.id}>
                <Card
                  className="bg-white/[0.02] border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
                  data-testid={`note-${note.id}`}
                >
                  <div className={`aspect-video ${note.thumbnail} flex items-center justify-center relative`}>
                    <Icon className="w-12 h-12 text-white/30" />
                    <Badge className="absolute top-2 left-2 bg-black/50 text-white border-0 text-xs capitalize">
                      {note.type}
                    </Badge>
                  </div>
                  <div className="p-4">
                    <h3 className="text-white font-medium mb-1 group-hover:text-indigo-400 transition-colors line-clamp-1">
                      {note.title}
                    </h3>
                    <p className="text-sm text-slate-500 line-clamp-2">{note.summary}</p>
                    <p className="text-xs text-slate-600 mt-2">{note.date}</p>
                  </div>
                </Card>
              </Link>
            );
          })}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredNotes.map((note) => {
            const Icon = typeIcons[note.type] || FileText;
            return (
              <Card
                key={note.id}
                className="bg-white/[0.02] border-white/[0.06] p-4 hover:border-indigo-500/30 transition-all cursor-pointer"
                data-testid={`note-${note.id}`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-16 h-16 rounded-lg ${note.thumbnail} flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white/30" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-white font-medium mb-1">{note.title}</h3>
                    <p className="text-sm text-slate-500 line-clamp-1">{note.summary}</p>
                    <div className="flex items-center gap-3 mt-1">
                      <Badge className="bg-white/[0.05] text-slate-400 border-0 text-xs capitalize">
                        {note.type}
                      </Badge>
                      <span className="text-xs text-slate-600">{note.date}</span>
                    </div>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" className="text-slate-400" data-testid={`button-note-menu-${note.id}`}>
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent className="bg-[#1a1a2e] border-white/10">
                      <DropdownMenuItem className="text-slate-300" data-testid={`menu-open-${note.id}`}>Open</DropdownMenuItem>
                      <DropdownMenuItem className="text-slate-300" data-testid={`menu-share-${note.id}`}>Share</DropdownMenuItem>
                      <DropdownMenuItem className="text-red-400" data-testid={`menu-delete-${note.id}`}>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {filteredNotes.length === 0 && (
        <Card className="bg-white/[0.02] border-white/[0.06] p-12 text-center">
          <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-white mb-2">No notes found</h3>
          <p className="text-slate-400">
            {searchQuery ? "Try a different search term" : "Start by analyzing a video or uploading a PDF"}
          </p>
        </Card>
      )}
    </div>
  );
}
