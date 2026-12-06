import { supabase, isSupabaseConfigured } from '../lib/supabase';
import type {
  AIMatchResult,
  AIPortfolioSuggestion,
  AppLanguage,
  Job,
  VoiceProfileExtraction,
  WorkerProfile,
} from '../types/database';
import { getCityCoords } from '../utils/constants';

/**
 * Ethical, transparent rule-based worker matching fallback.
 * Evaluates strictly on profession, skills, experience, city, availability, and budget.
 */
export function computeRuleBasedMatches(job: Job, workers: WorkerProfile[]): AIMatchResult[] {
  const reqSkills = job.requiredSkills.map((s) => s.toLowerCase().trim());

  return workers
    .map((w) => {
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

      if (job.estimatedBudgetMax > 0 && w.expectedDailyRate > job.estimatedBudgetMax * 1.5) {
        score = Math.max(15, score - 12);
      }

      const pct = Math.min(98, Math.max(15, score));

      return {
        workerId: w.id,
        matchPercentage: pct,
        matchingSkills: matchingSkills.length > 0 ? matchingSkills : w.skills.slice(0, 2),
        experienceCompatibility:
          w.experienceYears >= 5 ? 'High experience alignment' : `${w.experienceYears} yrs practical experience`,
        locationCompatibility: cityMatch
          ? `Same city (${w.city})`
          : `Based in ${w.city} (relocatable/nearby)`,
        availabilityCompatibility:
          w.availability === 'available'
            ? 'Immediately available'
            : w.availability === 'part_time'
              ? 'Part-time availability'
              : 'Currently marked busy',
        explanation: `${profMatch ? 'Direct profession match' : 'Related trade skills'} with ${
          matchingSkills.length
        } overlapping skill(s), ${w.experienceYears} years experience, and ₹${w.expectedDailyRate}/day rate.`,
      };
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage)
    .slice(0, 6);
}

export async function matchWorkersWithAI(
  job: Job,
  workers: WorkerProfile[]
): Promise<{ engine: string; disclaimer: string; matches: AIMatchResult[] }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const candidates = workers.slice(0, 20).map((w) => ({
        id: w.id,
        fullName: w.fullName,
        profession: w.profession,
        skills: w.skills,
        experienceYears: w.experienceYears,
        city: w.city,
        locality: w.locality,
        availability: w.availability,
        expectedDailyRate: w.expectedDailyRate,
      }));
      const { data, error } = await supabase.functions.invoke('ai-match-workers', {
        body: {
          job: {
            title: job.title,
            requiredProfession: job.requiredProfession,
            description: job.description,
            requiredSkills: job.requiredSkills,
            city: job.city,
            estimatedBudgetMax: job.estimatedBudgetMax,
          },
          candidates,
        },
      });
      if (!error && data?.matches?.length) {
        return data;
      }
    } catch {
      // Fallback transparently below
    }
  }

  return {
    engine: 'rule-based-fallback',
    disclaimer:
      'AI recommendations assist discovery based on listed skills, location, experience, and availability — they are not guarantees of work quality.',
    matches: computeRuleBasedMatches(job, workers),
  };
}

export function ruleBasedPortfolioAssist(rawDescription: string, profession = 'General Trade'): AIPortfolioSuggestion {
  const clean = rawDescription.trim();
  const lower = clean.toLowerCase();

  let category = profession || 'General Trade';
  const skills: string[] = [];

  if (lower.includes('wir') || lower.includes('mcb') || lower.includes('switch') || lower.includes('electr')) {
    category = 'Electrical';
    skills.push('Concealed Wiring', 'MCB Distribution Panel', 'Safety Testing');
  } else if (lower.includes('pipe') || lower.includes('bath') || lower.includes('leak') || lower.includes('plumb')) {
    category = 'Plumbing';
    skills.push('CPVC Pipe Fitting', 'Leakage Repair', 'Sanitary Installation');
  } else if (lower.includes('wood') || lower.includes('kitchen') || lower.includes('door') || lower.includes('carpent')) {
    category = 'Carpentry';
    skills.push('Custom Woodwork', 'Cabinet Alignment', 'Laminate Finishing');
  } else if (lower.includes('paint') || lower.includes('wall') || lower.includes('putty')) {
    category = 'Painting';
    skills.push('Wall Putty & Primer', 'Emulsion Coating', 'Surface Preparation');
  } else if (lower.includes('weld') || lower.includes('gate') || lower.includes('grill')) {
    category = 'Welding';
    skills.push('Arc Welding', 'Metal Fabrication', 'Frame Installation');
  } else {
    skills.push(profession || 'Site Execution', 'Tool Handling', 'Quality Finishing');
  }

  const conciseSubject = clean.slice(0, 52).replace(/\.$/, '');
  return {
    title: `${category} Work: ${conciseSubject || 'Residential Site Completion'}`,
    description: `Completed ${clean.replace(/\.$/, '')} following safe site practices, neat alignment, and clean final handover.`,
    category,
    skills,
    tags: [category, 'On-Site Work', 'Verified Portfolio'],
  };
}

