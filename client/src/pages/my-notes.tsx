import { useState, useEffect } from "react";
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
  Youtube,
  Trash2,
  MoreVertical,
  Plus,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface Note {
  id: string;
  title: string;
  videoId: string;
  summary: string;
  date: string;
}

export default function MyNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    const savedNotes = localStorage.getItem("studytube_notes");
    if (savedNotes) {
      try {
        setNotes(JSON.parse(savedNotes));
      } catch {
        setNotes([]);
      }
    }
  }, []);

  const handleDeleteNote = (noteId: string) => {
    const updatedNotes = notes.filter((n) => n.id !== noteId);
    setNotes(updatedNotes);
    localStorage.setItem("studytube_notes", JSON.stringify(updatedNotes));
  };

  const filteredNotes = notes.filter((note) =>
    note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    note.summary.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(56,189,248,0.15),transparent)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_50%,rgba(168,85,247,0.08),transparent)]" />
      
      <div className="relative p-8 max-w-6xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
            <FileText className="w-6 h-6 text-indigo-400" />
            My Notes
          </h1>
          <p className="text-slate-400">All your saved video summaries and notes</p>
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
          <Link href="/create">
            <Button className="bg-indigo-600 hover:bg-indigo-500" data-testid="button-new-note">
              <Plus className="w-4 h-4 mr-2" />
              New Note
            </Button>
          </Link>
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

        {filteredNotes.length > 0 ? (
          viewMode === "grid" ? (
            <div className="grid grid-cols-3 gap-4">
              {filteredNotes.map((note) => (
                <Link href={`/video/${note.videoId}`} key={note.id}>
                  <Card
                    className="bg-[#12121a]/90 border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
                    data-testid={`note-${note.id}`}
                  >
                    <div className="aspect-video bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center relative">
                      <Youtube className="w-12 h-12 text-white/30" />
                      <Badge className="absolute top-2 left-2 bg-black/50 text-white border-0 text-xs">
                        YouTube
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
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredNotes.map((note) => (
                <Card
                  key={note.id}
                  className="bg-[#12121a]/90 border-white/[0.06] p-4 hover:border-indigo-500/30 transition-all"
                  data-testid={`note-${note.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div className="w-16 h-16 rounded-lg bg-gradient-to-br from-red-500/20 to-orange-500/20 flex items-center justify-center">
                      <Youtube className="w-6 h-6 text-white/30" />
                    </div>
                    <Link href={`/video/${note.videoId}`} className="flex-1 min-w-0">
                      <h3 className="text-white font-medium mb-1 hover:text-indigo-400 transition-colors">
                        {note.title}
                      </h3>
                      <p className="text-sm text-slate-500 line-clamp-1">{note.summary}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <Badge className="bg-white/[0.05] text-slate-400 border-0 text-xs">
                          YouTube
                        </Badge>
                        <span className="text-xs text-slate-600">{note.date}</span>
                      </div>
                    </Link>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button size="icon" variant="ghost" className="text-slate-400" data-testid={`button-note-menu-${note.id}`}>
                          <MoreVertical className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent className="bg-[#1a1a2e] border-white/10">
                        <DropdownMenuItem asChild className="text-slate-300">
                          <Link href={`/video/${note.videoId}`}>Open</Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-red-400"
                          onClick={() => handleDeleteNote(note.id)}
                          data-testid={`menu-delete-${note.id}`}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </Card>
              ))}
            </div>
          )
        ) : (
          <Card className="bg-[#12121a]/90 border-white/[0.06] p-12 text-center">
            <FileText className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">
              {searchQuery ? "No notes found" : "No notes yet"}
            </h3>
            <p className="text-slate-400 mb-6">
              {searchQuery
                ? "Try a different search term"
                : "Analyze a YouTube video to create your first note"}
            </p>
            {!searchQuery && (
              <Link href="/create">
                <Button className="bg-indigo-600 hover:bg-indigo-500" data-testid="button-create-first">
                  <Plus className="w-4 h-4 mr-2" />
                  Analyze a Video
                </Button>
              </Link>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}
