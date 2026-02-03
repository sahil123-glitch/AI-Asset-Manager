import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  FileText,
  Upload,
  MessageSquare,
  Languages,
  FileOutput,
  Sparkles,
  File,
  X,
} from "lucide-react";

export default function AIPdf() {
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [activeTab, setActiveTab] = useState("upload");

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const files = e.dataTransfer.files;
    if (files.length > 0 && files[0].type === "application/pdf") {
      setUploadedFile(files[0]);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      setUploadedFile(files[0]);
    }
  };

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-white mb-2 flex items-center gap-2">
          <FileText className="w-6 h-6 text-indigo-400" />
          AI PDF
        </h1>
        <p className="text-slate-400">Upload, summarize, translate, and chat with your PDFs</p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="bg-white/[0.02] border border-white/[0.06] p-1 mb-6">
          <TabsTrigger
            value="upload"
            className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400"
            data-testid="tab-upload"
          >
            <Upload className="w-4 h-4 mr-2" />
            Upload
          </TabsTrigger>
          <TabsTrigger
            value="chat"
            className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400"
            data-testid="tab-chat"
          >
            <MessageSquare className="w-4 h-4 mr-2" />
            Chat & Summarize
          </TabsTrigger>
          <TabsTrigger
            value="translate"
            className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400"
            data-testid="tab-translate"
          >
            <Languages className="w-4 h-4 mr-2" />
            Translate
          </TabsTrigger>
          <TabsTrigger
            value="convert"
            className="data-[state=active]:bg-indigo-500/20 data-[state=active]:text-indigo-400"
            data-testid="tab-convert"
          >
            <FileOutput className="w-4 h-4 mr-2" />
            Convert
          </TabsTrigger>
        </TabsList>

        <TabsContent value="upload">
          {!uploadedFile ? (
            <Card
              className="bg-white/[0.02] border-2 border-dashed border-white/[0.1] p-12"
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
            >
              <div className="text-center">
                <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-8 h-8 text-indigo-400" />
                </div>
                <h3 className="text-lg font-medium text-white mb-2">
                  Drag and drop your PDF here
                </h3>
                <p className="text-slate-400 mb-4">or click to browse</p>
                <input
                  type="file"
                  accept=".pdf"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="pdf-upload"
                  data-testid="input-file-pdf"
                />
                <label htmlFor="pdf-upload">
                  <Button variant="outline" className="border-white/10 text-slate-300" asChild data-testid="button-select-pdf">
                    <span>Select PDF</span>
                  </Button>
                </label>
                <p className="text-xs text-slate-500 mt-4">Supports PDF up to 100MB</p>
              </div>
            </Card>
          ) : (
            <Card className="bg-white/[0.02] border-white/[0.06] p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-lg bg-red-500/10 flex items-center justify-center">
                  <File className="w-6 h-6 text-red-400" />
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{uploadedFile.name}</p>
                  <p className="text-slate-500 text-sm">
                    {(uploadedFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button
                  size="icon"
                  variant="ghost"
                  className="text-slate-400"
                  onClick={() => setUploadedFile(null)}
                  data-testid="button-remove-file"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex gap-3">
                <Button className="flex-1 bg-indigo-600 hover:bg-indigo-500" data-testid="button-summarize">
                  <Sparkles className="w-4 h-4 mr-2" />
                  Summarize
                </Button>
                <Button variant="outline" className="flex-1 border-white/10 text-slate-300" data-testid="button-start-chat">
                  <MessageSquare className="w-4 h-4 mr-2" />
                  Start Chat
                </Button>
              </div>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="chat">
          <Card className="bg-white/[0.02] border-white/[0.06] p-8 text-center">
            <MessageSquare className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">Chat with your PDF</h3>
            <p className="text-slate-400 mb-4">Upload a PDF first to start chatting</p>
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setActiveTab("upload")}
              data-testid="button-upload-pdf-chat"
            >
              Upload PDF
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="translate">
          <Card className="bg-white/[0.02] border-white/[0.06] p-8 text-center">
            <Languages className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">Translate PDF</h3>
            <p className="text-slate-400 mb-4">Upload a PDF to translate it to any language</p>
            <div className="flex gap-4 justify-center mb-4">
              <select className="bg-white/[0.03] border border-white/10 rounded-lg px-4 py-2 text-slate-300">
                <option>English</option>
                <option>Spanish</option>
                <option>French</option>
                <option>German</option>
                <option>Chinese</option>
                <option>Japanese</option>
              </select>
              <span className="text-slate-500 self-center">to</span>
              <select className="bg-white/[0.03] border border-white/10 rounded-lg px-4 py-2 text-slate-300">
                <option>Spanish</option>
                <option>English</option>
                <option>French</option>
                <option>German</option>
                <option>Chinese</option>
                <option>Japanese</option>
              </select>
            </div>
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setActiveTab("upload")}
              data-testid="button-upload-pdf-translate"
            >
              Upload PDF
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="convert">
          <Card className="bg-white/[0.02] border-white/[0.06] p-8 text-center">
            <FileOutput className="w-12 h-12 text-slate-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-white mb-2">Convert PDF</h3>
            <p className="text-slate-400 mb-4">Convert PDF to other formats</p>
            <div className="flex gap-3 justify-center mb-4">
              <Badge className="bg-white/[0.05] text-slate-300 border-0 cursor-pointer hover:bg-white/[0.1]">
                Word (.docx)
              </Badge>
              <Badge className="bg-white/[0.05] text-slate-300 border-0 cursor-pointer hover:bg-white/[0.1]">
                Text (.txt)
              </Badge>
              <Badge className="bg-white/[0.05] text-slate-300 border-0 cursor-pointer hover:bg-white/[0.1]">
                Markdown (.md)
              </Badge>
            </div>
            <Button
              variant="outline"
              className="border-white/10 text-slate-300"
              onClick={() => setActiveTab("upload")}
              data-testid="button-upload-pdf-convert"
            >
              Upload PDF
            </Button>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
