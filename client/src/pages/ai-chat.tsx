import { useState, useRef, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useMutation } from "@tanstack/react-query";
import {
  Send,
  Loader2,
  Sparkles,
  MessageSquare,
  Image,
  FileText,
  Code,
  Lightbulb,
} from "lucide-react";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  diagram?: string;
}

const suggestions = [
  { label: "Explain a concept", icon: Lightbulb },
  { label: "Generate code", icon: Code },
  { label: "Summarize text", icon: FileText },
  { label: "Create diagram", icon: Image },
];

export default function AIChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const backendUrl = window.location.origin;

  const chatMutation = useMutation({
    mutationFn: async (message: string) => {
      const response = await fetch(`${backendUrl}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, context: "", request_type: "question" }),
      });
      if (!response.ok) throw new Error("Chat failed");
      return response.json();
    },
    onSuccess: (data) => {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.response, diagram: data.diagram },
      ]);
    },
  });

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    if (!input.trim()) return;
    setMessages((prev) => [...prev, { role: "user", content: input }]);
    chatMutation.mutate(input);
    setInput("");
  };

  return (
    <div className="h-full flex flex-col">
      <div className="border-b border-white/[0.06] p-4">
        <h1 className="text-xl font-semibold text-white flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-indigo-400" />
          AI Chat
        </h1>
        <p className="text-sm text-slate-400">Chat with AI about anything</p>
      </div>

      <ScrollArea className="flex-1">
        <div className="max-w-3xl mx-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="py-20 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center mx-auto mb-6">
                <MessageSquare className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-semibold text-white mb-2">How can I help you today?</h2>
              <p className="text-slate-400 mb-8">Start a conversation or try one of these suggestions</p>
              <div className="flex flex-wrap gap-3 justify-center">
                {suggestions.map((s) => (
                  <Button
                    key={s.label}
                    variant="outline"
                    className="border-white/10 text-slate-300 hover:bg-white/[0.05]"
                    onClick={() => setInput(s.label)}
                    data-testid={`suggestion-${s.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    <s.icon className="w-4 h-4 mr-2" />
                    {s.label}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <Card
                className={`max-w-[80%] p-4 ${
                  msg.role === "user"
                    ? "bg-indigo-600 border-0"
                    : "bg-white/[0.02] border-white/[0.06]"
                }`}
              >
                <p className={msg.role === "user" ? "text-white" : "text-slate-300"}>
                  {msg.content}
                </p>
                {msg.diagram && (
                  <pre className="mt-3 p-3 bg-black/30 rounded-lg text-xs text-slate-400 overflow-x-auto">
                    {msg.diagram}
                  </pre>
                )}
              </Card>
            </div>
          ))}

          {chatMutation.isPending && (
            <div className="flex justify-start">
              <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
                <Loader2 className="w-5 h-5 text-indigo-400 animate-spin" />
              </Card>
            </div>
          )}

          <div ref={scrollRef} />
        </div>
      </ScrollArea>

      <div className="border-t border-white/[0.06] p-4">
        <div className="max-w-3xl mx-auto flex gap-3">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="Type your message..."
            className="min-h-[60px] bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 resize-none"
            data-testid="chat-input"
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || chatMutation.isPending}
            className="bg-indigo-600 hover:bg-indigo-500 self-end"
            data-testid="button-send"
          >
            {chatMutation.isPending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
