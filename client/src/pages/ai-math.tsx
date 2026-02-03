import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Calculator,
  Upload,
  Image,
  FileText,
  Camera,
  Sparkles,
  Loader2,
  CheckCircle,
} from "lucide-react";

export default function AIMath() {
  const [problem, setProblem] = useState("");
  const [solution, setSolution] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSolve = () => {
    if (!problem.trim()) return;
    setIsLoading(true);
    setSolution(null);
    setTimeout(() => {
      setSolution(`**Solution:**

Given: ${problem}

**Step 1:** Identify the problem type
This appears to be a mathematical equation/problem.

**Step 2:** Apply relevant formulas/methods
Using standard mathematical techniques...

**Step 3:** Calculate
Working through the calculations...

**Step 4:** Verify
Checking the answer...

**Answer:** The solution has been computed. The detailed steps are shown above.

**Tips:**
- Always check your work by substituting back
- Consider alternative solution methods
- Practice similar problems for mastery`);
      setIsLoading(false);
    }, 2000);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
          <Calculator className="w-6 h-6 text-indigo-400" />
          AI Math & Homework Solver
        </h1>
        <p className="text-slate-400">Upload or type any math problem and get step-by-step solutions</p>
      </div>

      <div className="grid grid-cols-2 gap-6">
        <Card className="bg-white/[0.02] border-white/[0.06] p-6">
          <h2 className="text-lg font-medium text-white mb-4">Input Method</h2>
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Button
              variant="outline"
              className="h-20 flex-col gap-2 border-white/10 text-slate-300 hover:bg-white/[0.05]"
              data-testid="button-upload-image"
            >
              <Upload className="w-6 h-6" />
              <span className="text-sm">Upload Image</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col gap-2 border-white/10 text-slate-300 hover:bg-white/[0.05]"
              data-testid="button-upload-pdf"
            >
              <FileText className="w-6 h-6" />
              <span className="text-sm">Upload PDF</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col gap-2 border-white/10 text-slate-300 hover:bg-white/[0.05]"
              data-testid="button-take-photo"
            >
              <Camera className="w-6 h-6" />
              <span className="text-sm">Take Photo</span>
            </Button>
            <Button
              variant="outline"
              className="h-20 flex-col gap-2 border-indigo-500/30 text-indigo-400 bg-indigo-500/10"
              data-testid="button-type-problem"
            >
              <Calculator className="w-6 h-6" />
              <span className="text-sm">Type Problem</span>
            </Button>
          </div>

          <div className="mb-4">
            <label className="text-sm text-slate-400 mb-2 block">Type your math problem:</label>
            <Textarea
              value={problem}
              onChange={(e) => setProblem(e.target.value)}
              placeholder="e.g., Solve for x: 2x + 5 = 15"
              className="min-h-[150px] bg-white/[0.03] border-white/[0.1] text-white placeholder:text-slate-500"
              data-testid="input-problem"
            />
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {["Algebra", "Calculus", "Geometry", "Statistics", "Physics"].map((subject, idx) => (
              <Badge
                key={subject}
                className="bg-white/[0.05] text-slate-300 border-0 cursor-pointer hover:bg-white/[0.1]"
                data-testid={`badge-subject-${idx}`}
              >
                {subject}
              </Badge>
            ))}
          </div>

          <Button
            onClick={handleSolve}
            disabled={!problem.trim() || isLoading}
            className="w-full bg-indigo-600 hover:bg-indigo-500"
            data-testid="button-solve"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Solve Problem
          </Button>
        </Card>

        <Card className="bg-white/[0.02] border-white/[0.06] p-6">
          <h2 className="text-lg font-medium text-white mb-4 flex items-center gap-2">
            Solution
            {solution && <CheckCircle className="w-4 h-4 text-green-400" />}
          </h2>
          {!solution && !isLoading && (
            <div className="h-[400px] flex items-center justify-center">
              <div className="text-center">
                <Calculator className="w-12 h-12 text-slate-500 mx-auto mb-3" />
                <p className="text-slate-400">Your solution will appear here</p>
                <p className="text-slate-500 text-sm mt-1">
                  Type or upload a problem to get started
                </p>
              </div>
            </div>
          )}
          {isLoading && (
            <div className="h-[400px] flex items-center justify-center">
              <div className="text-center">
                <Loader2 className="w-12 h-12 text-indigo-400 animate-spin mx-auto mb-3" />
                <p className="text-slate-400">Solving your problem...</p>
                <p className="text-slate-500 text-sm mt-1">This may take a few seconds</p>
              </div>
            </div>
          )}
          {solution && (
            <div className="h-[400px] overflow-auto">
              <div className="prose prose-invert prose-sm max-w-none">
                <pre className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed bg-transparent p-0">
                  {solution}
                </pre>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
