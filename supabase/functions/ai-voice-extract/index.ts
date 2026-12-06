import { callGeminiJson, checkRateLimit, corsHeaders } from '../_shared/cors.ts';

interface VoiceExtractedProfile {
  fullName: string;
  profession: string;
  skills: string[];
  experienceYears: number;
  city: string;
  state: string;
  locality: string;
  expectedDailyRate: number;
  languagesKnown: string[];
  bio: string;
}

function fallbackVoiceExtract(transcript: string, language: string): VoiceExtractedProfile {
  const t = transcript.trim();
  const lower = t.toLowerCase();

  const nameMatch =
    t.match(/(?:my name is|i am|this is|मेरा नाम|माझे नाव)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)/i);
  const expMatch = t.match(/(\d{1,2})\s*(?:years?|yrs?|साल|वर्ष)/i);

  let profession = 'Electrician';
  if (/plumb|नल|प्लंबर/.test(lower)) profession = 'Plumber';
  else if (/carpent|सुतार|बढ़ई|wood/.test(lower)) profession = 'Carpenter';
  else if (/paint|रंग|पेंटर/.test(lower)) profession = 'Painter';
  else if (/mason|गवंडी|मिस्त्री|brick/.test(lower)) profession = 'Mason';
  else if (/weld|वेल्ड/.test(lower)) profession = 'Welder';
  else if (/mechan|मेकॅनिक|मैकेनिक/.test(lower)) profession = 'Mechanic';

  const knownCities = ['Pune', 'Mumbai', 'Nagpur', 'Nashik', 'Delhi', 'Bengaluru', 'Hyderabad', 'Jaipur', 'Surat', 'Ahmedabad'];
  const city = knownCities.find((c) => lower.includes(c.toLowerCase())) ?? 'Pune';

  const langMap: Record<string, string> = { en: 'English', hi: 'Hindi', mr: 'Marathi' };

  return {
    fullName: nameMatch?.[1]?.trim() ?? '',
    profession,
    skills: [profession, 'Site Safety', 'Maintenance'],
    experienceYears: expMatch ? Number(expMatch[1]) : 2,
    city,
    state: city === 'Pune' || city === 'Mumbai' || city === 'Nagpur' || city === 'Nashik' ? 'Maharashtra' : '',
    locality: '',
    expectedDailyRate: 700,
    languagesKnown: [langMap[language] ?? 'Hindi', 'English'],
    bio: t,
  };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const clientIp = req.headers.get('x-forwarded-for') ?? 'global';
    if (!checkRateLimit(`voice:${clientIp}`, 25, 60_000)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { transcript, language } = (await req.json()) as {
      transcript: string;
      language?: 'en' | 'hi' | 'mr';
    };

    if (!transcript || transcript.trim().length < 4) {
      return new Response(JSON.stringify({ error: 'Transcript is too short.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemInstruction = `You extract structured worker onboarding fields from spoken transcripts in English, Hindi, or Marathi.
Translate field values to clean English (keeping proper names transliterated accurately).
NEVER fabricate phone numbers or IDs. If a field is missing, return empty string or sensible 0/default.
Return ONLY valid JSON: { "fullName": string, "profession": string, "skills": string[], "experienceYears": number, "city": string, "state": string, "locality": string, "expectedDailyRate": number, "languagesKnown": string[], "bio": string }.`;

    const aiOut = await callGeminiJson<VoiceExtractedProfile>(
      `Spoken language: ${language ?? 'en'}\nTranscript: ${transcript}`,
      systemInstruction
    );

    const extracted = aiOut?.profession ? aiOut : fallbackVoiceExtract(transcript, language ?? 'en');

    return new Response(
      JSON.stringify({
        engine: aiOut?.profession ? 'gemini-ai' : 'rule-based-fallback',
        requiresUserConfirmation: true,
        extracted,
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
