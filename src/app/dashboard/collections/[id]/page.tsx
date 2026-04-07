"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  MessageSquare,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  Sparkles,
  Rocket,
  Bot,
  Send,
  X,
} from "lucide-react";
import { Badge, Button, Card, EmptyState, Skeleton } from "@/components/ui";
import LearningPathExperience from "@/components/learning-path/LearningPathExperience";
import QuizExperience from "@/components/quizzes/QuizExperience";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";
import type { ChatMessage } from "@/types";
import toast from "react-hot-toast";

interface CollectionDetail {
  id: string;
  name: string;
  description?: string;
  base_url: string;
  status: "pending" | "processing" | "completed" | "error";
  pages_count: number;
  created_at: string;
  updated_at: string;
  progress?: number;
  error?: string;
}

type WorkspaceTab = "learning" | "quiz";

export default function CollectionDetailPage() {
  const params = useParams();
  const router = useRouter();
  const collectionId = params.id as string;

  const [collection, setCollection] = useState<CollectionDetail | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceTab>("learning");

  const [isChatExpanded, setIsChatExpanded] = useState(false);
  const [chatSessionId, setChatSessionId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState("");
  const [isChatLoading, setIsChatLoading] = useState(false);

  useEffect(() => {
    loadCollection();
  }, [collectionId]);

  useEffect(() => {
    if (isChatExpanded && collection) {
      ensureChatSession();
    }
  }, [isChatExpanded, collection]);

  const loadCollection = async () => {
    setIsLoading(true);
    try {
      const data = await api.getCollection(collectionId);
      setCollection(data as CollectionDetail);
    } catch (error) {
      console.error("Failed to load collection:", error);
      toast.error("Failed to load collection");
      setCollection(null);
    } finally {
      setIsLoading(false);
    }
  };

  const ensureChatSession = async () => {
    if (!collection) return;
    if (chatSessionId) {
      await loadChatHistory(chatSessionId);
      return;
    }

    setIsChatLoading(true);
    try {
      const session = await api.createChatSession(collection.id, `Quick Chat - ${collection.name}`);
      const sessionId = (session as { id: string }).id;
      setChatSessionId(sessionId);
      await loadChatHistory(sessionId);
    } catch (error) {
      console.error("Failed to create chat session:", error);
      toast.error("Unable to start chat");
    } finally {
      setIsChatLoading(false);
    }
  };

  const loadChatHistory = async (sessionId: string) => {
    try {
      const history = (await api.getChatHistory(collectionId, sessionId)) as { messages: ChatMessage[] };
      const sorted = [...(history.messages || [])].sort(
        (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
      );
      setChatMessages(sorted);
    } catch (error) {
      console.error("Failed to load chat history:", error);
    }
  };

  const handleSendChat = async () => {
    if (!collection || !chatSessionId || !chatInput.trim()) return;

    const message = chatInput.trim();
    setChatInput("");
    const tempId = `temp-${Date.now()}`;

    setChatMessages((prev) => [
      ...prev,
      {
        id: tempId,
        role: "user",
        content: message,
        sources: [],
        created_at: new Date().toISOString(),
      },
    ]);

    setIsChatLoading(true);
    try {
      const response = await api.sendMessage(collection.id, chatSessionId, message);
      setChatMessages((prev) => prev.filter((m) => m.id !== tempId));

      if (response.user_message) {
        setChatMessages((prev) => [...prev, response.user_message as ChatMessage]);
      }
      if (response.assistant_message) {
        setChatMessages((prev) => [...prev, response.assistant_message as ChatMessage]);
      }
    } catch (error) {
      setChatMessages((prev) => prev.filter((m) => m.id !== tempId));
      toast.error((error as Error).message || "Failed to send message");
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.deleteCollection(collectionId);
      toast.success("Collection deleted successfully");
      router.push("/dashboard/collections");
    } catch (error) {
      console.error("Failed to delete collection:", error);
      toast.error("Failed to delete collection");
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const statusConfig = useMemo(() => {
    if (!collection) return null;
    switch (collection.status) {
      case "completed":
        return { icon: CheckCircle2, label: "Completed", variant: "success" as const };
      case "processing":
        return { icon: Loader2, label: "Processing", variant: "info" as const };
      case "error":
        return { icon: AlertCircle, label: "Error", variant: "error" as const };
      default:
        return { icon: Clock, label: "Pending", variant: "warning" as const };
    }
  }, [collection]);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-16 rounded-2xl" />
        <Skeleton className="h-[60vh] rounded-2xl" />
      </div>
    );
  }

  if (!collection) {
    return (
      <Card className="p-8">
        <EmptyState
          icon={AlertCircle}
          title="Collection Not Found"
          description="The collection you are looking for does not exist."
          action={
            <Link href="/dashboard/collections">
              <Button variant="primary">Back to Collections</Button>
            </Link>
          }
        />
      </Card>
    );
  }

  const StatusIcon = statusConfig?.icon || Clock;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-[radial-gradient(circle_at_15%_10%,rgba(6,182,212,0.16),transparent_42%),radial-gradient(circle_at_80%_0%,rgba(16,185,129,0.10),transparent_35%),#080d1b] p-5 sm:p-6">
        <div className="pointer-events-none absolute inset-0 opacity-40">
          <div className="absolute -left-10 top-4 h-40 w-40 rounded-full bg-cyan-500/20 blur-3xl" />
          <div className="absolute right-0 top-1/2 h-32 w-32 rounded-full bg-emerald-500/15 blur-3xl" />
        </div>

        <div className="relative z-10 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-3">
            <Link href="/dashboard/collections" className="mt-0.5">
              <button className="p-2 rounded-lg hover:bg-white/10 text-gray-300 transition-colors">
                <ArrowLeft className="w-5 h-5" />
              </button>
            </Link>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold text-white">{collection.name}</h1>
                <Badge variant={statusConfig?.variant || "info"}>
                  <StatusIcon className={cn("w-3 h-3 mr-1", collection.status === "processing" && "animate-spin")} />
                  {statusConfig?.label}
                </Badge>
              </div>
              <p className="text-sm text-slate-300 mt-1">{collection.base_url}</p>
              <p className="text-xs text-slate-400 mt-1">Updated {new Date(collection.updated_at).toLocaleString()}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 w-full lg:w-auto">
            <Button
              variant={activeWorkspace === "learning" ? "primary" : "secondary"}
              onClick={() => setActiveWorkspace("learning")}
              className="flex-1 lg:flex-none"
              leftIcon={<Sparkles className="w-4 h-4" />}
            >
              Learning Path
            </Button>
            <Button
              variant={activeWorkspace === "quiz" ? "primary" : "secondary"}
              onClick={() => setActiveWorkspace("quiz")}
              className="flex-1 lg:flex-none"
              leftIcon={<Rocket className="w-4 h-4" />}
            >
              Quiz
            </Button>
            <Button
              variant="ghost"
              onClick={() => setShowDeleteModal(true)}
              className="text-rose-400 hover:bg-rose-500/10"
            >
              <Trash2 className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      <div className="min-h-[70vh]">
        <AnimatePresence mode="wait">
          {activeWorkspace === "learning" ? (
            <motion.div
              key="learning"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <LearningPathExperience collectionId={collection.id} compact />
            </motion.div>
          ) : (
            <motion.div
              key="quiz"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              <QuizExperience
                forcedCollectionId={collection.id}
                hideCollectionPicker
                title="Collection Quiz Arena"
                subtitle="Practice directly from this collection and get AI-guided remediation."
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <AnimatePresence>
        {isChatExpanded ? (
          <motion.div
            key="chat-panel"
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-5 right-5 z-50 w-[min(95vw,420px)] h-[min(72vh,620px)] rounded-2xl border border-cyan-500/30 bg-dark-900/95 backdrop-blur-xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-cyan-500/20 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-cyan-300" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">AI Mentor</p>
                  <p className="text-xs text-gray-400">Collection assistant</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="sm" onClick={() => setIsChatExpanded(false)}>
                  Back
                </Button>
                <button onClick={() => setIsChatExpanded(false)} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400">
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="h-[calc(100%-116px)] overflow-y-auto p-3 space-y-2">
              {chatMessages.length === 0 && !isChatLoading ? (
                <div className="text-center text-sm text-gray-400 py-8">Ask anything about this collection.</div>
              ) : (
                chatMessages.map((message) => (
                  <div
                    key={message.id}
                    className={cn(
                      "max-w-[90%] rounded-xl px-3 py-2 text-sm",
                      message.role === "user"
                        ? "ml-auto bg-cyan-500/20 text-cyan-100"
                        : "bg-dark-700/80 text-gray-100"
                    )}
                  >
                    <p className="whitespace-pre-wrap">{message.content}</p>
                  </div>
                ))
              )}
              {isChatLoading && (
                <div className="text-xs text-gray-400 flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin" /> Thinking...
                </div>
              )}
            </div>

            <div className="p-3 border-t border-dark-700 flex items-center gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendChat();
                  }
                }}
                placeholder="Ask about this collection..."
                className="flex-1 bg-dark-800 border border-dark-600 rounded-xl px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:outline-none focus:border-cyan-500/50"
              />
              <Button variant="primary" size="sm" onClick={handleSendChat} disabled={!chatInput.trim() || isChatLoading}>
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </motion.div>
        ) : (
          <motion.button
            key="chat-mini"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            onClick={() => setIsChatExpanded(true)}
            className="fixed bottom-5 right-5 z-50 rounded-2xl border border-cyan-500/30 bg-dark-900/95 px-4 py-3 shadow-2xl flex items-center gap-3 hover:bg-dark-800/95 transition-colors"
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <MessageSquare className="w-4 h-4 text-cyan-300" />
            </div>
            <div className="text-left">
              <p className="text-sm font-semibold text-white">AI Chat</p>
              <p className="text-xs text-gray-400">Open assistant</p>
            </div>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDeleteModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
          >
            <div
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowDeleteModal(false)}
            />
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="relative w-full max-w-md bg-dark-800 rounded-2xl border border-dark-600/50 p-6 shadow-2xl"
            >
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 rounded-xl bg-rose-500/10 flex items-center justify-center">
                  <Trash2 className="w-6 h-6 text-rose-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-white">Delete Collection</h3>
                  <p className="text-sm text-gray-400">This action cannot be undone</p>
                </div>
              </div>
              <p className="text-gray-300 mb-6">
                Delete <strong className="text-white">{collection.name}</strong> and all associated data?
              </p>
              <div className="flex gap-3">
                <Button variant="ghost" onClick={() => setShowDeleteModal(false)} className="flex-1">
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  onClick={handleDelete}
                  isLoading={isDeleting}
                  className="flex-1 bg-rose-500 hover:bg-rose-600"
                >
                  Delete
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
