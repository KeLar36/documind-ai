import { qdrantClient, QDRANT_COLLECTION } from "../../config/qdrant";
import { generateEmbedding } from "../../shared/utils/embeddings";

export interface RetrievedSource {
  documentId: string;
  title: string;
  chunkIndex: number;
  text: string;
  score: number;
}

const STOP_WORDS = new Set([
  "знайди",
  "покажи",
  "розкажи",
  "проаналізуй",
  "який",
  "яка",
  "які",
  "яких",
  "даному",
  "цьому",
  "документ",
  "документа",
  "документі",
  "документах",
  "збірник",
  "збірнику",
  "журнал",
  "журналі",
  "файлі",
  "тези",
  "статті",
  "публікації",
  "роботи",
  "скільки",
  "всього",
  "цілому",
  "загалом",
  "про",
  "для",
  "що",
  "як",
  "де",
  "коли",
  "та",
  "і",
  "в",
  "у",
  "на",
  "з",
  "із",
  "до",
  "по",
  "від",
  "там",
  "їх",
  "find",
  "show",
  "what",
  "where",
  "how",
  "many",
  "document",
  "the",
  "and",
  "for",
]);

const QUERY_ALIASES: Record<string, string[]> = {
  ужну: ["Ужгородський", "Uzhhorod"],
  ужу: ["Ужгородський", "Uzhhorod"],
  кну: ["Шевченка", "Київський"],
  кпі: ["Сікорського", "Політехнічний"],
  лну: ["Франка", "Львівський"],
  нубіп: ["біоресурсів", "природокористування"],
};

const META_QUERY_PATTERN =
  /(скільки|кількість|всього|загалом|зміст|перелік|список\s+усіх|розділ|сторінок|авторів|тез\s+у|публікацій\s+у|how\s+many|total|contents|overview)/iu;

function isMetaOverviewQuery(query: string): boolean {
  return META_QUERY_PATTERN.test(query);
}

function extractSearchTerms(query: string): string[] {
  const words = query
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w.toLowerCase()));

  const variants = new Set<string>();

  for (const word of words) {
    const lower = word.toLowerCase();

    if (QUERY_ALIASES[lower]) {
      for (const alias of QUERY_ALIASES[lower]) {
        variants.add(alias);
      }
    }

    if (word.length >= 4) {
      variants.add(word);
    }

    if (word.length >= 5) {
      const stem = word.replace(
        /(ові|еві|ою|ею|ів|их|ій|ах|ях|а|я|у|ю|о|е|і|и|ь)$/iu,
        "",
      );
      if (stem.length >= 4) {
        variants.add(stem);
        variants.add(`${stem}ь`);
      }
    }
  }

  return Array.from(variants).slice(0, 12);
}

function mapPayloadToSource(
  payload: Record<string, unknown> | null | undefined,
  score: number,
): RetrievedSource {
  const safe = payload ?? {};
  return {
    documentId: String(safe.documentId ?? ""),
    title: String(safe.title ?? "Невідомий документ"),
    chunkIndex: Number(safe.chunkIndex ?? 0),
    text: String(safe.text ?? ""),
    score: Number(score.toFixed(3)),
  };
}

async function fetchFrontMatterChunks(
  workspaceId: string,
  maxChunkIndex = 14,
): Promise<RetrievedSource[]> {
  const res = await qdrantClient.scroll(QDRANT_COLLECTION, {
    limit: 30,
    with_payload: true,
    with_vector: false,
    filter: {
      must: [
        { key: "workspaceId", match: { value: workspaceId } },
        {
          key: "chunkIndex",
          range: { gte: 0, lte: maxChunkIndex },
        },
      ],
    },
  });

  return res.points
    .map((pt) =>
      mapPayloadToSource(pt.payload as Record<string, unknown>, 0.92),
    )
    .sort((a, b) => a.chunkIndex - b.chunkIndex);
}

async function fetchNeighborChunks(
  workspaceId: string,
  hits: RetrievedSource[],
  offsets = [1, 2],
): Promise<RetrievedSource[]> {
  const contentHits = hits.filter((h) => h.chunkIndex >= 15);
  const targetHits = contentHits.length > 0 ? contentHits : hits;

  if (targetHits.length === 0) return [];

  const neighborFilters = targetHits.flatMap((hit) =>
    offsets.map((offset) => ({
      must: [
        { key: "workspaceId", match: { value: workspaceId } },
        { key: "documentId", match: { value: hit.documentId } },
        { key: "chunkIndex", match: { value: hit.chunkIndex + offset } },
      ],
    })),
  );

  const res = await qdrantClient.scroll(QDRANT_COLLECTION, {
    limit: neighborFilters.length,
    with_payload: true,
    with_vector: false,
    filter: {
      should: neighborFilters,
    },
  });

  return res.points
    .map((pt) => mapPayloadToSource(pt.payload as Record<string, unknown>, 0.9))
    .sort((a, b) => a.chunkIndex - b.chunkIndex);
}

