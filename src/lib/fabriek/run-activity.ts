export type Source = { url: string; domain: string; title: string };
type SearchStep = { label: string; queries: string[]; links: Source[] };
type Reply = {
  question: string;
  answer: string;
  values?: string[];
  note?: string;
};
export type Question = {
  title: string;
  options: string[];
  multiple?: boolean;
  reply?: Reply;
};
export type RichEntry =
  | { kind: "searches"; searches: SearchStep[] }
  | { kind: "questions"; questions: Question[] }
  | { kind: "answers"; answers: Reply[]; linked?: boolean };

// Copy each question before pairing it with the most recent matching reply.
export function withReplies(entries: RichEntry[]): RichEntry[] {
  const pending = new Map<string, Question>();
  return entries.map((item) => {
    if (item.kind === "questions") {
      return {
        ...item,
        questions: item.questions.map((q) => {
          const copy = { ...q };
          pending.set(q.title, copy);
          return copy;
        }),
      };
    }
    if (item.kind === "answers") {
      const linked = item.answers.every((r) => pending.has(r.question));
      for (const reply of item.answers) {
        const question = pending.get(reply.question);
        if (question) question.reply = reply;
        pending.delete(reply.question);
      }
      return { ...item, linked };
    }
    return item;
  });
}
