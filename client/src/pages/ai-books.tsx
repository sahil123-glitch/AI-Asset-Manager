import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  BookOpen,
  Search,
  Sparkles,
  Clock,
  Star,
  Heart,
  ChevronRight,
} from "lucide-react";

const categories = [
  "All",
  "Business",
  "Self-Help",
  "Science",
  "Technology",
  "Philosophy",
  "Psychology",
];

const books = [
  {
    id: "1",
    title: "Atomic Habits",
    author: "James Clear",
    category: "Self-Help",
    cover: "bg-gradient-to-br from-orange-500 to-red-600",
    readTime: "15 min",
    rating: 4.8,
  },
  {
    id: "2",
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    category: "Psychology",
    cover: "bg-gradient-to-br from-blue-500 to-indigo-600",
    readTime: "20 min",
    rating: 4.7,
  },
  {
    id: "3",
    title: "The Lean Startup",
    author: "Eric Ries",
    category: "Business",
    cover: "bg-gradient-to-br from-teal-500 to-green-600",
    readTime: "12 min",
    rating: 4.5,
  },
  {
    id: "4",
    title: "Sapiens",
    author: "Yuval Noah Harari",
    category: "Science",
    cover: "bg-gradient-to-br from-amber-500 to-yellow-600",
    readTime: "25 min",
    rating: 4.9,
  },
  {
    id: "5",
    title: "The Psychology of Money",
    author: "Morgan Housel",
    category: "Business",
    cover: "bg-gradient-to-br from-emerald-500 to-teal-600",
    readTime: "14 min",
    rating: 4.6,
  },
  {
    id: "6",
    title: "Deep Work",
    author: "Cal Newport",
    category: "Self-Help",
    cover: "bg-gradient-to-br from-purple-500 to-pink-600",
    readTime: "16 min",
    rating: 4.7,
  },
];

export default function AIBooks() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [selectedBook, setSelectedBook] = useState<(typeof books)[0] | null>(null);

  const filteredBooks = books.filter((book) => {
    const matchesSearch =
      book.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      book.author.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || book.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  if (selectedBook) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <Button
          variant="outline"
          className="mb-6 border-white/10 text-slate-300"
          onClick={() => setSelectedBook(null)}
          data-testid="button-back-library"
        >
          <ChevronRight className="w-4 h-4 mr-2 rotate-180" />
          Back to Library
        </Button>

        <div className="grid grid-cols-3 gap-8">
          <div className="col-span-1">
            <div className={`aspect-[3/4] rounded-xl ${selectedBook.cover} flex items-center justify-center mb-4`}>
              <BookOpen className="w-16 h-16 text-white/50" />
            </div>
            <div className="space-y-3">
              <Button className="w-full bg-indigo-600 hover:bg-indigo-500" data-testid="button-generate-summary">
                <Sparkles className="w-4 h-4 mr-2" />
                Generate Summary
              </Button>
              <Button variant="outline" className="w-full border-white/10 text-slate-300" data-testid="button-add-favorites">
                <Heart className="w-4 h-4 mr-2" />
                Add to Favorites
              </Button>
            </div>
          </div>
          <div className="col-span-2">
            <h1 className="text-3xl font-bold text-white mb-2">{selectedBook.title}</h1>
            <p className="text-lg text-slate-400 mb-4">by {selectedBook.author}</p>
            <div className="flex gap-3 mb-6">
              <Badge className="bg-indigo-500/20 text-indigo-400 border-0">
                {selectedBook.category}
              </Badge>
              <Badge className="bg-white/[0.05] text-slate-300 border-0">
                <Clock className="w-3 h-3 mr-1" />
                {selectedBook.readTime} read
              </Badge>
              <Badge className="bg-yellow-500/20 text-yellow-400 border-0">
                <Star className="w-3 h-3 mr-1" />
                {selectedBook.rating}
              </Badge>
            </div>
            <Card className="bg-white/[0.02] border-white/[0.06] p-6">
              <h2 className="text-lg font-medium text-white mb-3">About This Book</h2>
              <p className="text-slate-400 leading-relaxed">
                Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor
                incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud
                exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.
              </p>
              <h3 className="text-md font-medium text-white mt-6 mb-3">Key Takeaways</h3>
              <ul className="space-y-2">
                <li className="text-slate-400 flex items-start gap-2">
                  <span className="text-indigo-400 mt-1">•</span>
                  Learn the fundamental principles and concepts
                </li>
                <li className="text-slate-400 flex items-start gap-2">
                  <span className="text-indigo-400 mt-1">•</span>
                  Apply practical strategies in real-world scenarios
                </li>
                <li className="text-slate-400 flex items-start gap-2">
                  <span className="text-indigo-400 mt-1">•</span>
                  Transform your thinking and decision-making process
                </li>
              </ul>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
          <BookOpen className="w-6 h-6 text-indigo-400" />
          AI Book Library
        </h1>
        <p className="text-slate-400">Get AI-powered summaries of popular books</p>
      </div>

      <div className="flex gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search books..."
            className="pl-10 bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
            data-testid="input-search"
          />
        </div>
      </div>

      <ScrollArea className="pb-4">
        <div className="flex gap-2 mb-6">
          {categories.map((cat) => (
            <Button
              key={cat}
              variant={selectedCategory === cat ? "default" : "outline"}
              size="sm"
              className={
                selectedCategory === cat
                  ? "bg-indigo-600 hover:bg-indigo-500"
                  : "border-white/10 text-slate-300 hover:bg-white/[0.05]"
              }
              onClick={() => setSelectedCategory(cat)}
              data-testid={`category-${cat.toLowerCase()}`}
            >
              {cat}
            </Button>
          ))}
        </div>
      </ScrollArea>

      <div className="grid grid-cols-3 gap-6">
        {filteredBooks.map((book) => (
          <Card
            key={book.id}
            className="bg-white/[0.02] border-white/[0.06] overflow-hidden cursor-pointer hover:border-indigo-500/30 transition-all group"
            onClick={() => setSelectedBook(book)}
            data-testid={`book-${book.id}`}
          >
            <div className={`aspect-video ${book.cover} flex items-center justify-center`}>
              <BookOpen className="w-12 h-12 text-white/50 group-hover:scale-110 transition-transform" />
            </div>
            <div className="p-4">
              <h3 className="text-white font-medium mb-1 group-hover:text-indigo-400 transition-colors">
                {book.title}
              </h3>
              <p className="text-sm text-slate-500 mb-3">{book.author}</p>
              <div className="flex items-center gap-2">
                <Badge className="bg-white/[0.05] text-slate-400 border-0 text-xs">
                  <Clock className="w-3 h-3 mr-1" />
                  {book.readTime}
                </Badge>
                <Badge className="bg-yellow-500/20 text-yellow-400 border-0 text-xs">
                  <Star className="w-3 h-3 mr-1" />
                  {book.rating}
                </Badge>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
