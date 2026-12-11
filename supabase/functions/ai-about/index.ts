import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

const DAILY_LIMIT = 20

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, 'Content-Type': 'application/json' },
  })

function buildPrompt(profile: any, skills: string[], projects: any[]) {
  const list = projects
    .slice(0, 10)
    .map((p) => {
      if (typeof p === 'string') return `- ${p}`
      return `- ${p?.name ?? p?.title ?? 'Project'}: ${p?.description ?? p?.summary ?? ''}`
    })
    .join('\n')

  return `Write a first-person "About Me" paragraph for a developer portfolio.

Name: ${profile.fullName ?? ''}
Title: ${profile.title ?? ''}
Current Draft Bio: ${profile.bio ?? ''}
Skills: ${skills.join(', ')}
Projects:
${list}

Rules:
- 3 to 5 sentences, first person, plain professional English.
- Use only the facts above. Never invent employers, dates, metrics, clients or skills.
- No markdown, headings, bullets or quotation marks.
- Return only the paragraph.`
}

async function generate(prompt: string, attempt = 1): Promise<string> {
  const key = Deno.env.get('AI_API_KEY')
  if (!key) throw new Error('AI_API_KEY is not set')

  const finalPrompt =
    attempt === 1
      ? prompt
      : `${prompt}\n\nReturn one complete paragraph that ends with a full stop. Do not stop mid-sentence.`

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${key}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: finalPrompt }] }],
        generationConfig: { maxOutputTokens: 800 },
      }),
    },
  )

  if (!res.ok) throw new Error('Gemini returned ' + res.status + ': ' + (await res.text()).slice(0, 200))

  const data = await res.json()
  const candidate = data?.candidates?.[0]
  const text = (candidate?.content?.parts ?? [])
    .map((part: any) => part?.text ?? '')
    .join('')
    .trim()

  const notTruncated = candidate?.finishReason !== 'MAX_TOKENS'
  const endsCleanly = /[.!?]["')\]]?$/.test(text)

  if ((!notTruncated || !endsCleanly) && attempt < 3) {
    return generate(prompt, attempt + 1)
  }

  if (!text) throw new Error('Gemini returned no text')

  if (!endsCleanly) {
    const lastStop = Math.max(text.lastIndexOf('.'), text.lastIndexOf('!'), text.lastIndexOf('?'))
    if (lastStop > 40) return text.slice(0, lastStop + 1)
  }

  return text
}
serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  try {
    const jwt = (req.headers.get('Authorization') ?? '').replace('Bearer ', '').trim()
    if (!jwt) return reply({ error: 'UNAUTHORIZED' }, 401)

    const admin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    )

    const { data: auth, error: authError } = await admin.auth.getUser(jwt)
    if (authError || !auth?.user) return reply({ error: 'UNAUTHORIZED' }, 401)
    const userId = auth.user.id

    const body = await req.json().catch(() => ({}))
    const rawProfile = body.profile ?? {}
    const profile = {
      fullName: String(rawProfile.fullName ?? body.fullName ?? '').trim(),
      title: String(rawProfile.title ?? body.jobTitle ?? '').trim(),
      bio: String(rawProfile.bio ?? body.bio ?? '').trim(),
    }
    const skills = Array.isArray(body.skills) ? body.skills : []
    const projects = Array.isArray(body.projects) ? body.projects : []

    if (!profile.title && !profile.bio && skills.length === 0) {
      return reply({ error: 'BAD_REQUEST', message: 'Add your job title, skills, or a draft bio first.' }, 400)
    }

    const day = new Date().toISOString().slice(0, 10)

    const { data: usage } = await admin
      .from('ai_usage')
      .select('count')
      .eq('user_id', userId)
      .eq('day', day)
      .maybeSingle()

    const used = usage?.count ?? 0
    if (used >= DAILY_LIMIT) {
      return reply(
        {
          error: 'LIMIT_REACHED',
          message: `You have used all ${DAILY_LIMIT} AI requests for today.`,
          limit: DAILY_LIMIT,
        },
        429,
      )
    }

    const suggestion = await generate(buildPrompt(profile, skills, projects))

    await admin
      .from('ai_usage')
      .upsert({ user_id: userId, day, count: used + 1 }, { onConflict: 'user_id,day' })

    return reply({ suggestion })
  } catch (err)  {
    console.error('AI_ABOUT_FAILED', String((err as Error)?.message ?? err))
    return reply({ error: 'AI_FAILED', message: String((err as Error)?.message ?? err) }, 500)
  }
})