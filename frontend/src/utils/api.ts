/**
 * api.ts — Anthropic Claude chat integration for the AI Mood Assistant.
 *
 * All music/auth/history network calls live in musicApi.ts, which talks
 * to our own backend. This file is intentionally narrow: it only wraps
 * the Anthropic Messages API for the chat feature.
 */

export async function askAnthropicChat(message: string, currentEmotion: string): Promise<string> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 600,
      system: `You are EmotionTunes AI, a friendly music assistant. The user's current detected emotion is "${currentEmotion}". Give warm, specific music recommendations that match their emotional state. Keep replies to 2–3 sentences with relevant emojis. Never mention you are an AI or Claude.`,
      messages: [{ role: 'user', content: message }],
    }),
  })

  if (!response.ok) throw new Error(`Anthropic API error: ${response.status}`)
  const data = await response.json()
  const text = data.content?.find((b: any) => b.type === 'text')?.text
  if (!text) throw new Error('Empty response from Anthropic')
  return text
}