export async function retrieveWorkspaceContext(
  workspaceId: string,
  query: string,
  limit = 12,
  recentUserQueries: string[] = [],
): Promise<RetrievedSource[]> {
  let keywords = extractSearchTerms(query);
  let effectiveSemanticQuery = query;

  // Edge case: уточнювальне питання з займенниками («а скільки їх там?», «розпиши детальніше»)
  if (keywords.length === 0 && recentUserQueries.length > 0) {
    const previousQuery = recentUserQueries[recentUserQueries.length - 1];
    keywords = extractSearchTerms(previousQuery);
    effectiveSemanticQuery = `${previousQuery}. ${query}`;
  }

  const metaQuery = isMetaOverviewQuery(query);

  const frontMatterPromise = metaQuery
    ? fetchFrontMatterChunks(workspaceId, 14)
    : Promise.resolve([]);

  const keywordSearchPromise =
    keywords.length > 0
      ? qdrantClient.scroll(QDRANT_COLLECTION, {
          limit: 20,
          with_payload: true,
          with_vector: false,
          filter: {
            must: [{ key: "workspaceId", match: { value: workspaceId } }],
            should: keywords.map((word) => ({
              key: "text",
              match: { text: word },
            })),
          },
        })
      : Promise.resolve({ points: [] });

  const semanticSearchPromise = (async () => {
    const queryVector = await generateEmbedding(effectiveSemanticQuery);
    return qdrantClient.query(QDRANT_COLLECTION, {
      query: queryVector,
      limit: 6,
      score_threshold: 0.3,
      filter: {
        must: [{ key: "workspaceId", match: { value: workspaceId } }],
      },
      with_payload: true,
    });
  })();

  const [frontMatterHits, keywordRes, semanticRes] = await Promise.all([
    frontMatterPromise,
    keywordSearchPromise,
    semanticSearchPromise,
  ]);

  const keywordHits = keywordRes.points
    .map((hit) =>
      mapPayloadToSource(hit.payload as Record<string, unknown>, 0.95),
    )
    .sort((a, b) => a.chunkIndex - b.chunkIndex);

  const contentKeywordHits = keywordHits.filter((h) => h.chunkIndex >= 15);
  const neighborOffsets =
    !metaQuery &&
    contentKeywordHits.length > 0 &&
    contentKeywordHits.length <= 2
      ? [1, 2]
      : [];

  const neighborHits =
    neighborOffsets.length > 0
      ? await fetchNeighborChunks(workspaceId, keywordHits, neighborOffsets)
      : [];

  const merged = new Map<string, RetrievedSource>();

  for (const source of [...frontMatterHits, ...keywordHits, ...neighborHits]) {
    const key = `${source.documentId}:${source.chunkIndex}`;
    if (!merged.has(key)) {
      merged.set(key, source);
    }
  }

  for (const hit of semanticRes.points) {
    const source = mapPayloadToSource(
      hit.payload as Record<string, unknown>,
      hit.score,
    );
    const key = `${source.documentId}:${source.chunkIndex}`;
    if (!merged.has(key)) {
      merged.set(key, source);
    }
  }

  const result: RetrievedSource[] = [];
  let totalChars = 0;
  const MAX_CONTEXT_CHARS = 12000;

  for (const item of Array.from(merged.values()).slice(0, limit)) {
    if (
      totalChars + item.text.length > MAX_CONTEXT_CHARS &&
      result.length > 0
    ) {
      break;
    }
    result.push(item);
    totalChars += item.text.length;
  }

  return result;
}

export function buildSystemPrompt(sources: RetrievedSource[]): string {
  if (sources.length === 0) {
    return [
      "Ти - AI-асистент системи Documind AI.",
      "У базі знань цього воркспейсу не знайдено релевантних матеріалів для відповіді на запит.",
      "Чесно повідом користувача, що в завантажених документах немає інформації з цього питання, і не вигадуй факти.",
      "Відповідай мовою запиту користувача.",
    ].join("\n");
  }

  const formattedContext = sources
    .map((s) => `Файл: "${s.title}"\n${s.text}`)
    .join("\n\n---\n\n");

  return [
    "Ти - точний аналітичний AI-асистент системи Documind AI.",
    "Твоє завдання — відповідати на запитання користувача ВИКЛЮЧНО на основі наданих нижче матеріалів документа.",
    "",
    "Суворі правила:",
    "1. Використовуй лише факти з блоку КОНТЕКСТ. Якщо у завантажених документах немає інформації з цього питання — прямо скажи «У завантажених документах немає інформації про це», не додумуй.",
    "2. У наукових збірниках запит про «тези» або «статтю» автора означає зміст самої наукової публікації (доповіді) цього автора — перекажи її ключові ідеї, методи та результати.",
    "3. Якщо надано зміст або титульні сторінки збірника з нумерацією публікацій, можеш підрахувати або назвати загальну кількість статей за нумерацією змісту.",
    "4. НІКОЛИ не вживай у відповіді слова «фрагмент», «чанк», «уривок», номери чанків або технічні посилання на кшталт [Джерело 1] чи (#258) — пиши природно, як аналіз цілісного документа.",
    "5. Оформлюй відповідь чистим Markdown (списки, жирний текст, Markdown-таблиці без сирих HTML-тегів на кшталт <br>).",
    "6. Пиши лаконічно, без дублювання однакових пунктів, і тією самою мовою, якою поставлено запитання.",
    "",
    "=== КОНТЕКСТ ===",
    formattedContext,
  ].join("\n");
}
