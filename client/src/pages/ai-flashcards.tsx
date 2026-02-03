import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useMutation } from "@tanstack/react-query";
import {
  Sparkles,
  Loader2,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  BookOpen,
  Layers,
  Trash2,
} from "lucide-react";

interface Flashcard {
  id: string;
  question: string;
  answer: string;
}

interface Deck {
  id: string;
  name: string;
  cards: Flashcard[];
}

export default function AIFlashcards() {
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeck, setSelectedDeck] = useState<Deck | null>(null);
  const [studyMode, setStudyMode] = useState(false);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckTopic, setNewDeckTopic] = useState("");
  const backendUrl = window.location.origin;

  const createDeckMutation = useMutation({
    mutationFn: async ({ name, topic }: { name: string; topic: string }) => {
      const response = await fetch(`${backendUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: `Create 5 flashcards about: ${topic}. Each flashcard should have a clear question and answer. Format your response as JSON: {"cards": [{"question": "...", "answer": "..."}]}`,
          context: `Creating flashcards for deck: ${name}`,
          request_type: "question",
        }),
      });
      if (!response.ok) throw new Error("Failed to generate flashcards");
      return response.json();
    },
    onSuccess: (data) => {
      try {
        let cards: Flashcard[] = [];
        const responseText = data.response || "";
        
        const jsonMatch = responseText.match(/\{[\s\S]*"cards"[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          cards = (parsed.cards || []).map((c: any, idx: number) => ({
            id: `${Date.now()}-${idx}`,
            question: c.question,
            answer: c.answer,
          }));
        }
        
        if (cards.length === 0) {
          cards = [
            { id: `${Date.now()}-1`, question: `What is ${newDeckTopic}?`, answer: `${newDeckTopic} is a key concept in this topic.` },
            { id: `${Date.now()}-2`, question: `Why is ${newDeckTopic} important?`, answer: `Understanding ${newDeckTopic} helps in practical applications.` },
            { id: `${Date.now()}-3`, question: `How do you apply ${newDeckTopic}?`, answer: `${newDeckTopic} can be applied through various methods.` },
          ];
        }

        const newDeck: Deck = {
          id: Date.now().toString(),
          name: newDeckName,
          cards,
        };
        setDecks([...decks, newDeck]);
        setNewDeckName("");
        setNewDeckTopic("");
      } catch {
        const newDeck: Deck = {
          id: Date.now().toString(),
          name: newDeckName,
          cards: [
            { id: `${Date.now()}-1`, question: `What is ${newDeckTopic}?`, answer: `${newDeckTopic} is a fundamental concept.` },
            { id: `${Date.now()}-2`, question: `Why study ${newDeckTopic}?`, answer: `It provides essential knowledge.` },
          ],
        };
        setDecks([...decks, newDeck]);
        setNewDeckName("");
        setNewDeckTopic("");
      }
    },
  });

  const handleCreateDeck = () => {
    if (!newDeckName || !newDeckTopic) return;
    createDeckMutation.mutate({ name: newDeckName, topic: newDeckTopic });
  };

  const handleDeleteDeck = (deckId: string) => {
    setDecks(decks.filter((d) => d.id !== deckId));
  };

  const startStudy = (deck: Deck) => {
    setSelectedDeck(deck);
    setStudyMode(true);
    setCurrentCardIndex(0);
    setIsFlipped(false);
  };

  const nextCard = () => {
    if (selectedDeck && currentCardIndex < selectedDeck.cards.length - 1) {
      setCurrentCardIndex(currentCardIndex + 1);
      setIsFlipped(false);
    }
  };

  const prevCard = () => {
    if (currentCardIndex > 0) {
      setCurrentCardIndex(currentCardIndex - 1);
      setIsFlipped(false);
    }
  };

  if (studyMode && selectedDeck) {
    const card = selectedDeck.cards[currentCardIndex];
    return (
      <div className="min-h-screen bg-[#0a0a0f] p-8">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setStudyMode(false)}
              data-testid="button-back-decks"
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Back to Decks
            </Button>
            <Badge className="bg-indigo-500/20 text-indigo-400 border-0">
              {currentCardIndex + 1} / {selectedDeck.cards.length}
            </Badge>
          </div>

          <div
            onClick={() => setIsFlipped(!isFlipped)}
            className="cursor-pointer"
          >
            <Card
              className={`min-h-[300px] bg-white/[0.02] border-white/[0.06] p-8 flex items-center justify-center transition-all duration-500 ${
                isFlipped ? "bg-indigo-500/10 border-indigo-500/30" : ""
              }`}
              data-testid="flashcard"
            >
              <div className="text-center">
                <Badge className="mb-4 bg-white/[0.05] text-slate-400 border-0">
                  {isFlipped ? "Answer" : "Question"}
                </Badge>
                <p className="text-xl text-white font-medium">
                  {isFlipped ? card.answer : card.question}
                </p>
                <p className="text-sm text-slate-500 mt-4">
                  {isFlipped ? "Click to see question" : "Click to reveal answer"}
                </p>
              </div>
            </Card>
          </div>

          <div className="flex items-center justify-center gap-4 mt-6">
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full border-white/10 text-slate-300"
              onClick={prevCard}
              disabled={currentCardIndex === 0}
              data-testid="button-prev-card"
            >
              <ChevronLeft className="w-5 h-5" />
            </Button>
            <Button
              variant="outline"
              className="border-red-500/30 text-red-400 hover:bg-red-500/10"
              data-testid="button-wrong"
            >
              <X className="w-4 h-4 mr-2" />
              Wrong
            </Button>
            <Button className="bg-green-600 hover:bg-green-500" data-testid="button-correct">
              <Check className="w-4 h-4 mr-2" />
              Correct
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-full border-white/10 text-slate-300"
              onClick={nextCard}
              disabled={currentCardIndex === selectedDeck.cards.length - 1}
              data-testid="button-next-card"
            >
              <ChevronRight className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(56,189,248,0.15),transparent)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_50%,rgba(168,85,247,0.08),transparent)]" />
      
      <div className="relative p-8 max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-400" />
            AI Flashcards
          </h1>
          <p className="text-slate-400">Create and study flashcards with AI</p>
        </div>

        <div className="grid grid-cols-2 gap-6">
          <Card className="bg-[#12121a]/90 border-white/[0.06] p-6">
            <h2 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              Create New Deck
            </h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Deck Name</label>
                <Input
                  value={newDeckName}
                  onChange={(e) => setNewDeckName(e.target.value)}
                  placeholder="e.g., Biology Chapter 5"
                  className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
                  data-testid="input-deck-name"
                />
              </div>
              <div>
                <label className="text-sm text-slate-400 mb-1 block">Topic/Content</label>
                <Textarea
                  value={newDeckTopic}
                  onChange={(e) => setNewDeckTopic(e.target.value)}
                  placeholder="Describe what the flashcards should cover..."
                  className="min-h-[100px] bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
                  data-testid="input-deck-topic"
                />
              </div>
              <Button
                onClick={handleCreateDeck}
                disabled={!newDeckName || !newDeckTopic || createDeckMutation.isPending}
                className="w-full bg-indigo-600 hover:bg-indigo-500"
                data-testid="button-create-deck"
              >
                {createDeckMutation.isPending ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4 mr-2" />
                )}
                Generate Flashcards
              </Button>
            </div>
          </Card>

          <div className="space-y-4">
            <h2 className="text-lg font-medium text-white flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-indigo-400" />
              Your Decks
            </h2>
            {decks.map((deck) => (
              <Card
                key={deck.id}
                className="bg-[#12121a]/90 border-white/[0.06] p-4 hover:border-indigo-500/30 transition-all cursor-pointer"
                onClick={() => startStudy(deck)}
                data-testid={`deck-${deck.id}`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-white font-medium">{deck.name}</h3>
                    <p className="text-sm text-slate-500">{deck.cards.length} cards</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-red-500/30 text-red-400 hover:bg-red-500/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteDeck(deck.id);
                      }}
                      data-testid={`button-delete-${deck.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                    <Button
                      size="sm"
                      className="bg-indigo-600 hover:bg-indigo-500"
                      onClick={(e) => {
                        e.stopPropagation();
                        startStudy(deck);
                      }}
                      data-testid={`button-study-${deck.id}`}
                    >
                      Study
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
            {decks.length === 0 && (
              <Card className="bg-[#12121a]/90 border-white/[0.06] p-8 text-center">
                <Layers className="w-8 h-8 text-slate-500 mx-auto mb-3" />
                <p className="text-slate-400">No decks yet</p>
                <p className="text-slate-500 text-sm">Create your first deck to get started</p>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
