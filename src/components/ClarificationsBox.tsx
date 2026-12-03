import { useEffect, useRef, useState, type ComponentProps } from "react";
import { HelpCircle, Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { askClarifications } from "@/lib/clarify.functions";
import { resolvePhotos } from "@/lib/photo-store";
import { selectAiPhotos, requireLoadedAiPhotos } from "@/lib/ai-photos";
import { aiFailureMessage, OFFLINE_AI_MESSAGE } from "@/lib/use-online-status";
import { clarifyFingerprint, mergeClarifications } from "@/lib/draft-merge";
import { cn } from "@/lib/utils";
import type { Clarification, Project } from "@/lib/types";

const uid = () => crypto.randomUUID();

type DialogMode = "question" | "answer" | "edit-question";

/** Grows with its content so the dialog, rather than a cramped textarea, scrolls. */
function ExpandingTextarea({ value, className, ...props }: ComponentProps<typeof Textarea>) {
  const ref = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const textarea = ref.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  return (
    <Textarea
      {...props}
      ref={ref}
      value={value}
      className={cn("min-h-44 resize-none overflow-hidden text-base leading-6", className)}
    />
  );
}

export function ClarificationsBox({
  project,
  update,
  online,
}: {
  project: Project;
  update: (patch: (prev: Project) => Partial<Project>) => void;
  online: boolean;
}) {
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dialogMode, setDialogMode] = useState<DialogMode>("question");
  const [answerDraft, setAnswerDraft] = useState("");
  const [questionDraft, setQuestionDraft] = useState("");
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const list = project.clarifications ?? [];
  const selected = list.find((c) => c.id === selectedId) ?? null;

  const setOne = (id: string, patch: Partial<Clarification>) =>
    update((prev) => {
      const fp = clarifyFingerprint(prev);
      return {
        clarifications: (prev.clarifications ?? []).map((c) =>
          c.id === id ? { ...c, ...patch, askedFor: fp } : c,
        ),
      };
    });

  const check = async () => {
    if (!online) {
      toast.error(OFFLINE_AI_MESSAGE);
      return;
    }
    setBusy(true);
    try {
      const fp = clarifyFingerprint(project);
      const { questions } = await askClarifications({
        data: {
          photos: requireLoadedAiPhotos(await resolvePhotos(selectAiPhotos(project.photos))),
          notes: project.jobNotes ?? "",
          scope: project.scope,
          materials: project.materials.map((m) => ({
            name: m.name,
            qty: Number(m.qty) || 0,
            price: Number(m.price) || 0,
            owner: m.ai ? ("ai" as const) : ("contractor" as const),
            excluded: !!m.excluded,
          })),
          resolved: list
            .filter((c) => c.status === "answered" || c.status === "skipped")
            .map((c) => ({
              q: c.question,
              a: c.status === "skipped" ? "(skipped)" : (c.answer ?? ""),
              changedSince: c.askedFor !== fp,
            })),
        },
      });
      // Applied to the latest job state; a failure above leaves everything unchanged.
      update((prev) => ({
        clarifications: mergeClarifications(
          prev.clarifications ?? [],
          questions,
          clarifyFingerprint(prev),
          uid,
        ),
      }));
      setChecked(true);
    } catch (e) {
      toast.error(aiFailureMessage(e, "Couldn't check for questions"));
    } finally {
      setBusy(false);
    }
  };

  const openQuestion = (clarification: Clarification, trigger: HTMLButtonElement) => {
    triggerRef.current = trigger;
    setSelectedId(clarification.id);
    setDialogMode("question");
    setAnswerDraft(clarification.answer ?? "");
    setQuestionDraft(clarification.question);
  };

  const closeDialog = () => {
    setSelectedId(null);
    setDialogMode("question");
    // This controlled dialog has no DialogTrigger, so restore keyboard focus explicitly.
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  const startAnswer = () => {
    if (!selected) return;
    setAnswerDraft(selected.answer ?? "");
    setDialogMode("answer");
  };

  const startQuestionEdit = () => {
    if (!selected) return;
    setQuestionDraft(selected.question);
    setDialogMode("edit-question");
  };

  const submitAnswer = () => {
    if (!selected) return;
    setOne(selected.id, {
      answer: answerDraft,
      status: answerDraft.trim() ? "answered" : "open",
    });
    closeDialog();
  };

  const submitQuestion = () => {
    if (!selected) return;
    setOne(selected.id, { question: questionDraft });
    setDialogMode("question");
  };

  const open = list.filter((c) => c.status !== "answered" && c.status !== "skipped");

  return (
    <div className="mt-3 rounded-lg border border-dashed border-ai/50 bg-secondary/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 text-sm font-semibold text-primary">
          <HelpCircle className="size-4 text-ai" /> AI Clarification Questions
        </p>
        <Button variant="secondary" size="sm" onClick={check} disabled={busy || !online}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {busy ? "Checking…" : "Check for questions"}
        </Button>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        Optional. AI questions are suggestions, not job facts. Your answers are used when you draft.
      </p>

      {checked && !open.length && !busy ? (
        <p className="mt-2 text-sm font-medium text-primary">No open questions — ready to draft.</p>
      ) : null}

      {list.length ? (
        <ul className="mt-3 space-y-3">
          {list.map((c, index) => (
            <li key={c.id} className="rounded-md border border-border bg-card p-2.5">
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  aria-label={`Open AI clarification question ${index + 1}`}
                  onClick={(event) => openQuestion(c, event.currentTarget)}
                  className="min-w-0 flex-1 rounded-md px-1 py-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="inline-block rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-secondary-foreground">
                    AI question
                  </span>
                  <span className="mt-2 line-clamp-2 whitespace-pre-wrap break-words text-sm font-medium leading-6 text-foreground [overflow-wrap:anywhere]">
                    {c.question || "Untitled question"}
                  </span>
                  <span className="mt-1 block text-xs font-medium text-primary">
                    View question and answer
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-10 shrink-0 text-muted-foreground"
                  aria-label={`Delete AI clarification question ${index + 1}`}
                  onClick={() =>
                    update((prev) => ({
                      clarifications: (prev.clarifications ?? []).filter((x) => x.id !== c.id),
                    }))
                  }
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  variant={c.status === "unsure" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setOne(c.id, { status: "unsure", answer: "" })}
                >
                  Not sure
                </Button>
                <Button
                  variant={c.status === "skipped" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setOne(c.id, { status: "skipped", answer: "" })}
                >
                  Skip
                </Button>
                <span className="text-xs text-muted-foreground">
                  {c.status === "answered"
                    ? "Answered"
                    : c.status === "unsure"
                      ? "Not sure — may be asked again"
                      : c.status === "skipped"
                        ? "Skipped"
                        : "Open"}
                </span>
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      <Dialog open={!!selected} onOpenChange={(isOpen) => !isOpen && closeDialog()}>
        <DialogContent className="max-h-[calc(100dvh-1rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[calc(100%-1rem)] gap-5 overflow-y-auto rounded-xl p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:w-full sm:p-6">
          {selected ? (
            <>
              <DialogHeader className="pr-7 text-left">
                <DialogTitle>
                  {dialogMode === "answer"
                    ? "Answer AI question"
                    : dialogMode === "edit-question"
                      ? "Edit AI question"
                      : "AI clarification question"}
                </DialogTitle>
                <DialogDescription>
                  This is an AI suggestion, not a job fact. Your answer is used when you draft.
                </DialogDescription>
              </DialogHeader>

              {dialogMode === "question" ? (
                <Button autoFocus className="min-h-11 w-full sm:self-end" onClick={startAnswer}>
                  {selected.answer ? "Edit answer" : "Answer question"}
                </Button>
              ) : null}

              {dialogMode === "edit-question" ? (
                <div className="space-y-2">
                  <Label htmlFor="clarification-question-edit">Full question</Label>
                  <ExpandingTextarea
                    id="clarification-question-edit"
                    aria-label="Full question"
                    value={questionDraft}
                    onChange={(event) => setQuestionDraft(event.target.value)}
                    rows={3}
                    autoFocus
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Full question
                  </p>
                  <p className="whitespace-pre-wrap break-words text-base leading-7 text-foreground [overflow-wrap:anywhere]">
                    {selected.question}
                  </p>
                </div>
              )}

              {dialogMode === "question" && selected.answer ? (
                <div className="space-y-2 rounded-md bg-secondary/60 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Your answer
                  </p>
                  <p className="whitespace-pre-wrap break-words text-sm leading-6 text-foreground [overflow-wrap:anywhere]">
                    {selected.answer}
                  </p>
                </div>
              ) : null}

              {dialogMode === "answer" ? (
                <div className="space-y-2">
                  <Label htmlFor="clarification-answer">Your answer</Label>
                  <ExpandingTextarea
                    id="clarification-answer"
                    value={answerDraft}
                    onChange={(event) => setAnswerDraft(event.target.value)}
                    placeholder="Type your answer"
                    rows={5}
                    autoFocus
                  />
                </div>
              ) : null}

              {dialogMode === "question" ? (
                <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end sm:space-x-0">
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={startQuestionEdit}
                  >
                    Edit question
                  </Button>
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={closeDialog}
                  >
                    Close
                  </Button>
                </DialogFooter>
              ) : dialogMode === "answer" ? (
                <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end sm:space-x-0">
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={() => setDialogMode("question")}
                  >
                    Cancel
                  </Button>
                  <Button className="min-h-11 w-full sm:w-auto" onClick={submitAnswer}>
                    Submit answer
                  </Button>
                </DialogFooter>
              ) : (
                <DialogFooter className="flex-col gap-2 sm:flex-row sm:justify-end sm:space-x-0">
                  <Button
                    variant="outline"
                    className="min-h-11 w-full sm:w-auto"
                    onClick={() => setDialogMode("question")}
                  >
                    Cancel
                  </Button>
                  <Button className="min-h-11 w-full sm:w-auto" onClick={submitQuestion}>
                    Save question
                  </Button>
                </DialogFooter>
              )}
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Answers sent with a draft as contractor context. */
export const draftAnswers = (p: Project) =>
  (p.clarifications ?? [])
    .filter((c) => c.status === "answered" || c.status === "unsure")
    .map((c) => ({ q: c.question, a: c.status === "unsure" ? "Not sure" : (c.answer ?? "") }));
