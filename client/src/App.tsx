import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/hooks/useFirebaseAuth";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Home from "@/pages/home";
import Create from "@/pages/create";
import VideoDetail from "@/pages/video-detail";
import AIChat from "@/pages/ai-chat";
import AIPdf from "@/pages/ai-pdf";
import AIPresentation from "@/pages/ai-presentation";
import AIMath from "@/pages/ai-math";
import AIFlashcards from "@/pages/ai-flashcards";
import AIBooks from "@/pages/ai-books";
import MyNotes from "@/pages/my-notes";
import Subscriptions from "@/pages/subscriptions";
import { Loader2 } from "lucide-react";

function DashboardLayout({ children }: { children: React.ReactNode }) {
  const style = {
    "--sidebar-width": "16rem",
    "--sidebar-width-icon": "3rem",
  };

  return (
    <SidebarProvider style={style as React.CSSProperties}>
      <div className="flex h-screen w-full bg-[#0a0a0f]">
        <AppSidebar />
        <div className="flex flex-col flex-1 overflow-hidden">
          <header className="flex items-center gap-4 p-3 border-b border-white/[0.06] bg-[#0a0a0f]">
            <SidebarTrigger data-testid="button-sidebar-toggle" className="text-slate-400 hover:text-white" />
          </header>
          <main className="flex-1 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}

function DashboardRoutes() {
  return (
    <DashboardLayout>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/create" component={Create} />
        <Route path="/video/:id" component={VideoDetail} />
        <Route path="/youtube/transcribe" component={Create} />
        <Route path="/youtube/subscriptions" component={Create} />
        <Route path="/youtube/notes" component={MyNotes} />
        <Route path="/youtube/search" component={Create} />
        <Route path="/chat" component={AIChat} />
        <Route path="/pdf" component={AIPdf} />
        <Route path="/presentation" component={AIPresentation} />
        <Route path="/math" component={AIMath} />
        <Route path="/flashcards" component={AIFlashcards} />
        <Route path="/books" component={AIBooks} />
        <Route path="/notes" component={MyNotes} />
        <Route path="/subscriptions" component={Subscriptions} />
        <Route component={NotFound} />
      </Switch>
    </DashboardLayout>
  );
}

function AuthenticatedApp() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 text-cyan-400 animate-spin mx-auto mb-4" />
          <p className="text-slate-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Landing />;
  }

  return <DashboardRoutes />;
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <AuthProvider>
          <Toaster />
          <AuthenticatedApp />
        </AuthProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