export async function generatePortfolioAssist(
  rawDescription: string,
  profession?: string
): Promise<{ engine: string; suggestion: AIPortfolioSuggestion }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-portfolio-assist', {
        body: { rawDescription, profession },
      });
      if (!error && data?.suggestion?.title) {
        return data;
      }
    } catch {
      // Fallback below
    }
  }

  return {
    engine: 'rule-based-fallback',
    suggestion: ruleBasedPortfolioAssist(rawDescription, profession),
  };
}

export function ruleBasedVoiceExtract(transcript: string, language: AppLanguage): VoiceProfileExtraction {
  const t = transcript.trim();
  const lower = t.toLowerCase();

  const nameMatch = t.match(
    /(?:my name is|i am|this is|मेरा नाम|मी|माझे नाव)\s+([A-Za-z\u0900-\u097F]+(?:\s+[A-Za-z\u0900-\u097F]+)?)/i
  );
  const expMatch = t.match(/(\d{1,2})\s*(?:years?|yrs?|साल|वर्ष|वर्षे)/i);
  const rateMatch = t.match(/(?:rs\.?|rupees|₹|रुपये)\s*(\d{3,4})/i);

  let profession = 'Electrician';
  let defaultSkills = ['House Wiring', 'MCB Panel', 'Fault Repair'];

  if (/plumb|नल|प्लंबर|पाइप/.test(lower)) {
    profession = 'Plumber';
    defaultSkills = ['CPVC Piping', 'Bathroom Fitting', 'Leakage Repair'];
  } else if (/carpent|सुतार|बढ़ई|wood|फर्नीचर/.test(lower)) {
    profession = 'Carpenter';
    defaultSkills = ['Modular Furniture', 'Door Fitting', 'Wood Polishing'];
  } else if (/paint|पेंटर|रंग/.test(lower)) {
    profession = 'Painter';
    defaultSkills = ['Interior Painting', 'Wall Putty', 'Waterproofing'];
  } else if (/mason|मिस्त्री|गवंडी|brick/.test(lower)) {
    profession = 'Mason';
    defaultSkills = ['Brickwork', 'Plastering', 'Floor Tiling'];
  } else if (/weld|वेल्ड/.test(lower)) {
    profession = 'Welder';
    defaultSkills = ['Arc Welding', 'Gate Fabrication', 'Grill Work'];
  } else if (/mechan|मेकॅनिक|मैकेनिक/.test(lower)) {
    profession = 'Mechanic';
    defaultSkills = ['Engine Repair', 'Servicing', 'Diagnostics'];
  }

  const cityList = ['Pune', 'Mumbai', 'Nashik', 'Nagpur', 'Bengaluru', 'Delhi', 'Hyderabad', 'Jaipur', 'Surat', 'Ahmedabad'];
  const city = cityList.find((c) => lower.includes(c.toLowerCase())) ?? 'Pune';
  const coords = getCityCoords(city);
  void coords;

  const langLabel = language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';

  return {
    fullName: nameMatch?.[1]?.trim() ?? '',
    profession,
    skills: defaultSkills,
    experienceYears: expMatch ? Number(expMatch[1]) : 3,
    city,
    state: ['Pune', 'Mumbai', 'Nashik', 'Nagpur'].includes(city) ? 'Maharashtra' : '',
    locality: '',
    expectedDailyRate: rateMatch ? Number(rateMatch[1]) : 800,
    languagesKnown: Array.from(new Set([langLabel, 'Hindi'])),
    bio: t,
  };
}

export async function extractVoiceProfile(
  transcript: string,
  language: AppLanguage
): Promise<{ engine: string; extracted: VoiceProfileExtraction }> {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('ai-voice-extract', {
        body: { transcript, language },
      });
      if (!error && data?.extracted) {
        return { engine: data.engine ?? 'gemini-ai', extracted: data.extracted };
      }
    } catch {
      // Fallback below
    }
  }

  return {
    engine: 'rule-based-fallback',
    extracted: ruleBasedVoiceExtract(transcript, language),
  };
}
