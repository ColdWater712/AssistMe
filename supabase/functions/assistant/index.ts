import { adminClient, json, serve, userId } from '../_shared/http.ts';
import { type ChatMessage, cleanMessages, systemPrompt } from '../_shared/prompt.ts';

async function post(url: string, headers: Record<string, string>, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(40_000),
  });
  if (!res.ok) throw new Error(`${new URL(url).hostname} ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return await res.json();
}

async function gemini(key: string, system: string, messages: ChatMessage[]): Promise<string> {
  const model = Deno.env.get('GEMINI_MODEL') ?? 'gemini-3.1-flash-lite';
  const data = await post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    { 'x-goog-api-key': key },
    {
      system_instruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] })),
      generationConfig: { maxOutputTokens: 2048 },
    },
  );
  return (data.candidates?.[0]?.content?.parts ?? [])
    .map((p: { text?: string; thought?: boolean }) => (p.thought ? '' : p.text ?? ''))
    .join('');
}

async function groq(key: string, system: string, messages: ChatMessage[]): Promise<string> {
  const data = await post('https://api.groq.com/openai/v1/chat/completions', { Authorization: `Bearer ${key}` }, {
    model: Deno.env.get('GROQ_MODEL') ?? 'openai/gpt-oss-120b',
    messages: [{ role: 'system', content: system }, ...messages.map((m) => ({ role: m.role, content: m.text }))],
    max_completion_tokens: 2048,
  });
  return data.choices?.[0]?.message?.content ?? '';
}

serve(async (req) => {
  const user = await userId(req);
  if (!user) return json({ error: 'Perlu login.' }, 401);

  const body = await req.json().catch(() => null);
  const messages = cleanMessages(body?.messages);
  if (!messages) return json({ error: 'Pesan kosong atau tidak valid.' }, 400);

  const providers = [
    { key: Deno.env.get('GEMINI_API_KEY'), call: gemini },
    { key: Deno.env.get('GROQ_API_KEY'), call: groq },
  ].filter((p) => p.key);
  if (!providers.length) return json({ error: 'API key AI belum dipasang di Supabase.' }, 503);

  const db = adminClient();
  const limit = Number(Deno.env.get('AI_DAILY_LIMIT') ?? 50);
  const quota = await db.rpc('consume_ai_quota', { p_user: user, p_limit: limit });
  if (quota.error) throw quota.error;
  if (!quota.data) return json({ error: `Jatah ${limit} pesan hari ini sudah habis.` }, 429);

  const [tasks, blocks] = await Promise.all([
    db.from('tasks').select('title,course,due_at,priority').eq('user_id', user).eq('done', false)
      .order('due_at', { ascending: true, nullsFirst: false }).limit(60),
    db.from('blocks').select('title,day,starts,ends,kind').eq('user_id', user).order('day').order('starts'),
  ]);
  if (tasks.error) throw tasks.error;
  if (blocks.error) throw blocks.error;
  const system = systemPrompt(tasks.data, blocks.data, new Date(), String(body.timeZone ?? 'Asia/Jakarta'));

  // Penyedia kedua dipakai bila yang pertama gagal atau kehabisan kuota gratis.
  for (const provider of providers) {
    try {
      const reply = (await provider.call(provider.key!, system, messages)).trim();
      if (reply) return json({ reply });
    } catch (e) {
      console.error(e instanceof Error ? e.message : e);
    }
  }
  return json({ error: 'Penyedia AI sedang tidak bisa dihubungi. Coba lagi sebentar.' }, 502);
});
