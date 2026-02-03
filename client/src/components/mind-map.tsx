import { useCallback, useState } from "react";
import Tree from "react-d3-tree";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { GitBranch, Download, Share, Edit2, ZoomIn, ZoomOut, Maximize2, X } from "lucide-react";

interface MindMapNode {
  name: string;
  children?: MindMapNode[];
}

interface MindMapProps {
  data?: MindMapNode;
  summary?: string;
  notes?: { heading: string; points: string[] }[];
}

function generateMindMapFromNotes(
  summary: string,
  notes: { heading: string; points: string[] }[]
): MindMapNode {
  const rootLabel = summary?.slice(0, 50) || "Main Topic";
  
  return {
    name: rootLabel + (summary && summary.length > 50 ? "..." : ""),
    children: notes?.map((note) => ({
      name: note.heading,
      children: note.points.slice(0, 4).map((point) => ({
        name: point.slice(0, 35) + (point.length > 35 ? "..." : ""),
      })),
    })) || [],
  };
}

const renderCustomNode = ({ nodeDatum }: { nodeDatum: MindMapNode }) => (
  <g>
    <circle r={8} fill="#6366f1" />
    <text
      fill="#e2e8f0"
      strokeWidth="0"
      x={15}
      dy=".31em"
      fontSize={12}
      fontFamily="system-ui, sans-serif"
    >
      {nodeDatum.name}
    </text>
  </g>
);

export default function MindMap({ data, summary, notes }: MindMapProps) {
  const [scale, setScale] = useState(0.7);
  const [expanded, setExpanded] = useState(false);

  const mindMapData = data || (summary && notes ? generateMindMapFromNotes(summary, notes) : null);

  const handleZoomIn = useCallback(() => {
    setScale((s) => Math.min(2, s + 0.1));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((s) => Math.max(0.3, s - 0.1));
  }, []);

  if (!mindMapData) {
    return (
      <Card className="p-4 bg-white/[0.02] border-white/[0.06]">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-medium text-white flex items-center gap-2">
            <GitBranch className="w-4 h-4 text-indigo-400" />
            Mind Map
          </h3>
        </div>
        <div className="aspect-video bg-slate-900/50 rounded-lg flex items-center justify-center border border-white/[0.06]">
          <div className="text-center">
            <GitBranch className="w-8 h-8 text-indigo-400/50 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">No data to visualize</p>
          </div>
        </div>
      </Card>
    );
  }

  const containerClass = expanded
    ? "fixed inset-4 z-50 bg-[#0a0a0f] rounded-xl border border-white/[0.1]"
    : "";

  return (
    <Card className={`p-4 bg-white/[0.02] border-white/[0.06] ${containerClass}`}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-medium text-white flex items-center gap-2">
          <GitBranch className="w-4 h-4 text-indigo-400" />
          Mind Map
        </h3>
        <div className="flex gap-2">
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            onClick={handleZoomOut}
            data-testid="button-zoom-out"
          >
            <ZoomOut className="w-3 h-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            onClick={handleZoomIn}
            data-testid="button-zoom-in"
          >
            <ZoomIn className="w-3 h-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            onClick={() => setExpanded(!expanded)}
            data-testid="button-fullscreen"
          >
            {expanded ? <X className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            data-testid="button-edit-mindmap"
          >
            <Edit2 className="w-3 h-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            data-testid="button-share-mindmap"
          >
            <Share className="w-3 h-3" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-7 w-7 text-slate-400"
            data-testid="button-download-mindmap"
          >
            <Download className="w-3 h-3" />
          </Button>
        </div>
      </div>
      <div
        className={`${expanded ? "h-[calc(100%-60px)]" : "h-[300px]"} bg-slate-900/50 rounded-lg border border-white/[0.06] overflow-hidden`}
        data-testid="mindmap-container"
      >
        <Tree
          data={mindMapData}
          orientation="horizontal"
          pathFunc="step"
          translate={{ x: 100, y: expanded ? 300 : 150 }}
          zoom={scale}
          renderCustomNodeElement={renderCustomNode}
          separation={{ siblings: 1, nonSiblings: 1.5 }}
          pathClassFunc={() => "stroke-indigo-500/50 fill-none stroke-1"}
        />
      </div>
    </Card>
  );
}
