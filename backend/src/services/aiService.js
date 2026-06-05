/**
 * aiService — turns the quantitative analysis into a short, plain-English
 * insight using GPT-4o. Entirely optional: if there's no API key or the call
 * fails, we fall back to a deterministic template so the app never breaks.
 */

import OpenAI from 'openai';

const KEY = process.env.OPENAI_API_KEY;
const client = KEY ? new OpenAI({ apiKey: KEY }) : null;

function fallbackInsight(analysis) {
  const top = analysis.signals.filter((s) => s.contribution !== 'low').slice(0, 2);
  if (analysis.score <= 25) {
    return 'Your commit patterns look sustainable. Nothing here suggests elevated burnout risk — keep the boundaries you have.';
  }
  const drivers = top.map((s) => s.label.toLowerCase()).join(' and ');
  const dir =
    analysis.trend === 'worsening'
      ? 'and the trend is pointing the wrong way'
      : analysis.trend === 'improving'
      ? 'though the recent trend is improving'
      : 'and the trend is roughly flat';
  return `Your risk score is ${analysis.score} (${analysis.status}). The biggest contributors are ${drivers || 'a mix of signals'}, ${dir}. Treat this as a nudge to check your pace, not a diagnosis.`;
}

export async function generateInsight(analysis) {
  if (!client) return { insight: fallbackInsight(analysis), aiGenerated: false };

  const topSignals = analysis.signals
    .slice(0, 5)
    .map((s) => `- ${s.label}: ${s.score}/100 (${s.contribution}) — ${s.detail}`)
    .join('\n');

  const prompt = `You are a calm, supportive engineering coach. A developer's GitHub history over 90 days was analyzed for burnout signals.

Overall risk score: ${analysis.score}/100 (${analysis.status})
Trend: ${analysis.trend}
Total commits: ${analysis.totalCommits}

Top signals:
${topSignals}

Write a 2–3 sentence insight in plain English. Be specific about which patterns stand out and what they imply about working rhythm. Do not diagnose. Do not be preachy. No bullet points. Speak directly to the developer ("you").`;

  try {
    const res = await client.chat.completions.create({
      model: 'gpt-4o',
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7,
      max_tokens: 180,
    });
    const text = res.choices?.[0]?.message?.content?.trim();
    return { insight: text || fallbackInsight(analysis), aiGenerated: Boolean(text) };
  } catch (err) {
    console.warn('[ai] insight generation failed:', err.message);
    return { insight: fallbackInsight(analysis), aiGenerated: false };
  }
}
