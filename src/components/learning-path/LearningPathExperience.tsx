"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Download, Layers, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { Button, Card, Modal } from "@/components/ui";
import LearningPathGraph from "./LearningPathGraph";
import LearningPathPanel from "./LearningPathPanel";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { LearningNode, LearningNodeSummaryResponse, LearningPathResponse } from "@/types";
import toast from "react-hot-toast";

interface LearningPathExperienceProps {
  collectionId: string;
  compact?: boolean;
}

export default function LearningPathExperience({ collectionId, compact = false }: LearningPathExperienceProps) {
  const [learningPath, setLearningPath] = useState<LearningPathResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedNode, setSelectedNode] = useState<LearningNode | null>(null);
  const [showPanel, setShowPanel] = useState(true);
  const [summaryNode, setSummaryNode] = useState<LearningNode | null>(null);
  const [summaryLoadingNodeId, setSummaryLoadingNodeId] = useState<string | null>(null);
  const [nodeSummaries, setNodeSummaries] = useState<Record<string, LearningNodeSummaryResponse>>({});

  useEffect(() => {
    if (collectionId) {
      loadLearningPath();
    }
  }, [collectionId]);

  const loadLearningPath = async () => {
    setIsLoading(true);
    try {
      const result = await api.getLearningPathForCollection(collectionId);
      setLearningPath(result);
      setNodeSummaries({});
    } catch (error) {
      console.error("Failed to load learning path:", error);
      setLearningPath(null);
      toast.error((error as Error).message || "Failed to load learning path");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegeneratePath = async () => {
    setIsLoading(true);
    try {
      const result = await api.generateLearningPathForCollection(collectionId);
      setLearningPath(result);
      setNodeSummaries({});
      toast.success("Learning path regenerated");
    } catch (error) {
      console.error("Failed to generate learning path:", error);
      toast.error((error as Error).message || "Failed to generate learning path");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNodeSummary = async (node: LearningNode) => {
    if (nodeSummaries[node.id]) return;

    setSummaryLoadingNodeId(node.id);
    try {
      const summary = await api.getLearningPathNodeSummary(collectionId, node.id);
      setNodeSummaries((prev) => ({ ...prev, [node.id]: summary }));
    } catch (error) {
      console.error("Failed to fetch node summary:", error);
      toast.error("Failed to load node summary");
    } finally {
      setSummaryLoadingNodeId(null);
    }
  };

  const handleNodeClick = (node: LearningNode) => {
    setSelectedNode(node);
    setSummaryNode(node);
    fetchNodeSummary(node);
    if (!showPanel) setShowPanel(true);
  };

  const handleNodeSelect = (nodeId: string) => {
    const node = learningPath?.nodes.find((n) => n.id === nodeId);
    if (node) {
      setSelectedNode(node);
      setSummaryNode(node);
      fetchNodeSummary(node);
    }
  };

  const handleExport = () => {
    if (!learningPath) return;
    const dataStr = JSON.stringify(learningPath, null, 2);
    const blob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `learning-path-${collectionId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const summaryData = summaryNode ? nodeSummaries[summaryNode.id] : null;
  const summaryTitle = summaryData?.node_label || summaryNode?.label || "Topic Summary";
  const summaryText =
    summaryData?.summary ||
    summaryNode?.summary ||
    summaryNode?.description ||
    "No summary available for this topic.";

  const isSummaryLoading =
    Boolean(summaryNode) &&
    (summaryLoadingNodeId === summaryNode?.id || (!summaryData && !summaryNode?.summary));

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-semibold text-white">Learning Path</h2>
          <p className="text-xs sm:text-sm text-gray-400">Adaptive roadmap from this collection</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleRegeneratePath}
            disabled={isLoading}
            leftIcon={<RefreshCw className={cn("w-4 h-4", isLoading && "animate-spin")} />}
          >
            Regenerate
          </Button>
          <Button variant="ghost" size="sm" onClick={handleExport} disabled={!learningPath} leftIcon={<Download className="w-4 h-4" />}>
            Export
          </Button>
          <Button
            variant={showPanel ? "primary" : "ghost"}
            size="sm"
            onClick={() => setShowPanel((v) => !v)}
            leftIcon={<Layers className="w-4 h-4" />}
          >
            Details
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Card className="min-h-[360px] flex items-center justify-center">
          <div className="text-center">
            <Sparkles className="w-8 h-8 text-primary-400 animate-pulse mx-auto mb-2" />
            <Loader2 className="w-5 h-5 text-primary-500 animate-spin mx-auto" />
          </div>
        </Card>
      ) : learningPath ? (
        <div className="flex flex-col xl:flex-row gap-4">
          <Card className={cn("flex-1 overflow-hidden", compact ? "min-h-[420px]" : "min-h-[500px]")}>
            <LearningPathGraph
              data={learningPath}
              onNodeClick={handleNodeClick}
              selectedNodeId={selectedNode?.id}
            />
          </Card>

          <AnimatePresence>
            {showPanel && (
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                className="xl:w-96"
              >
                <LearningPathPanel
                  data={learningPath}
                  selectedNode={selectedNode}
                  onClose={() => setShowPanel(false)}
                  onNodeSelect={handleNodeSelect}
                />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <Card className="p-10 text-center text-gray-400">Learning path unavailable for this collection.</Card>
      )}

      <Modal
        isOpen={Boolean(summaryNode)}
        onClose={() => setSummaryNode(null)}
        title={summaryTitle}
        size="sm"
      >
        <div className="space-y-3">
          {isSummaryLoading ? (
            <div className="flex items-center gap-2 text-sm text-gray-300">
              <Loader2 className="w-4 h-4 animate-spin text-primary-400" />
              Loading summary...
            </div>
          ) : (
            <p className="text-sm leading-relaxed text-gray-200">{summaryText}</p>
          )}
        </div>
      </Modal>
    </motion.div>
  );
}
