import type { WorkerProfile } from '../types/database';

export const PROFESSIONS = [
  'Electrician',
  'Plumber',
  'Carpenter',
  'Mason',
  'Painter',
  'Welder',
  'Construction Worker',
  'Mechanic',
  'AC Technician',
  'Tile Setter',
] as const;

export const INDIAN_CITIES: Array<{ city: string; state: string; lat: number; lng: number }> = [
  { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { city: 'Nashik', state: 'Maharashtra', lat: 19.9975, lng: 73.7898 },
  { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { city: 'Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
];

export const LANGUAGES_LIST = ['English', 'Hindi', 'Marathi', 'Gujarati', 'Kannada', 'Tamil', 'Telugu', 'Bengali'];

export function getCityCoords(city: string): { lat: number; lng: number } {
  const match = INDIAN_CITIES.find((c) => c.city.toLowerCase() === city.trim().toLowerCase());
  if (match) return { lat: match.lat, lng: match.lng };
  return { lat: 18.5204, lng: 73.8567 };
}

export function getPublicProfileUrl(workerCodeOrId: string): string {
  const configuredBase = import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined;
  const origin =
    configuredBase && configuredBase.trim().length > 0
      ? configuredBase.replace(/\/$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : 'https://kaam-setu-ai.vercel.app';
  return `${origin}/workers/${encodeURIComponent(workerCodeOrId)}`;
}

export function calculateProfileCompletion(worker: Partial<WorkerProfile>, portfolioCount = 0): number {
  const checks = [
    Boolean(worker.fullName?.trim()),
    Boolean(worker.phone?.trim()),
    Boolean(worker.profession?.trim()),
    Boolean(worker.skills && worker.skills.length >= 2),
    typeof worker.experienceYears === 'number' && worker.experienceYears >= 0,
    Boolean(worker.city?.trim() && worker.state?.trim()),
    Boolean(worker.locality?.trim()),
    Boolean(worker.expectedDailyRate && worker.expectedDailyRate > 0),
    Boolean(worker.bio && worker.bio.trim().length >= 20),
    Boolean(worker.avatarUrl),
    portfolioCount > 0,
  ];
  const score = Math.round((checks.filter(Boolean).length / checks.length) * 100);
  return Math.min(100, Math.max(0, score));
}

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function validateImageFile(file: File, maxMb = 5): string | null {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    return 'Only JPG, PNG, or WEBP images are allowed.';
  }
  if (file.size > maxMb * 1024 * 1024) {
    return `File must be smaller than ${maxMb} MB.`;
  }
  return null;
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}
