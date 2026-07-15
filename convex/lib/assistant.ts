import process from "process";

const FALLBACK_ANSWER =
  "I couldn't find an answer in our knowledge base right now. Please leave your contact details and our team will follow up.";

async function callOpenAI(
  context: string,
  question: string,
): Promise<string | null> {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return null;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content: `You are a helpful customer support assistant. Answer ONLY using the knowledge base context below. If the context does not contain the answer, say you don't know.\n\n${context}`,
          },
          { role: "user", content: question },
        ],
        temperature: 0.3,
      }),
    });

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}

async function callGemini(
  context: string,
  question: string,
): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${key}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: `You are a helpful customer support assistant. Answer ONLY using the knowledge base context below. If the context does not contain the answer, say you don't know.\n\n${context}\n\nUser question: ${question}`,
                },
              ],
            },
          ],
        }),
      },
    );

    if (!response.ok) return null;
    const data = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
  } catch {
    return null;
  }
}

async function callGroq(
  context: string,
  question: string,
): Promise<string | null> {
  const key = process.env.GROQ_API_KEY;
  if (!key) return null;

  try {
    const response = await fetch(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "llama-3.3-70b-versatile",
          messages: [
            {
              role: "system",
              content: `You are a helpful customer support assistant. Answer ONLY using the knowledge base context below. If the context does not contain the answer, say you don't know.\n\n${context}`,
            },
            { role: "user", content: question },
          ],
          temperature: 0.3,
        }),
      },
    );

    if (!response.ok) return null;
    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    return data.choices?.[0]?.message?.content?.trim() ?? null;
  } catch {
    return null;
  }
}

export async function generateKnowledgeBaseAnswer(
  context: string,
  question: string,
): Promise<string> {
  const providers = [callOpenAI, callGemini, callGroq];

  for (const provider of providers) {
    const answer = await provider(context, question);
    if (answer) {
      return answer;
    }
  }

  return FALLBACK_ANSWER;
}

export { FALLBACK_ANSWER };
