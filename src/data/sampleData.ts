import type {
  ActivityLog,
  AppNotification,
  CompletedJob,
  ContentReport,
  CustomerProfile,
  Job,
  JobApplication,
  PortfolioProject,
  Profile,
  Review,
  ShortlistedWorker,
  VerificationRequest,
  WorkerProfile,
} from '../types/database';

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function makeAvatarSvg(initials: string, bg1: string, bg2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" viewBox="0 0 240 240">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="240" height="240" rx="48" fill="url(#g)"/>
    <circle cx="120" cy="86" r="38" fill="rgba(255,255,255,0.2)"/>
    <path d="M54 206c8-38 36-56 66-56s58 18 66 56" fill="rgba(255,255,255,0.2)"/>
    <text x="120" y="136" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="68" font-weight="700">${escapeXml(initials)}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

function makeWorkSvg(title: string, subtitle: string, bg1: string, bg2: string, badge: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="520" viewBox="0 0 800 520">
    <defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${bg1}"/><stop offset="100%" stop-color="${bg2}"/></linearGradient></defs>
    <rect width="800" height="520" fill="url(#wg)"/>
    <circle cx="690" cy="110" r="140" fill="rgba(255,255,255,0.08)"/>
    <circle cx="110" cy="430" r="120" fill="rgba(255,255,255,0.06)"/>
    <rect x="48" y="48" width="210" height="36" rx="18" fill="rgba(255,255,255,0.18)"/>
    <text x="153" y="71" text-anchor="middle" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="14" font-weight="700">${escapeXml(badge)}</text>
    <rect x="48" y="130" width="704" height="270" rx="20" fill="rgba(255,255,255,0.1)" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
    <text x="84" y="245" fill="#FFFFFF" font-family="system-ui,sans-serif" font-size="32" font-weight="700">${escapeXml(title)}</text>
    <text x="84" y="294" fill="rgba(255,255,255,0.86)" font-family="system-ui,sans-serif" font-size="20">${escapeXml(subtitle)}</text>
    <text x="84" y="468" fill="rgba(255,255,255,0.75)" font-family="system-ui,sans-serif" font-size="15">KAAM-SETU AI — Sample Portfolio Preview</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const SAMPLE_PROFILES: Profile[] = [
  {
    id: 'demo-worker-1',
    role: 'worker',
    fullName: 'Ramesh Kulkarni (Sample)',
    email: 'ramesh.sample@kaamsetu.demo',
    phone: '+91 98000 00101',
    avatarUrl: makeAvatarSvg('RK', '#0B1D38', '#0D9468'),
    preferredLanguage: 'mr',
    createdAt: '2026-01-12T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-worker-2',
    role: 'worker',
    fullName: 'Salim Ansari (Sample)',
    email: 'salim.sample@kaamsetu.demo',
    phone: '+91 98000 00102',
    avatarUrl: makeAvatarSvg('SA', '#173664', '#047857'),
    preferredLanguage: 'hi',
    createdAt: '2026-01-15T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-worker-3',
    role: 'worker',
    fullName: 'Mahesh Vishwakarma (Sample)',
    email: 'mahesh.sample@kaamsetu.demo',
    phone: '+91 98000 00103',
    avatarUrl: makeAvatarSvg('MV', '#0F2544', '#D97706'),
    preferredLanguage: 'hi',
    createdAt: '2026-01-18T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-worker-4',
    role: 'worker',
    fullName: 'Sunita Kamble (Sample)',
    email: 'sunita.sample@kaamsetu.demo',
    phone: '+91 98000 00104',
    avatarUrl: makeAvatarSvg('SK', '#065F46', '#0B1D38'),
    preferredLanguage: 'mr',
    createdAt: '2026-01-20T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-worker-5',
    role: 'worker',
    fullName: 'Vikram Rathore (Sample)',
    email: 'vikram.sample@kaamsetu.demo',
    phone: '+91 98000 00105',
    avatarUrl: makeAvatarSvg('VR', '#1E3A8A', '#0D9468'),
    preferredLanguage: 'hi',
    createdAt: '2026-01-22T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-customer-1',
    role: 'customer',
    fullName: 'Ananya Deshmukh (Sample)',
    email: 'ananya.sample@kaamsetu.demo',
    phone: '+91 98000 00201',
    avatarUrl: makeAvatarSvg('AD', '#11294D', '#059669'),
    preferredLanguage: 'en',
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'demo-admin-1',
    role: 'admin',
    fullName: 'KAAM-SETU Trust Moderator (Demo)',
    email: 'admin.demo@kaamsetu.demo',
    phone: '+91 98000 00999',
    avatarUrl: makeAvatarSvg('KS', '#071326', '#0D9468'),
    preferredLanguage: 'en',
    createdAt: '2026-01-01T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
];

export const SAMPLE_WORKERS: WorkerProfile[] = [
  {
    id: 'wp-sample-1',
    userId: 'demo-worker-1',
    workerCode: 'KS-SAMPLE-101',
    fullName: 'Ramesh Kulkarni (Sample)',
    email: 'ramesh.sample@kaamsetu.demo',
    phone: '+91 98000 00101',
    avatarUrl: makeAvatarSvg('RK', '#0B1D38', '#0D9468'),
    profession: 'Electrician',
    skills: ['3-Phase Wiring', 'MCB Distribution Panel', 'Inverter & Solar Setup', 'Fault Diagnostics'],
    experienceYears: 8,
    city: 'Pune',
    state: 'Maharashtra',
    locality: 'Kothrud',
    preferredWorkLocation: 'Pune & Pimpri-Chinchwad',
    availability: 'available',
    expectedDailyRate: 900,
    languagesKnown: ['Marathi', 'Hindi', 'English'],
    bio: 'Sample electrician profile demonstrating residential rewiring, DB panel upgrades, and inverter installations across Pune.',
    verificationStatus: 'verified',
    latitude: 18.5074,
    longitude: 73.8077,
    profileViews: 142,
    ratingAvg: 4.8,
    reviewCount: 2,
    isSample: true,
    createdAt: '2026-01-12T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'wp-sample-2',
    userId: 'demo-worker-2',
    workerCode: 'KS-SAMPLE-102',
    fullName: 'Salim Ansari (Sample)',
    email: 'salim.sample@kaamsetu.demo',
    phone: '+91 98000 00102',
    avatarUrl: makeAvatarSvg('SA', '#173664', '#047857'),
    profession: 'Plumber',
    skills: ['CPVC & UPVC Piping', 'Bathroom Fitting', 'Water Tank & Motor', 'Leakage Detection'],
    experienceYears: 6,
    city: 'Mumbai',
    state: 'Maharashtra',
    locality: 'Andheri West',
    preferredWorkLocation: 'Western Suburbs Mumbai',
    availability: 'available',
    expectedDailyRate: 950,
    languagesKnown: ['Hindi', 'Marathi'],
    bio: 'Sample plumbing specialist for concealed bathroom piping, pressure pumps, and kitchen drainage repairs.',
    verificationStatus: 'pending_review',
    latitude: 19.1363,
    longitude: 72.8277,
    profileViews: 96,
    ratingAvg: 4.6,
    reviewCount: 1,
    isSample: true,
    createdAt: '2026-01-15T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'wp-sample-3',
    userId: 'demo-worker-3',
    workerCode: 'KS-SAMPLE-103',
    fullName: 'Mahesh Vishwakarma (Sample)',
    email: 'mahesh.sample@kaamsetu.demo',
    phone: '+91 98000 00103',
    avatarUrl: makeAvatarSvg('MV', '#0F2544', '#D97706'),
    profession: 'Carpenter',
    skills: ['Modular Kitchen', 'Wardrobe Carpentry', 'Door & Frame Fitting', 'Laminate Finishing'],
    experienceYears: 11,
    city: 'Pune',
    state: 'Maharashtra',
    locality: 'Viman Nagar',
    preferredWorkLocation: 'East Pune',
    availability: 'part_time',
    expectedDailyRate: 1100,
    languagesKnown: ['Hindi', 'Marathi'],
    bio: 'Sample master carpenter experienced in modular kitchens, custom wardrobes, and teakwood door restorations.',
    verificationStatus: 'verified',
    latitude: 18.5679,
    longitude: 73.9143,
    profileViews: 178,
    ratingAvg: 4.9,
    reviewCount: 1,
    isSample: true,
    createdAt: '2026-01-18T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'wp-sample-4',
    userId: 'demo-worker-4',
    workerCode: 'KS-SAMPLE-104',
    fullName: 'Sunita Kamble (Sample)',
    email: 'sunita.sample@kaamsetu.demo',
    phone: '+91 98000 00104',
    avatarUrl: makeAvatarSvg('SK', '#065F46', '#0B1D38'),
    profession: 'Painter',
    skills: ['Interior Emulsion', 'Wall Putty & Primer', 'Waterproofing Coat', 'Texture Painting'],
    experienceYears: 5,
    city: 'Nashik',
    state: 'Maharashtra',
    locality: 'College Road',
    preferredWorkLocation: 'Nashik City',
    availability: 'available',
    expectedDailyRate: 800,
    languagesKnown: ['Marathi', 'Hindi'],
    bio: 'Sample interior and exterior residential painter known for clean masking, waterproofing, and texture finishes.',
    verificationStatus: 'not_submitted',
    latitude: 20.0059,
    longitude: 73.7615,
    profileViews: 64,
    ratingAvg: 0,
    reviewCount: 0,
    isSample: true,
    createdAt: '2026-01-20T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
  {
    id: 'wp-sample-5',
    userId: 'demo-worker-5',
    workerCode: 'KS-SAMPLE-105',
    fullName: 'Vikram Rathore (Sample)',
    email: 'vikram.sample@kaamsetu.demo',
    phone: '+91 98000 00105',
    avatarUrl: makeAvatarSvg('VR', '#1E3A8A', '#0D9468'),
    profession: 'Welder',
    skills: ['MS Safety Grills', 'Main Gate Fabrication', 'Arc & MIG Welding', 'Roof Shed Truss'],
    experienceYears: 9,
    city: 'Bengaluru',
    state: 'Karnataka',
    locality: 'Whitefield',
    preferredWorkLocation: 'Bengaluru East',
    availability: 'available',
    expectedDailyRate: 1050,
    languagesKnown: ['Hindi', 'English', 'Kannada'],
    bio: 'Sample structural welder and fabricator building custom balcony grills, sliding gates, and terrace sheds.',
    verificationStatus: 'verified',
    latitude: 12.9698,
    longitude: 77.75,
    profileViews: 112,
    ratingAvg: 0,
    reviewCount: 0,
    isSample: true,
    createdAt: '2026-01-22T09:00:00Z',
    updatedAt: '2026-02-01T09:00:00Z',
  },
];

export const SAMPLE_CUSTOMERS: CustomerProfile[] = [
  {
    id: 'cp-sample-1',
    userId: 'demo-customer-1',
    fullName: 'Ananya Deshmukh (Sample)',
    email: 'ananya.sample@kaamsetu.demo',
    phone: '+91 98000 00201',
    accountType: 'homeowner',
    companyName: 'Deshmukh Residence',
    city: 'Pune',
    state: 'Maharashtra',
    address: 'Baner Road, Pune',
    isSample: true,
    createdAt: '2026-01-10T09:00:00Z',
  },
];

export const SAMPLE_PORTFOLIOS: PortfolioProject[] = [
  {
    id: 'proj-sample-1',
    workerId: 'wp-sample-1',
    title: '3BHK Complete Concealed Rewiring & MCB Panel',
    category: 'Electrical',
    description:
      'Replaced legacy wiring with fire-retardant copper circuits, installed 12-way Havells MCB distribution box, and tested earthing across all rooms.',
    completionDate: '2026-01-18',
    location: 'Kothrud, Pune',
    imageUrls: [
      makeWorkSvg('3BHK MCB Distribution Panel', 'Fire-retardant copper wiring & earthing tested', '#0B1D38', '#0D9468', 'SAMPLE PROJECT'),
    ],
    beforeImageUrl: makeWorkSvg('Before: Unlabelled Legacy Fuse Box', 'Exposed junctions and frequent tripping', '#475569', '#1E293B', 'BEFORE (SAMPLE)'),
    afterImageUrl: makeWorkSvg('After: 12-Way Concealed MCB Board', 'Clean circuit labels & RCCB safety protection', '#065F46', '#0D9468', 'AFTER (SAMPLE)'),
    skillsUsed: ['3-Phase Wiring', 'MCB Distribution Panel', 'Fault Diagnostics'],
    tags: ['Electrical', 'Safety Upgrade', 'Residential'],
    aiAssisted: true,
    isSample: true,
    createdAt: '2026-01-19T10:00:00Z',
  },
  {
    id: 'proj-sample-2',
    workerId: 'wp-sample-2',
    title: 'Concealed Bathroom CPVC Piping & Mixer Setup',
    category: 'Plumbing',
    description:
      'Pressure-tested hot and cold CPVC lines, installed wall-mounted diverter and overhead shower with zero seepage.',
    completionDate: '2026-01-24',
    location: 'Andheri West, Mumbai',
    imageUrls: [
      makeWorkSvg('Bathroom CPVC Pipeline Upgrade', 'Pressure-tested hot/cold lines & diverter', '#173664', '#0284C7', 'SAMPLE PROJECT'),
    ],
    skillsUsed: ['CPVC & UPVC Piping', 'Bathroom Fitting'],
    tags: ['Plumbing', 'Renovation'],
    aiAssisted: false,
    isSample: true,
    createdAt: '2026-01-25T10:00:00Z',
  },
  {
    id: 'proj-sample-3',
    workerId: 'wp-sample-3',
    title: 'L-Shaped Modular Kitchen & Soft-Close Cabinets',
    category: 'Carpentry',
    description:
      'Built marine-ply L-shaped kitchen cabinetry with acrylic laminate finish, stainless corner baskets, and precision alignment.',
    completionDate: '2026-01-27',
    location: 'Viman Nagar, Pune',
    imageUrls: [
      makeWorkSvg('Modular Marine-Ply Kitchen', 'Acrylic laminate cabinets & soft-close channels', '#78350F', '#D97706', 'SAMPLE PROJECT'),
    ],
    skillsUsed: ['Modular Kitchen', 'Laminate Finishing'],
    tags: ['Carpentry', 'Interior'],
    aiAssisted: true,
    isSample: true,
    createdAt: '2026-01-28T10:00:00Z',
  },
];

export const SAMPLE_JOBS: Job[] = [
  {
    id: 'job-sample-1',
    customerId: 'demo-customer-1',
    customerName: 'Ananya Deshmukh (Sample)',
    title: '2BHK Flat Electrical Panel & Inverter Wiring',
    requiredProfession: 'Electrician',
    description:
      'Need an experienced electrician to install a new 8-way MCB box, check earthing, and connect a 1500VA home inverter in Baner, Pune.',
    requiredSkills: ['MCB Distribution Panel', 'Inverter & Solar Setup', 'Fault Diagnostics'],
    workLocation: 'Baner Road, Pune',
    city: 'Pune',
    state: 'Maharashtra',
    estimatedBudgetMin: 2500,
    estimatedBudgetMax: 4200,
    duration: '2 days',
    startDate: '2026-12-12',
    workersRequired: 1,
    jobType: 'contract',
    status: 'open',
    isSample: true,
    createdAt: '2026-12-01T10:00:00Z',
  },
  {
    id: 'job-sample-2',
    customerId: 'demo-customer-1',
    customerName: 'Ananya Deshmukh (Sample)',
    title: 'Balcony Waterproofing & Interior 2BHK Painting',
    requiredProfession: 'Painter',
    description:
      'Looking for a skilled painter for 2 coats of wall putty, damp-proof balcony primer, and washable interior emulsion across 950 sq.ft.',
    requiredSkills: ['Interior Emulsion', 'Wall Putty & Primer', 'Waterproofing Coat'],
    workLocation: 'Baner Road, Pune',
    city: 'Pune',
    state: 'Maharashtra',
    estimatedBudgetMin: 9000,
    estimatedBudgetMax: 14000,
    duration: '5 days',
    startDate: '2026-12-15',
    workersRequired: 2,
    jobType: 'project',
    status: 'open',
    isSample: true,
    createdAt: '2026-12-02T11:30:00Z',
  },
  {
    id: 'job-sample-3',
    customerId: 'demo-customer-1',
    customerName: 'Ananya Deshmukh (Sample)',
    title: 'Kitchen Sink Trap Replacement & Overhead Tank Valve',
    requiredProfession: 'Plumber',
    description:
      'Replace leaking sink waste coupling, install new brass angle cocks, and fit float valve on 1000L rooftop tank.',
    requiredSkills: ['CPVC & UPVC Piping', 'Leakage Detection'],
    workLocation: 'Kothrud, Pune',
    city: 'Pune',
    state: 'Maharashtra',
    estimatedBudgetMin: 1200,
    estimatedBudgetMax: 2200,
    duration: '1 day',
    startDate: '2026-12-10',
    workersRequired: 1,
    jobType: 'daily_wage',
    status: 'open',
    isSample: true,
    createdAt: '2026-12-03T14:00:00Z',
  },
];

export const SAMPLE_APPLICATIONS: JobApplication[] = [
  {
    id: 'app-sample-1',
    jobId: 'job-sample-1',
    workerId: 'wp-sample-1',
    proposalText:
      'I have 8 years of experience with MCB panel upgrades and inverter backups in Kothrud/Baner. Can complete safely with proper earthing test in 2 days.',
    expectedRate: 3200,
    status: 'shortlisted',
    createdAt: '2026-12-02T09:15:00Z',
    updatedAt: '2026-12-02T12:00:00Z',
  },
];

export const SAMPLE_SHORTLISTS: ShortlistedWorker[] = [
  {
    id: 'sl-sample-1',
    customerId: 'demo-customer-1',
    workerId: 'wp-sample-1',
    jobId: 'job-sample-1',
    notes: 'Strong MCB & inverter portfolio in Pune.',
    createdAt: '2026-12-02T12:05:00Z',
  },
];

export const SAMPLE_COMPLETED_JOBS: CompletedJob[] = [
  {
    id: 'cj-sample-1',
    jobId: 'job-sample-past-1',
    jobTitle: 'Main Switchboard Upgrade & Earthing Pit Check',
    workerId: 'wp-sample-1',
    customerId: 'demo-customer-1',
    customerName: 'Ananya Deshmukh (Sample)',
    agreedAmount: 3500,
    completionNotes: 'Completed cleanly within 1.5 days with circuit labelling.',
    completedAt: '2026-11-20T17:00:00Z',
  },
  {
    id: 'cj-sample-2',
    jobId: 'job-sample-past-2',
    jobTitle: 'Wardrobe Sliding Channel Repair & Laminate Trim',
    workerId: 'wp-sample-3',
    customerId: 'demo-customer-1',
    customerName: 'Ananya Deshmukh (Sample)',
    agreedAmount: 2400,
    completionNotes: 'Smooth soft-close hardware alignment.',
    completedAt: '2026-11-25T16:30:00Z',
  },
];

export const SAMPLE_REVIEWS: Review[] = [
  {
    id: 'rev-sample-1',
    completedJobId: 'cj-sample-1',
    workerId: 'wp-sample-1',
    reviewerId: 'demo-customer-1',
    reviewerName: 'Ananya Deshmukh (Sample)',
    rating: 5,
    comment: 'Sample Review: Punctual, explained every breaker circuit clearly, and left the panel neat and safe.',
    createdAt: '2026-11-21T10:00:00Z',
  },
  {
    id: 'rev-sample-2',
    completedJobId: 'cj-sample-2',
    workerId: 'wp-sample-3',
    reviewerId: 'demo-customer-1',
    reviewerName: 'Ananya Deshmukh (Sample)',
    rating: 5,
    comment: 'Sample Review: Clean finishing on wardrobe doors and transparent material estimate.',
    createdAt: '2026-11-26T11:00:00Z',
  },
];

export const SAMPLE_VERIFICATION_REQUESTS: VerificationRequest[] = [
  {
    id: 'vr-sample-1',
    workerId: 'wp-sample-2',
    workerName: 'Salim Ansari (Sample)',
    workerCode: 'KS-SAMPLE-102',
    profession: 'Plumber',
    documentType: 'skill_certificate',
    documentUrl: makeWorkSvg('ITI Plumbing Certificate (Sample)', 'Masked Demo Verification Document', '#0F2544', '#047857', 'SAMPLE DOC'),
    notes: 'ITI Plumbing trade skill certificate submitted for sample review.',
    status: 'pending_review',
    submittedAt: '2026-12-03T09:00:00Z',
  },
];

export const SAMPLE_REPORTS: ContentReport[] = [
  {
    id: 'rep-sample-1',
    reporterId: 'demo-customer-1',
    targetType: 'job',
    targetId: 'job-sample-3',
    targetLabel: 'Kitchen Sink Trap Replacement (Sample Report)',
    reason: 'Sample moderation item to demonstrate Admin review workflow.',
    status: 'open',
    createdAt: '2026-12-04T08:00:00Z',
  },
];

export const SAMPLE_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'notif-sample-1',
    userId: 'demo-worker-1',
    type: 'shortlisted',
    title: 'Shortlisted for 2BHK Electrical Panel Job',
    message: 'Ananya Deshmukh (Sample) shortlisted your application for the Baner electrical job.',
    link: '/dashboard/worker',
    isRead: false,
    createdAt: '2026-12-02T12:05:00Z',
  },
  {
    id: 'notif-sample-2',
    userId: 'demo-customer-1',
    type: 'application_received',
    title: 'New Job Application Received',
    message: 'Ramesh Kulkarni (Sample) applied to your 2BHK Flat Electrical Panel & Inverter Wiring job.',
    link: '/dashboard/customer',
    isRead: false,
    createdAt: '2026-12-02T09:15:00Z',
  },
];

export const SAMPLE_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 'log-sample-1',
    actorId: 'demo-admin-1',
    actorName: 'KAAM-SETU Trust Moderator (Demo)',
    action: 'Initialized hackathon sample evaluation workspace',
    entityType: 'system',
    entityId: 'demo-init',
    createdAt: '2026-12-01T08:00:00Z',
  },
];
