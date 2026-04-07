"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  Loader2,
  Rocket,
  SlidersHorizontal,
  Sparkles,
  Target,
  Trophy,
  XCircle,
} from "lucide-react";
import { Badge, Button, Card, EmptyState, Progress } from "@/components/ui";
import { api } from "@/lib/api";
import { cn, extractDomain } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type {
  QuizAnswerPayload,
  QuizCollectionInfo,
  QuizOption,
  QuizQuestion,
  QuizScopeMode,
  QuizStartResponse,
  QuizSubmitResponse,
} from "@/types";
import toast from "react-hot-toast";

const QUESTION_COUNT_OPTIONS = [5, 6, 7, 8, 9, 10];
const OPTION_LABELS: QuizOption[] = ["A", "B", "C", "D"];
const DEFAULT_MIN_SEMANTIC_SCORE = 0.35;
const DEFAULT_MAX_QUESTIONS_PER_URL = 2;
const DEFAULT_MIN_DISTINCT_URLS = 2;

interface QuizExperienceProps {
  forcedCollectionId?: string;
  hideCollectionPicker?: boolean;
  title?: string;
  subtitle?: string;
}

export default function QuizExperience({
  forcedCollectionId,
  hideCollectionPicker = false,
  title = "Precision Learning Arena",
  subtitle = "Launch focused or broad quizzes, challenge mastery in real time, and get AI remediation tailored to weak areas.",
}: QuizExperienceProps) {
  const { user } = useAuthStore();
  const [collections, setCollections] = useState<QuizCollectionInfo[]>([]);
  const [isLoadingCollections, setIsLoadingCollections] = useState(false);
  const [selectedCollectionId, setSelectedCollectionId] = useState<string>(forcedCollectionId || "");
  const [questionCount, setQuestionCount] = useState<number>(5);
  const [scopeMode, setScopeMode] = useState<QuizScopeMode>("focused");
  const [focusQuery, setFocusQuery] = useState("");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);
  const [minSemanticScore, setMinSemanticScore] = useState(DEFAULT_MIN_SEMANTIC_SCORE);
  const [maxQuestionsPerUrl, setMaxQuestionsPerUrl] = useState(DEFAULT_MAX_QUESTIONS_PER_URL);
  const [minDistinctUrls, setMinDistinctUrls] = useState(DEFAULT_MIN_DISTINCT_URLS);
  const [useLlmClassifier, setUseLlmClassifier] = useState(true);
  const [startError, setStartError] = useState<string | null>(null);

  const [isStartingQuiz, setIsStartingQuiz] = useState(false);
  const [quizSession, setQuizSession] = useState<QuizStartResponse | null>(null);
  const [answers, setAnswers] = useState<Record<string, QuizOption>>({});
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<QuizSubmitResponse | null>(null);

  useEffect(() => {
    loadQuizCollections();
  }, [forcedCollectionId]);

  const loadQuizCollections = async () => {
    setIsLoadingCollections(true);
    try {
      const response = await api.getQuizCollections();
      setCollections(response.collections);
      if (forcedCollectionId) {
        setSelectedCollectionId(forcedCollectionId);
      } else if (!selectedCollectionId && response.collections.length > 0) {
        setSelectedCollectionId(response.collections[0].collection_id);
      }
    } catch (error) {
      toast.error((error as Error).message || "Failed to load quiz collections");
    } finally {
      setIsLoadingCollections(false);
    }
  };

  const currentQuestion: QuizQuestion | null =
    quizSession?.questions[currentQuestionIndex] || null;

  const answeredCount = useMemo(() => {
    if (!quizSession) return 0;
    return quizSession.questions.filter((q) => answers[q.id]).length;
  }, [quizSession, answers]);

  const handleStartQuiz = async () => {
    if (!selectedCollectionId) {
      toast.error("Please select a collection");
      return;
    }
    if (scopeMode === "focused" && !focusQuery.trim()) {
      toast.error("Focus query is required in focused mode");
      return;
    }

    setStartError(null);
    setIsStartingQuiz(true);
    try {
      const session = await api.startQuiz({
        collection_id: selectedCollectionId,
        question_count: questionCount,
        user_id: user?.id,
        scope_mode: scopeMode,
        focus_query: scopeMode === "focused" ? focusQuery.trim() : undefined,
        min_semantic_score: minSemanticScore,
        max_questions_per_url: maxQuestionsPerUrl,
        min_distinct_urls: minDistinctUrls,
        use_llm_classifier: scopeMode === "focused" ? useLlmClassifier : false,
      });
      setQuizSession(session);
      setAnswers({});
      setCurrentQuestionIndex(0);
      setResult(null);
      setStartError(null);
    } catch (error) {
      const message = (error as Error).message || "Failed to start quiz";
      setStartError(message);
      if (message.includes("Not enough filtered MCQ questions")) {
        toast.error("Filtered pool is too small. Try broader quiz filters.");
      } else {
        toast.error(message);
      }
    } finally {
      setIsStartingQuiz(false);
    }
  };

  const handleSelectOption = (questionId: string, option: QuizOption) => {
    setAnswers((prev) => ({ ...prev, [questionId]: option }));
  };

  const handleSubmitQuiz = async () => {
    if (!quizSession) return;
    if (answeredCount !== quizSession.total_questions) {
      toast.error("Please answer all questions before submitting");
      return;
    }

    const payload: QuizAnswerPayload[] = quizSession.questions.map((q) => ({
      question_id: q.id,
      selected_option: answers[q.id],
    }));

    setIsSubmitting(true);
    try {
      const submission = await api.submitQuiz(quizSession.quiz_session_id, {
        answers: payload,
      });
      setResult(submission);
    } catch (error) {
      toast.error((error as Error).message || "Failed to submit quiz");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForNewAttempt = () => {
    setQuizSession(null);
    setResult(null);
    setAnswers({});
    setCurrentQuestionIndex(0);
    setStartError(null);
  };

  return (
    <div className="relative overflow-hidden rounded-3xl border border-cyan-500/20 bg-[radial-gradient(circle_at_20%_20%,rgba(14,165,233,0.15),transparent_45%),radial-gradient(circle_at_80%_0%,rgba(16,185,129,0.12),transparent_35%),#070b17] p-4 sm:p-6 lg:p-8">
      <div className="pointer-events-none absolute inset-0 opacity-50">
        <div className="absolute -left-16 top-8 h-56 w-56 rounded-full bg-cyan-500/15 blur-3xl" />
        <div className="absolute right-0 top-1/2 h-48 w-48 rounded-full bg-emerald-500/10 blur-3xl" />
      </div>

      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="relative z-10 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3 py-1 text-xs font-semibold tracking-wide text-cyan-200">
              <Sparkles className="h-3.5 w-3.5" />
              FUTURE QUIZ LAB
            </div>
            <h1
              className="mt-3 text-3xl font-bold text-white sm:text-4xl"
              style={{ fontFamily: "'Space Grotesk', 'Avenir Next', sans-serif" }}
            >
              {title}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-300 sm:text-base">{subtitle}</p>
          </div>
          {(quizSession || result) && (
            <Button
              variant="secondary"
              onClick={resetForNewAttempt}
              leftIcon={<Rocket className="h-4 w-4" />}
              className="border border-cyan-500/30 bg-cyan-500/10 text-cyan-100 hover:bg-cyan-500/20"
            >
              New Attempt
            </Button>
          )}
        </div>

        {!quizSession && !result && (
          <Card className="border border-dark-600/60 bg-dark-900/60 p-5 sm:p-6">
            {isLoadingCollections ? (
              <div className="flex items-center justify-center py-16 text-slate-300">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Syncing quiz sources...
              </div>
            ) : collections.length === 0 && !forcedCollectionId ? (
              <EmptyState
                icon={Brain}
                title="No Quiz-Ready Collections"
                description="Collections with generated MCQ banks will appear here."
                action={
                  <Button variant="primary" onClick={loadQuizCollections}>
                    Refresh
                  </Button>
                }
              />
            ) : (
              <div className="space-y-6">
                {!hideCollectionPicker && (
                  <div className="space-y-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-cyan-200">Step 1: Collection</h2>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {collections.map((collection) => {
                        const isSelected = selectedCollectionId === collection.collection_id;
                        return (
                          <button
                            key={collection.collection_id}
                            onClick={() => setSelectedCollectionId(collection.collection_id)}
                            className={cn(
                              "rounded-2xl border p-4 text-left transition-all",
                              isSelected
                                ? "border-cyan-400/70 bg-cyan-500/15 shadow-[0_0_0_1px_rgba(34,211,238,0.2)]"
                                : "border-dark-600 bg-dark-800/50 hover:border-cyan-500/40"
                            )}
                          >
                            <p className="text-sm font-semibold text-white">{collection.name}</p>
                            <p className="mt-1 text-xs text-slate-400">{extractDomain(collection.url)}</p>
                            <div className="mt-3">
                              <Badge variant="info">{collection.available_questions} MCQs available</Badge>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                  <div className="space-y-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-cyan-200">
                      {hideCollectionPicker ? "Step 1: Question Count" : "Step 2: Question Count"}
                    </h2>
                    <div className="flex flex-wrap gap-2">
                      {QUESTION_COUNT_OPTIONS.map((count) => (
                        <Button
                          key={count}
                          variant={questionCount === count ? "primary" : "secondary"}
                          size="sm"
                          onClick={() => setQuestionCount(count)}
                          className={cn(questionCount === count && "shadow-lg shadow-cyan-500/30")}
                        >
                          {count}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h2 className="text-sm font-semibold uppercase tracking-wide text-cyan-200">
                      {hideCollectionPicker ? "Step 2: Scope" : "Step 3: Scope"}
                    </h2>
                    <div className="flex gap-2">
                      <Button
                        variant={scopeMode === "focused" ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setScopeMode("focused")}
                      >
                        Focused
                      </Button>
                      <Button
                        variant={scopeMode === "broad" ? "primary" : "secondary"}
                        size="sm"
                        onClick={() => setScopeMode("broad")}
                      >
                        Broad
                      </Button>
                    </div>
                    <p className="text-xs text-slate-400">
                      Focused narrows by semantic relevance. Broad samples across diverse sources.
                    </p>
                  </div>
                </div>

                {scopeMode === "focused" && (
                  <div className="grid grid-cols-1 gap-4 rounded-2xl border border-cyan-500/20 bg-cyan-500/5 p-4 lg:grid-cols-[1fr_auto] lg:items-end">
                    <div>
                      <label className="mb-2 block text-sm font-medium text-cyan-100">Focus Query</label>
                      <input
                        type="text"
                        value={focusQuery}
                        onChange={(e) => setFocusQuery(e.target.value)}
                        placeholder="Enter a topic, person, or concept"
                        className="w-full rounded-xl border border-dark-500 bg-dark-900/70 px-4 py-2.5 text-sm text-white placeholder:text-slate-500 focus:border-cyan-400/60 focus:outline-none"
                      />
                    </div>
                    <label className="flex items-center justify-between gap-3 rounded-xl border border-dark-600 bg-dark-800/60 px-3 py-2.5">
                      <span className="text-sm text-slate-300">LLM core-topic filter</span>
                      <button
                        type="button"
                        onClick={() => setUseLlmClassifier((prev) => !prev)}
                        className={cn(
                          "relative h-6 w-12 rounded-full transition-colors",
                          useLlmClassifier ? "bg-cyan-500/70" : "bg-dark-600"
                        )}
                      >
                        <span
                          className={cn(
                            "absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all",
                            useLlmClassifier ? "left-6" : "left-0.5"
                          )}
                        />
                      </button>
                    </label>
                  </div>
                )}

                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => setShowAdvancedFilters((prev) => !prev)}
                    className="flex items-center gap-2 text-sm text-cyan-200 hover:text-cyan-100"
                  >
                    <SlidersHorizontal className="h-4 w-4" />
                    Advanced Filters {showAdvancedFilters ? "(hide)" : "(show)"}
                  </button>

                  {showAdvancedFilters && (
                    <div className="space-y-4 rounded-2xl border border-dark-600 bg-dark-800/50 p-4">
                      <div>
                        <div className="mb-2 flex items-center justify-between">
                          <label className="text-sm text-slate-300">Min semantic score</label>
                          <span className="text-xs font-semibold text-cyan-300">{minSemanticScore.toFixed(2)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.05}
                          value={minSemanticScore}
                          onChange={(e) => setMinSemanticScore(Number(e.target.value))}
                          className="w-full"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="text-sm text-slate-300">Max questions per URL</label>
                          <input
                            type="number"
                            min={1}
                            value={maxQuestionsPerUrl}
                            onChange={(e) =>
                              setMaxQuestionsPerUrl(Math.max(1, Number(e.target.value) || 1))
                            }
                            className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-900/70 px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="text-sm text-slate-300">Min distinct URLs</label>
                          <input
                            type="number"
                            min={1}
                            value={minDistinctUrls}
                            onChange={(e) =>
                              setMinDistinctUrls(Math.max(1, Number(e.target.value) || 1))
                            }
                            className="mt-1 w-full rounded-xl border border-dark-600 bg-dark-900/70 px-3 py-2 text-sm text-white focus:border-cyan-400/60 focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {startError && (
                  <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                    <p className="text-sm font-medium text-amber-200">{startError}</p>
                    {startError.includes("Not enough filtered MCQ questions") && (
                      <div className="mt-3 flex flex-wrap gap-2 text-xs">
                        <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-amber-100">
                          Lower semantic score
                        </span>
                        <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-amber-100">
                          Increase max questions/url
                        </span>
                        <span className="rounded-full border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-amber-100">
                          Switch to broad mode
                        </span>
                      </div>
                    )}
                  </div>
                )}

                <div className="pt-1">
                  <Button
                    variant="primary"
                    onClick={handleStartQuiz}
                    isLoading={isStartingQuiz}
                    leftIcon={<Target className="h-4 w-4" />}
                    className="min-w-[160px] shadow-lg shadow-cyan-500/30"
                  >
                    Start Quiz
                  </Button>
                </div>
              </div>
            )}
          </Card>
        )}

        {quizSession && !result && currentQuestion && (
          <div className="space-y-4">
            <Card className="border border-dark-600/60 bg-dark-900/60 p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="info">Question {currentQuestionIndex + 1} / {quizSession.total_questions}</Badge>
                  <Badge variant="default">Answered {answeredCount} / {quizSession.total_questions}</Badge>
                </div>
                <div className="w-full sm:w-64">
                  <Progress value={answeredCount} max={quizSession.total_questions} size="sm" />
                </div>
              </div>
            </Card>

            <Card className="border border-cyan-500/20 bg-dark-900/70 p-6">
              <h2
                className="text-xl font-semibold leading-relaxed text-white"
                style={{ fontFamily: "'Space Grotesk', 'Avenir Next', sans-serif" }}
              >
                {currentQuestion.question}
              </h2>

              <div className="mt-5 grid grid-cols-1 gap-3">
                {OPTION_LABELS.map((option) => {
                  const optionText = currentQuestion.options[option];
                  const isSelected = answers[currentQuestion.id] === option;
                  return (
                    <button
                      key={option}
                      onClick={() => handleSelectOption(currentQuestion.id, option)}
                      className={cn(
                        "group rounded-2xl border p-3 text-left transition-all",
                        isSelected
                          ? "border-cyan-400/70 bg-cyan-500/15 shadow-[0_0_0_1px_rgba(34,211,238,0.2)]"
                          : "border-dark-600 bg-dark-800/50 hover:border-cyan-500/40"
                      )}
                    >
                      <span className="text-xs font-semibold tracking-wide text-cyan-300">{option}</span>
                      <span className="ml-2 text-sm text-slate-200">{optionText}</span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setCurrentQuestionIndex((prev) => Math.max(0, prev - 1))}
                    disabled={currentQuestionIndex === 0}
                    leftIcon={<ChevronLeft className="h-4 w-4" />}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setCurrentQuestionIndex((prev) =>
                        Math.min(quizSession.total_questions - 1, prev + 1)
                      )
                    }
                    disabled={currentQuestionIndex === quizSession.total_questions - 1}
                    rightIcon={<ChevronRight className="h-4 w-4" />}
                  >
                    Next
                  </Button>
                </div>

                <Button
                  variant="primary"
                  onClick={handleSubmitQuiz}
                  isLoading={isSubmitting}
                  disabled={answeredCount !== quizSession.total_questions}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  className="shadow-lg shadow-cyan-500/30"
                >
                  Submit Quiz
                </Button>
              </div>
            </Card>
          </div>
        )}

        {result && (
          <div className="space-y-4">
            <Card className="border border-emerald-500/25 bg-dark-900/70 p-6">
              <div className="mb-4 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-500/20">
                  <Trophy className="h-6 w-6 text-emerald-400" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Quiz Result</h2>
                  <p className="text-xs text-slate-400">Session: {result.quiz_session_id}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-dark-700 bg-dark-800/60 p-4">
                  <p className="text-xs text-slate-400">Score</p>
                  <p className="text-2xl font-bold text-white">{result.score} / {result.total_questions}</p>
                </div>
                <div className="rounded-xl border border-dark-700 bg-dark-800/60 p-4">
                  <p className="text-xs text-slate-400">Percentage</p>
                  <p className="text-2xl font-bold text-cyan-300">{result.percentage.toFixed(1)}%</p>
                </div>
                <div className="rounded-xl border border-dark-700 bg-dark-800/60 p-4">
                  <p className="text-xs text-slate-400">Wrong Answers</p>
                  <p className="text-2xl font-bold text-rose-400">{result.wrong_answers.length}</p>
                </div>
              </div>
            </Card>

            <Card className="border border-cyan-500/25 bg-dark-900/70 p-6">
              <div className="mb-3 flex items-center gap-2">
                <Lightbulb className="h-5 w-5 text-amber-400" />
                <h3 className="text-lg font-semibold text-white">AI Remediation Plan</h3>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-200">
                {result.llm_suggestions || "No suggestions returned yet."}
              </p>
            </Card>

            <Card className="border border-dark-600/60 bg-dark-900/70 p-6">
              <h3 className="mb-4 text-lg font-semibold text-white">Wrong Answers Review</h3>
              {result.wrong_answers.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="text-sm">Perfect score. No wrong answers to review.</span>
                </div>
              ) : (
                <div className="space-y-4">
                  {result.wrong_answers.map((wrong, idx) => (
                    <div
                      key={`${wrong.question_id}-${idx}`}
                      className="rounded-2xl border border-dark-700 bg-dark-800/50 p-4"
                    >
                      <p className="text-sm font-medium text-white">{wrong.question}</p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Badge variant="error">
                          <XCircle className="mr-1 inline h-3 w-3" />
                          Your answer: {wrong.selected_option}
                        </Badge>
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 inline h-3 w-3" />
                          Correct: {wrong.correct_option}
                        </Badge>
                      </div>
                      <p className="mt-3 text-sm text-slate-300">{wrong.explanation}</p>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        )}
      </motion.div>
    </div>
  );
}
