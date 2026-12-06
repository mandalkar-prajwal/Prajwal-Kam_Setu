import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';
import { callGeminiJson, checkRateLimit, corsHeaders } from '../_shared/cors.ts';

interface WorkerCandidate {
  id: string;
  fullName: string;
  profession: string;
  skills: string[];
  experienceYears: number;
  city: string;
  locality: string;
  availability: string;
  expectedDailyRate: number;
}

interface JobInput {
  title: string;
  requiredProfession: string;
  description: string;
  requiredSkills: string[];
  city: string;
  estimatedBudgetMax: number;
}

interface MatchResult {
  workerId: string;
  matchPercentage: number;
  matchingSkills: string[];
  experienceCompatibility: string;
  locationCompatibility: string;
  availabilityCompatibility: string;
  explanation: string;
}

function ruleBasedMatch(job: JobInput, candidates: WorkerCandidate[]): MatchResult[] {
  const reqSkills = job.requiredSkills.map((s) => s.toLowerCase().trim());

  return candidates
    .map((w) => {
      const workerSkillsLower = w.skills.map((s) => s.toLowerCase().trim());
      const matchingSkills = w.skills.filter((s) =>
        reqSkills.some((r) => s.toLowerCase().includes(r) || r.includes(s.toLowerCase()))
      );

      let score = 0;
      const profMatch =
        w.profession.toLowerCase() === job.requiredProfession.toLowerCase() ||
        w.profession.toLowerCase().includes(job.requiredProfession.toLowerCase());
      if (profMatch) score += 35;

      const skillScore =
        reqSkills.length > 0 ? Math.round((matchingSkills.length / reqSkills.length) * 30) : 20;
      score += Math.min(30, skillScore);

      const cityMatch = w.city.toLowerCase() === job.city.toLowerCase();
      if (cityMatch) score += 15;

      if (w.availability === 'available') score += 10;
      else if (w.availability === 'part_time') score += 6;

      if (w.experienceYears >= 5) score += 10;
      else if (w.experienceYears >= 2) score += 7;
      else score += 4;

      // Penalize only if daily rate far exceeds budget max
      if (job.estimatedBudgetMax > 0 && w.expectedDailyRate > job.estimatedBudgetMax * 1.5) {
        score = Math.max(15, score - 12);
      }

      const pct = Math.min(98, Math.max(15, score));
      return {
        workerId: w.id,
        matchPercentage: pct,
        matchingSkills: matchingSkills.length > 0 ? matchingSkills : w.skills.slice(0, 2),
        experienceCompatibility:
          w.experienceYears >= 5 ? 'High experience fit' : `${w.experienceYears} yrs practical experience`,
        locationCompatibility: cityMatch ? `Based in ${w.city}` : `Located in ${w.city} (nearby/relocatable)`,
        availabilityCompatibility:
          w.availability === 'available' ? 'Immediately available' : `Currently ${w.availability.replace('_', ' ')}`,
        explanation: `${profMatch ? 'Direct profession alignment' : 'Related trade background'} with ${
          matchingSkills.length
        } matching skill(s) and ${w.experienceYears} years of experience.`,
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 8);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization') ?? '';
    const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

    const supabase = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: userData } = await supabase.auth.getUser();
    const actorKey = userData?.user?.id ?? 'anonymous';
    if (!checkRateLimit(`match:${actorKey}`, 20, 60_000)) {
      return new Response(JSON.stringify({ error: 'Rate limit exceeded. Try again shortly.' }), {
        status: 429,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const { job, candidates } = (await req.json()) as { job: JobInput; candidates: WorkerCandidate[] };
    if (!job || !Array.isArray(candidates)) {
      return new Response(JSON.stringify({ error: 'Invalid job or candidates payload.' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const systemInstruction = `You are an ethical, transparent workforce matching engine for KAAM-SETU AI in India.
Evaluate worker-job fit strictly on professional criteria: profession, skills, years of experience, city/location, availability, and budget compatibility.
NEVER consider or infer caste, religion, gender, age, or any protected personal characteristic.
Return ONLY valid JSON with shape: { "matches": [{ "workerId": string, "matchPercentage": number, "matchingSkills": string[], "experienceCompatibility": string, "locationCompatibility": string, "availabilityCompatibility": string, "explanation": string }] }.
Explain clearly why each worker matches. Never claim quality guarantees.`;

    const aiResponse = await callGeminiJson<{ matches: MatchResult[] }>(
      JSON.stringify({ job, candidates: candidates.slice(0, 20) }),
      systemInstruction
    );

    const matches =
      aiResponse?.matches && Array.isArray(aiResponse.matches) && aiResponse.matches.length > 0
        ? aiResponse.matches
        : ruleBasedMatch(job, candidates);

    return new Response(
      JSON.stringify({
        engine: aiResponse?.matches ? 'gemini-ai' : 'rule-based-fallback',
        disclaimer: 'AI recommendations assist discovery based on listed skills and availability, and are not quality guarantees.',
        matches,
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
