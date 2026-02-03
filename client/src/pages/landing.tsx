import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  BookOpen,
  Sparkles,
  FileText,
  BarChart3,
  Download,
  Brain,
  Zap,
  GitBranch,
  PieChart,
  Youtube,
  ArrowRight,
  Check,
  Chrome,
  X,
} from "lucide-react";
import { SiGooglechrome } from "react-icons/si";
import { useAuth } from "@/hooks/useFirebaseAuth";

export default function Landing() {
  const { signIn } = useAuth();
  const [showExtensionModal, setShowExtensionModal] = useState(false);

  const handleSignIn = async () => {
    try {
      await signIn();
    } catch (error) {
      console.error("Sign in failed:", error);
    }
  };

  const handleDownloadExtension = () => {
    const link = document.createElement('a');
    link.href = '/studytube-extension.zip';
    link.download = 'studytube-extension.zip';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f]">
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(56,189,248,0.15),transparent)]" />
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_50%_50%_at_80%_50%,rgba(168,85,247,0.08),transparent)]" />
      
      <div className="relative">
        <header className="border-b border-white/[0.06] bg-[#0a0a0f]/80 backdrop-blur-xl sticky top-0 z-50">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 via-cyan-500 to-purple-600 flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-white" />
              </div>
              <span className="font-semibold text-lg text-white">StudyTube AI</span>
            </div>
            <div className="flex items-center gap-4">
              <button
                onClick={handleSignIn}
                className="text-slate-400 hover:text-white transition-colors text-sm font-medium"
                data-testid="link-login"
              >
                Sign In
              </button>
              <Button 
                onClick={handleSignIn}
                data-testid="button-get-started"
                className="bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white shadow-lg shadow-cyan-500/25"
              >
                Get Started Free
              </Button>
            </div>
          </div>
        </header>

        <main>
          <section className="py-24 px-6">
            <div className="max-w-6xl mx-auto">
              <div className="text-center max-w-3xl mx-auto mb-16">
                <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-500/10 border border-cyan-500/20 rounded-full mb-8">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span className="text-cyan-400 text-sm font-medium">Powered by Google Gemini AI</span>
                </div>
                
                <h1 className="text-5xl md:text-6xl font-bold text-white mb-6 leading-tight">
                  Transform YouTube Videos into{" "}
                  <span className="bg-gradient-to-r from-cyan-400 to-purple-500 bg-clip-text text-transparent">
                    Smart Study Materials
                  </span>
                </h1>
                
                <p className="text-xl text-slate-400 mb-10 leading-relaxed">
                  AI-powered Chrome extension that automatically generates summaries, 
                  intelligent diagrams, and downloadable PDFs from any YouTube video.
                </p>
                
                <div className="flex flex-wrap justify-center gap-4 mb-12">
                  <Button 
                    onClick={handleSignIn}
                    size="lg" 
                    data-testid="button-hero-start"
                    className="h-14 px-8 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white text-lg font-semibold shadow-xl shadow-cyan-500/30"
                  >
                    <Youtube className="w-5 h-5 mr-2" />
                    Start Analyzing Videos
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </Button>
                  <Button 
                    onClick={() => setShowExtensionModal(true)}
                    size="lg"
                    variant="outline"
                    data-testid="button-add-chrome"
                    className="h-14 px-8 border-white/20 text-white hover:bg-white/10 text-lg font-semibold"
                  >
                    <SiGooglechrome className="w-5 h-5 mr-2" />
                    Add to Chrome
                  </Button>
                </div>
                
                <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-500">
                  <span className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Free to use
                  </span>
                  <span className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    No credit card required
                  </span>
                  <span className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-emerald-400" />
                    Works on any YouTube video
                  </span>
                </div>
              </div>

              <div className="relative max-w-4xl mx-auto">
                <div className="absolute -inset-4 bg-gradient-to-r from-cyan-500/20 via-purple-500/20 to-cyan-500/20 rounded-3xl blur-xl" />
                <Card className="relative bg-[#12121a]/90 border-white/[0.06] rounded-2xl overflow-hidden">
                  <div className="p-6 border-b border-white/[0.06] flex items-center gap-3">
                    <div className="flex gap-2">
                      <div className="w-3 h-3 rounded-full bg-red-500/80" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                      <div className="w-3 h-3 rounded-full bg-green-500/80" />
                    </div>
                    <div className="flex-1 flex justify-center">
                      <div className="px-4 py-1.5 bg-white/[0.03] rounded-lg text-sm text-slate-500">
                        youtube.com/watch?v=example
                      </div>
                    </div>
                  </div>
                  <div className="p-8">
                    <div className="grid md:grid-cols-2 gap-6">
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center">
                            <FileText className="w-4 h-4 text-cyan-400" />
                          </div>
                          <span className="font-medium text-white">AI Summary</span>
                        </div>
                        <div className="space-y-2">
                          <div className="h-3 bg-white/[0.05] rounded-full w-full" />
                          <div className="h-3 bg-white/[0.05] rounded-full w-4/5" />
                          <div className="h-3 bg-white/[0.05] rounded-full w-3/4" />
                        </div>
                      </div>
                      <div className="space-y-4">
                        <div className="flex items-center gap-3 mb-4">
                          <div className="w-8 h-8 rounded-lg bg-purple-500/10 flex items-center justify-center">
                            <PieChart className="w-4 h-4 text-purple-400" />
                          </div>
                          <span className="font-medium text-white">Smart Diagrams</span>
                        </div>
                        <div className="h-24 bg-gradient-to-br from-purple-500/5 to-cyan-500/5 rounded-xl border border-white/[0.06] flex items-center justify-center">
                          <GitBranch className="w-8 h-8 text-purple-400/40" />
                        </div>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            </div>
          </section>

          <section className="py-24 px-6 border-t border-white/[0.06]">
            <div className="max-w-6xl mx-auto">
              <div className="text-center mb-16">
                <h2 className="text-3xl font-bold text-white mb-4">
                  Intelligent Features for Every Video Type
                </h2>
                <p className="text-slate-400 max-w-2xl mx-auto">
                  Our AI detects the video category and automatically suggests the most relevant visualizations
                </p>
              </div>

              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-cyan-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <BarChart3 className="w-6 h-6 text-cyan-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">Business Videos</h3>
                  <p className="text-slate-500 text-sm">
                    Auto-generates pie charts, bar graphs, and comparison tables for analytics and metrics.
                  </p>
                </Card>

                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-purple-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <GitBranch className="w-6 h-6 text-purple-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">Educational Content</h3>
                  <p className="text-slate-500 text-sm">
                    Creates flowcharts, mind maps, and classification trees for complex topics.
                  </p>
                </Card>

                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-emerald-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Brain className="w-6 h-6 text-emerald-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">Technical Tutorials</h3>
                  <p className="text-slate-500 text-sm">
                    Generates sequence diagrams and architecture visualizations for code and systems.
                  </p>
                </Card>

                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-amber-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Zap className="w-6 h-6 text-amber-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">Instant Summaries</h3>
                  <p className="text-slate-500 text-sm">
                    Get key insights and takeaways from hours of content in seconds.
                  </p>
                </Card>

                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-rose-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Download className="w-6 h-6 text-rose-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">PDF Export</h3>
                  <p className="text-slate-500 text-sm">
                    Download complete study materials with all diagrams in one PDF file.
                  </p>
                </Card>

                <Card className="p-6 bg-white/[0.02] border-white/[0.06] rounded-xl hover:bg-white/[0.04] hover:border-indigo-500/20 transition-all group">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                    <Sparkles className="w-6 h-6 text-indigo-400" />
                  </div>
                  <h3 className="text-white font-semibold mb-2">AI Chat</h3>
                  <p className="text-slate-500 text-sm">
                    Ask follow-up questions and request custom diagrams about the video content.
                  </p>
                </Card>
              </div>
            </div>
          </section>

          <section className="py-24 px-6 border-t border-white/[0.06]">
            <div className="max-w-4xl mx-auto text-center">
              <h2 className="text-3xl font-bold text-white mb-4">
                Ready to Transform Your Learning?
              </h2>
              <p className="text-slate-400 mb-10 max-w-2xl mx-auto">
                Join thousands of students and professionals who use StudyTube AI to learn faster and smarter.
              </p>
              <Button 
                onClick={handleSignIn}
                size="lg" 
                data-testid="button-cta-start"
                className="h-14 px-10 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white text-lg font-semibold shadow-xl shadow-purple-500/30"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          </section>
        </main>

        <footer className="border-t border-white/[0.06] py-8">
          <div className="max-w-6xl mx-auto px-6 flex items-center justify-between">
            <p className="text-slate-600 text-sm">
              Powered by Google Gemini AI
            </p>
            <div className="flex items-center gap-4 text-slate-600 text-sm">
              <span>Built with FastAPI & React</span>
            </div>
          </div>
        </footer>
      </div>

      <Dialog open={showExtensionModal} onOpenChange={setShowExtensionModal}>
        <DialogContent className="bg-[#12121a] border-white/[0.1] text-white max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-xl">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-400 to-purple-600 flex items-center justify-center">
                <SiGooglechrome className="w-5 h-5 text-white" />
              </div>
              Install Chrome Extension
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-6 mt-4">
            <p className="text-slate-400">
              Get the StudyTube AI extension for instant video analysis directly on YouTube.
            </p>
            
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-cyan-400 font-semibold">1</span>
                </div>
                <div>
                  <p className="text-white font-medium">Download Extension</p>
                  <p className="text-slate-500 text-sm">Click the button below to download the extension zip file</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-cyan-400 font-semibold">2</span>
                </div>
                <div>
                  <p className="text-white font-medium">Extract the Zip</p>
                  <p className="text-slate-500 text-sm">Unzip the downloaded file to a folder on your computer</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-cyan-400 font-semibold">3</span>
                </div>
                <div>
                  <p className="text-white font-medium">Open Chrome Extensions</p>
                  <p className="text-slate-500 text-sm">Go to <code className="bg-white/10 px-2 py-0.5 rounded text-cyan-400">chrome://extensions</code> and enable Developer mode</p>
                </div>
              </div>
              
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-cyan-500/20 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-cyan-400 font-semibold">4</span>
                </div>
                <div>
                  <p className="text-white font-medium">Load Extension</p>
                  <p className="text-slate-500 text-sm">Click "Load unpacked" and select the extracted extension folder</p>
                </div>
              </div>
            </div>
            
            <Button 
              onClick={handleDownloadExtension}
              className="w-full h-12 bg-gradient-to-r from-cyan-500 to-cyan-600 hover:from-cyan-400 hover:to-cyan-500 text-white font-semibold"
              data-testid="button-download-extension"
            >
              <Download className="w-5 h-5 mr-2" />
              Download Extension
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
