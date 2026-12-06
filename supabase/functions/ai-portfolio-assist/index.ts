import { callGeminiJson, checkRateLimit, corsHeaders } from '../_shared/cors.ts';

interface PortfolioAssistOutput {
  title: string;
  description: string;
  category: string;
  skills: string[];
  tags: string[];
}

function fallbackPortfolioAssist(rawText: string, profession = 'General Trade'): PortfolioAssistOutput {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  let category = profession;
  const skills: string[] = [];
  if (lower.includes('wir') || lower.includes('switch') || lower.includes('panel') || lower.includes('electr')) {
    category = 'Electrical';
    skills.push('House Wiring', 'Switchboard Installation', 'Safety Testing');
  } else if (lower.includes('pipe') || lower.includes('leak') || lower.includes('bath') || lower.includes('plumb')) {
    category = 'Plumbing';
    skills.push('Pipe Fitting', 'Leakage Repair', 'Sanitary Installation');
  } else if (lower.includes('wood') || lower.includes('door') || lower.includes('cabinet') || lower.includes('carpent')) {
    category = 'Carpentry';
    skills.push('Custom Woodwork', 'Furniture Fitting', 'Finishing');
  } else if (lower.includes('paint') || lower.includes('wall') || lower.includes('putty')) {
    category = 'Painting';
    skills.push('Wall Putty', 'Interior Painting', 'Surface Preparation');
  } else if (lower.includes('weld') || lower.includes('gate') || lower.includes('grill')) {
    category = 'Welding';
    skills.push('Arc Welding', 'Metal Fabrication', 'Gate Installation');
  } else {
    skills.push('Site Execution', 'Quality Finishing', 'Safety Compliance');
  }

  const title =
    text.length > 0
      ? `${category} Project: ${text.slice(0, 48).replace(/\.$/, '')}`
      : `${category} Residential Installation`;

  return {
    title,
    description: `Executed ${text.replace(/\.$/, '')} with proper safety standards, clean finishing, and timely handover as confirmed by the worker.`,
    category,
    skills,
    tags: [category, 'Verified Work Sample', 'On-Site Execution'],
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const clientIp = req.headers.get('x-forwarded-for') ?? 'global';
    if (!checkRateLimit(`portfolio:${clientIp}`, 25, 60_000)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { rawDescription, profession } = (await req.json()) as {
      rawDescription: string;
      profession?: string;
    };

    if (!rawDescription || rawDescription.trim().length < 5) {
      return new Response(JSON.stringify({ error: 'Please enter a brief project description.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemInstruction = `You help skilled Indian tradespeople write crisp, honest, professional portfolio descriptions.
Never invent metrics, client names, or certifications that were not mentioned.
Return ONLY valid JSON: { "title": string, "description": string, "category": string, "skills": string[], "tags": string[] }.`;

    const aiOut = await callGeminiJson<PortfolioAssistOutput>(
      `Worker profession: ${profession ?? 'Skilled Trade'}\nRough description: ${rawDescription}`,
      systemInstruction
    );

    const result = aiOut?.title ? aiOut : fallbackPortfolioAssist(rawDescription, profession);

    return new Response(
      JSON.stringify({
        engine: aiOut?.title ? 'gemini-ai' : 'rule-based-fallback',
        suggestion: result,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
