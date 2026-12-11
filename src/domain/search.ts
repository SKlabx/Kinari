import type { Task } from './types';

/**
 * 検索用に文字をそろえる：全角英数を半角に（NFKC）、小文字に、カタカナをひらがなにする。
 * 「ｶｲｷﾞ」「カイギ」「かいぎ」をどれでも同じに扱うため
 */
export function normalizeForSearch(text: string): string {
  return text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) => String.fromCharCode(char.charCodeAt(0) - 0x60));
}

/** 入力を空白で区切った語（すべて含むものを探す） */
export function searchTerms(query: string): string[] {
  return normalizeForSearch(query)
    .split(/\s+/)
    .filter((term) => term !== '');
}

/** すべての語を含むか */
export function matchesTerms(text: string, terms: readonly string[]): boolean {
  const normalized = normalizeForSearch(text);
  return terms.every((term) => normalized.includes(term));
}

export interface TaskSearchHit {
  task: Task;
  /** メモの中で見つかったときの前後の文（タイトルだけで見つかったときは null） */
  snippet: string | null;
}

const SNIPPET_BEFORE = 12;
const SNIPPET_LENGTH = 48;

/** Markdown の記号を軽く落として 1 行にする */
function plainBody(body: string): string {
  return body
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/^\s*[-*+]\s+(\[[ xX]\]\s+)?/gm, '')
    .replace(/[*_`>]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function snippetOf(body: string, terms: readonly string[]): string | null {
  const plain = plainBody(body);
  const normalized = normalizeForSearch(plain);
  // NFKC で長さが変わる文字もあるので、見つからなければ先頭を出す
  const index = Math.min(
    ...terms.map((term) => normalized.indexOf(term)).filter((i) => i >= 0),
    Number.POSITIVE_INFINITY,
  );
  if (!Number.isFinite(index)) return null;
  const start = Math.max(0, index - SNIPPET_BEFORE);
  const text = plain.slice(start, start + SNIPPET_LENGTH);
  return `${start > 0 ? '…' : ''}${text}${start + SNIPPET_LENGTH < plain.length ? '…' : ''}`;
}

/**
 * タイトルとメモから探す。語はすべて含むもの（タイトルとメモにまたがってもよい）。
 * タイトルだけで見つかるものを先に、その中では更新の新しい順に並べる
 */
export function searchTasks(
  tasks: readonly Task[],
  query: string,
  limit = 20,
): TaskSearchHit[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  const hits: { hit: TaskSearchHit; titleOnly: boolean }[] = [];
  for (const task of tasks) {
    if (!matchesTerms(`${task.title}\n${task.body}`, terms)) continue;
    const titleOnly = matchesTerms(task.title, terms);
    hits.push({
      hit: { task, snippet: titleOnly ? null : snippetOf(task.body, terms) },
      titleOnly,
    });
  }
  return hits
    .sort(
      (a, b) =>
        Number(b.titleOnly) - Number(a.titleOnly) ||
        b.hit.task.updatedAt.localeCompare(a.hit.task.updatedAt),
    )
    .slice(0, limit)
    .map((entry) => entry.hit);
}
