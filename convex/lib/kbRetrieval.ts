/** Score and rank KB articles for a visitor question. */
export function rankArticles(
  articles: Array<{ title: string; content: string }>,
  question: string,
) {
  const normalized = question.trim().toLowerCase();
  const words = normalized.split(/\s+/).filter((w) => w.length > 2);

  return articles
    .map((article) => {
      const title = article.title.toLowerCase();
      const content = article.content.toLowerCase();
      let score = 0;

      if (title.includes(normalized)) score += 5;
      if (content.includes(normalized)) score += 3;

      for (const word of words) {
        if (title.includes(word)) score += 2;
        if (content.includes(word)) score += 1;
      }

      return { article, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function buildKbContext(
  articles: Array<{ title: string; content: string }>,
  question: string,
) {
  const ranked = rankArticles(articles, question);
  if (ranked.length === 0) {
    return null;
  }

  return ranked
    .slice(0, 3)
    .map(({ article }) => `## ${article.title}\n${article.content}`)
    .join("\n\n");
}
