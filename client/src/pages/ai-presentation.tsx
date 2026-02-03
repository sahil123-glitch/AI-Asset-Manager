import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Presentation,
  ArrowRight,
  ArrowLeft,
  Check,
  Sparkles,
  Loader2,
  Layout,
  Palette,
  FileText,
  Download,
} from "lucide-react";

const templates = [
  { id: "modern", name: "Modern", color: "bg-gradient-to-br from-indigo-500 to-purple-600" },
  { id: "minimal", name: "Minimal", color: "bg-gradient-to-br from-slate-600 to-slate-800" },
  { id: "creative", name: "Creative", color: "bg-gradient-to-br from-pink-500 to-orange-400" },
  { id: "professional", name: "Professional", color: "bg-gradient-to-br from-blue-600 to-cyan-500" },
  { id: "dark", name: "Dark Mode", color: "bg-gradient-to-br from-gray-900 to-gray-700" },
  { id: "nature", name: "Nature", color: "bg-gradient-to-br from-green-500 to-teal-400" },
];

const steps = [
  { id: 1, label: "Enter Topic", icon: FileText },
  { id: 2, label: "Modify Outline", icon: Layout },
  { id: 3, label: "Select Template", icon: Palette },
  { id: 4, label: "Create", icon: Sparkles },
];

export default function AIPresentation() {
  const [currentStep, setCurrentStep] = useState(1);
  const [topic, setTopic] = useState("");
  const [outline, setOutline] = useState("");
  const [selectedTemplate, setSelectedTemplate] = useState("modern");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerateOutline = () => {
    if (!topic) return;
    setIsGenerating(true);
    setTimeout(() => {
      setOutline(`1. Introduction to ${topic}
2. Key Concepts and Fundamentals
3. Main Features and Benefits
4. Use Cases and Examples
5. Best Practices
6. Future Trends
7. Summary and Conclusion`);
      setIsGenerating(false);
      setCurrentStep(2);
    }, 1500);
  };

  const handleCreate = () => {
    setIsGenerating(true);
    setTimeout(() => {
      setIsGenerating(false);
      setCurrentStep(4);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
          <Presentation className="w-6 h-6 text-indigo-400" />
          AI Presentation
          <Badge className="ml-2 bg-orange-500/20 text-orange-400 border-0">Hot</Badge>
        </h1>
        <p className="text-slate-400">Create beautiful presentations in seconds with AI</p>
      </div>

      <div className="flex items-center justify-between mb-8">
        {steps.map((step, idx) => (
          <div key={step.id} className="flex items-center">
            <div
              className={`flex items-center gap-3 px-4 py-2 rounded-full ${
                currentStep >= step.id
                  ? "bg-indigo-500/20 text-indigo-400"
                  : "bg-white/[0.02] text-slate-500"
              }`}
            >
              <div
                className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  currentStep > step.id
                    ? "bg-indigo-500 text-white"
                    : currentStep === step.id
                    ? "bg-indigo-500/20 text-indigo-400"
                    : "bg-white/[0.05] text-slate-500"
                }`}
              >
                {currentStep > step.id ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <step.icon className="w-4 h-4" />
                )}
              </div>
              <span className="font-medium">{step.label}</span>
            </div>
            {idx < steps.length - 1 && (
              <div className="w-12 h-[2px] bg-white/[0.06] mx-2" />
            )}
          </div>
        ))}
      </div>

      {currentStep === 1 && (
        <Card className="bg-white/[0.02] border-white/[0.06] p-8">
          <h2 className="text-xl font-semibold text-white mb-4">What's your presentation about?</h2>
          <Input
            placeholder="e.g., Introduction to Machine Learning"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className="bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 mb-6"
            data-testid="input-topic"
          />
          <div className="flex gap-3 flex-wrap mb-6">
            {["Business Strategy", "Product Launch", "Education", "Research Report", "Marketing Plan"].map(
              (suggestion) => (
                <Badge
                  key={suggestion}
                  className="bg-white/[0.05] text-slate-300 border-0 cursor-pointer hover:bg-white/[0.1]"
                  onClick={() => setTopic(suggestion)}
                >
                  {suggestion}
                </Badge>
              )
            )}
          </div>
          <Button
            onClick={handleGenerateOutline}
            disabled={!topic || isGenerating}
            className="bg-indigo-600 hover:bg-indigo-500"
            data-testid="button-next"
          >
            {isGenerating ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Generate Outline
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Card>
      )}

      {currentStep === 2 && (
        <Card className="bg-white/[0.02] border-white/[0.06] p-8">
          <h2 className="text-xl font-semibold text-white mb-4">Review and modify your outline</h2>
          <Textarea
            value={outline}
            onChange={(e) => setOutline(e.target.value)}
            className="min-h-[300px] bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500 mb-6"
            data-testid="textarea-outline"
          />
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setCurrentStep(1)}
              data-testid="button-back-step2"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button
              onClick={() => setCurrentStep(3)}
              className="bg-indigo-600 hover:bg-indigo-500"
              data-testid="button-next"
            >
              Continue
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </Card>
      )}

      {currentStep === 3 && (
        <Card className="bg-white/[0.02] border-white/[0.06] p-8">
          <h2 className="text-xl font-semibold text-white mb-6">Choose a template</h2>
          <div className="grid grid-cols-3 gap-4 mb-6">
            {templates.map((template) => (
              <button
                key={template.id}
                onClick={() => setSelectedTemplate(template.id)}
                className={`aspect-video rounded-xl overflow-hidden border-2 transition-all ${
                  selectedTemplate === template.id
                    ? "border-indigo-500 ring-2 ring-indigo-500/30"
                    : "border-transparent hover:border-white/20"
                }`}
                data-testid={`template-${template.id}`}
              >
                <div className={`w-full h-full ${template.color} flex items-center justify-center`}>
                  <Presentation className="w-8 h-8 text-white/50" />
                </div>
                <p className="text-sm text-slate-300 mt-2">{template.name}</p>
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setCurrentStep(2)}
              data-testid="button-back-step3"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <Button
              onClick={handleCreate}
              disabled={isGenerating}
              className="bg-indigo-600 hover:bg-indigo-500"
              data-testid="button-create"
            >
              {isGenerating ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4 mr-2" />
              )}
              Create Presentation
            </Button>
          </div>
        </Card>
      )}

      {currentStep === 4 && (
        <Card className="bg-white/[0.02] border-white/[0.06] p-8 text-center">
          <div className="w-16 h-16 rounded-2xl bg-green-500/20 flex items-center justify-center mx-auto mb-4">
            <Check className="w-8 h-8 text-green-400" />
          </div>
          <h2 className="text-xl font-semibold text-white mb-2">Presentation Created!</h2>
          <p className="text-slate-400 mb-6">Your presentation "{topic}" is ready</p>
          <div className="flex gap-3 justify-center">
            <Button className="bg-indigo-600 hover:bg-indigo-500" data-testid="button-download-pptx">
              <Download className="w-4 h-4 mr-2" />
              Download PPTX
            </Button>
            <Button variant="outline" className="border-white/10 text-slate-300" data-testid="button-view-slides">
              View Slides
            </Button>
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => {
                setCurrentStep(1);
                setTopic("");
                setOutline("");
              }}
              data-testid="button-create-another"
            >
              Create Another
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
