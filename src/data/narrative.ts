export type SectionId = 'about' | 'projects' | 'skills' | 'experience' | 'resume' | 'contact'

/** Pose the guide can hold. Section `emphasis` is the opening gesture for that section. */
export type Emphasis =
  | 'welcome'
  | 'point'
  | 'present'
  | 'reflect'
  | 'invite'
  | 'explain'
  | 'celebrate'
  | 'listen'
  | 'laptop'
  | 'confident'
  | 'idea'
  | 'point_up'
  | 'excited'
  | 'phone'
  | 'handshake'
  | 'casual_talk'

export const poseIds: readonly Emphasis[] = [
  'welcome',
  'point',
  'present',
  'reflect',
  'invite',
  'explain',
  'celebrate',
  'listen',
  'laptop',
  'confident',
  'idea',
  'point_up',
  'excited',
  'phone',
  'handshake',
  'casual_talk',
]

/** Mid-speech gesture beats. The presenter changes hands every few seconds while talking. */
export const gestureSequences: Record<SectionId, readonly Emphasis[]> = {
  about: ['welcome', 'explain', 'idea', 'casual_talk', 'confident'],
  projects: ['point', 'laptop', 'point_up', 'celebrate', 'excited'],
  skills: ['present', 'laptop', 'idea', 'explain', 'celebrate'],
  experience: ['reflect', 'explain', 'point_up', 'confident'],
  resume: ['present', 'confident', 'celebrate'],
  contact: ['invite', 'phone', 'handshake', 'welcome'],
}

export const idlePose: Emphasis = 'listen'

export type SectionMeta = {
  id: SectionId
  nav: string
  index: string
  title: string
  subtitle: string
  emphasis: Emphasis
}

export type Project = {
  name: string
  eyebrow: string
  summary: string
  detail: string
  stack: string[]
  status: string
  live?: string
  source?: string
}

export type SkillSet = {
  label: string
  items: string[]
}

export type TimelineItem =
  | {
      kind: 'role'
      title: string
      org: string
      dates: string
      points: string[]
    }
  | {
      kind: 'education'
      title: string
      org: string
      dates: string
      detail?: string
    }

export type Channel = {
  label: string
  value: string
  href: string
  detail: string
  external?: boolean
}

export const profile = {
  name: 'Chintan Panchal',
  role: 'Software Engineer & AI Product Builder',
  location: 'London, United Kingdom',
  email: 'chintanpanchal63@gmail.com',
  phone: '+44 7880 039122',
  phoneDisplay: '07880 039122',
  github: 'https://github.com/cpanchal112233-svg',
  linkedin: 'https://www.linkedin.com/in/uncodeworld-chintan',
  companyWebsite: 'https://www.uncodeworld.com',
  portfolioUrl: 'https://portfolio-pied-nu-0jzr70914a.vercel.app',
  githubTaruRepo: 'https://github.com/cpanchal112233-svg/TARU-',
  githubPortfolioRepo: 'https://github.com/cpanchal112233-svg/portfolio-',
  resumeHref: '/Chintan-Panchal-CV.pdf',
  resumeHtmlHref: '/Chintan-Panchal-Resume.html',
}

export const sections: SectionMeta[] = [
  {
    id: 'about',
    nav: 'About',
    index: '00',
    title: 'Introduction',
    subtitle: 'Full-stack and mobile products, from the data model to deploy.',
    emphasis: 'welcome',
  },
  {
    id: 'projects',
    nav: 'Work',
    index: '01',
    title: 'Selected work',
    subtitle: 'Systems I designed, built, and shipped.',
    emphasis: 'point',
  },
  {
    id: 'skills',
    nav: 'Skills',
    index: '02',
    title: 'Skills',
    subtitle: 'The toolkit I use when the work has to go live.',
    emphasis: 'present',
  },
  {
    id: 'experience',
    nav: 'Experience',
    index: '03',
    title: 'Experience',
    subtitle: 'Roles, delivery, and study.',
    emphasis: 'reflect',
  },
  {
    id: 'resume',
    nav: 'Resume',
    index: '04',
    title: 'Resume',
    subtitle: 'The same facts, as a print-ready CV.',
    emphasis: 'present',
  },
  {
    id: 'contact',
    nav: 'Contact',
    index: '05',
    title: 'Contact',
    subtitle: 'London time. Email is the fastest way to reach me.',
    emphasis: 'invite',
  },
]

export const sectionIds = sections.map((section) => section.id)

export const navSections = sections.filter((section) => section.id !== 'about')

export const projects: Project[] = [
  {
    name: 'TARU',
    eyebrow: 'Mobile',
    summary: 'AI personal health companion',
    detail:
      'Cross-platform iOS and Android app for organising health information, building habits, and supporting clearer conversations with clinicians. Firebase authentication, Cloud Firestore profiles, secure storage, and a production-ready mobile UI.',
    stack: ['Flutter', 'Dart', 'Firebase Auth', 'Cloud Firestore', 'Firebase Storage'],
    status: 'Shipped',
    source: 'https://github.com/cpanchal112233-svg/TARU-',
  },
  {
    name: 'ServeNow',
    eyebrow: 'Platform',
    summary: 'Field-service booking, dispatch, and invoicing',
    detail:
      'Booking, dispatch, invoicing, technician workflows, and completion reporting in one operational platform.',
    stack: ['Next.js', 'TypeScript', 'Prisma', 'PostgreSQL', 'Auth.js'],
    status: 'Shipped',
    live: 'https://serve-now-lemon.vercel.app',
    source: 'https://github.com/cpanchal112233-svg/serve-now',
  },
  {
    name: 'SmartClinic',
    eyebrow: 'Platform',
    summary: 'Clinic booking, portals, and queues',
    detail: 'Clinic flows covering booking, portals, and queues.',
    stack: ['Next.js', 'PostgreSQL', 'NextAuth'],
    status: 'Shipped',
    live: 'https://smart-clinic-seven-ebon.vercel.app',
    source: 'https://github.com/cpanchal112233-svg/Smart-clinic',
  },
  {
    name: 'StudioFlow',
    eyebrow: 'Platform',
    summary: 'Client portal for dashboards, files, and billing',
    detail: 'A client portal with dashboards, files, and billing.',
    stack: ['Next.js', 'NestJS', 'Supabase'],
    status: 'Shipped',
  },
  {
    name: 'RetailOS',
    eyebrow: 'Commerce',
    summary: 'E-commerce and loyalty',
    detail: 'Storefront through checkout, orders, campaigns, and rewards.',
    stack: ['Next.js', 'Prisma', 'PostgreSQL', 'Auth.js'],
    status: 'Shipped',
  },
  {
    name: 'uncodeworld',
    eyebrow: 'Studio',
    summary: 'Design and build studio site',
    detail: 'Marketing site for my studio, with motion craft and performance-conscious delivery.',
    stack: ['React', 'Vite', 'Tailwind', 'Framer Motion', 'Three.js'],
    status: 'Shipped',
    live: 'https://www.uncodeworld.com',
  },
]

export const skillSets: SkillSet[] = [
  {
    label: 'Front end',
    items: ['React', 'Next.js', 'TypeScript', 'JavaScript', 'HTML/CSS', 'Tailwind CSS', 'Vite'],
  },
  {
    label: 'Mobile & AI',
    items: ['Flutter', 'Dart', 'Firebase', 'Cloud Firestore', 'LLM product design'],
  },
  {
    label: 'Back end & data',
    items: ['Node.js', 'Prisma', 'PostgreSQL', 'MySQL', 'PHP', 'Laravel', 'REST APIs', 'Auth.js', 'NextAuth'],
  },
  {
    label: 'Cloud & delivery',
    items: ['AWS', 'Azure', 'Vercel', 'CI/CD', 'Git / GitHub', 'Testing'],
  },
  {
    label: 'Design',
    items: ['UI/UX', 'Photoshop', 'Illustrator', 'InDesign', 'Responsive web graphics'],
  },
]

export const certifications = [
  'AWS Certified Cloud Practitioner',
  'Google Ads Essential Training',
  'SEO Foundations',
  'Content Marketing Foundations',
  'Google Digital Unlocked — Fundamentals of Digital Marketing',
  'Agile Development',
]

export const timeline: TimelineItem[] = [
  {
    kind: 'role',
    title: 'Graphic Designer',
    org: 'UK Digi Tech Ltd',
    dates: 'June 2025 — Present · London area, United Kingdom',
    points: [
      'Design and deliver web-ready graphics and layouts with consistent branding, working closely with marketing and development.',
      'Optimise assets for performance and responsiveness across devices.',
      'Led design for a major client website; engagement rose roughly 25% with a measurable lift in lead generation.',
      'Adobe Creative Suite (Photoshop, Illustrator, InDesign).',
    ],
  },
  {
    kind: 'role',
    title: 'Assistant Manager',
    org: 'The Study Room Tuition Centre',
    dates: 'January 2023 — November 2023 · Greater London, United Kingdom',
    points: [
      'Ran day-to-day operations: schedules, parent and student communications, records, and enrolment.',
      'Supported hiring, training, and mentoring; assisted with budgeting.',
      'Programme and strategy input to improve learning outcomes.',
    ],
  },
  {
    kind: 'role',
    title: 'Web Developer Intern',
    org: 'The Study Room Tuition Centre',
    dates: 'June 2022 — January 2023 · London, United Kingdom',
    points: [
      'End-to-end contribution to an ERP-style system on Laravel, including data integration and UX decisions.',
      'PHP (Laravel), MySQL, and Apache — with testing, debugging, and hardening before release.',
      'Structured data gathering, then integrated datasets with integrity and clear access patterns.',
    ],
  },
  {
    kind: 'education',
    title: 'MSc Computer Science (industrial placement)',
    org: 'University of East London',
    dates: 'May 2021 — May 2023',
    detail: 'AI, cloud computing, big data, and advanced software engineering.',
  },
  {
    kind: 'education',
    title: 'BEng Computer Engineering',
    org: 'Silver Oak College of Engineering & Technology (GTU), Ahmedabad',
    dates: 'August 2016 — August 2020',
  },
]

export const channels: Channel[] = [
  {
    label: 'Email',
    value: profile.email,
    href: `mailto:${profile.email}`,
    detail: 'Fastest way to reach me',
  },
  {
    label: 'Phone',
    value: profile.phoneDisplay,
    href: `tel:${profile.phone}`,
    detail: 'UK, London time',
  },
  {
    label: 'GitHub',
    value: 'github.com/cpanchal112233-svg',
    href: profile.github,
    detail: 'TARU, ServeNow, SmartClinic, and this site',
    external: true,
  },
  {
    label: 'LinkedIn',
    value: 'linkedin.com/in/uncodeworld-chintan',
    href: profile.linkedin,
    detail: 'Roles, referrals, and recruiters',
    external: true,
  },
  {
    label: 'Studio',
    value: 'uncodeworld.com',
    href: profile.companyWebsite,
    detail: 'Design and build studio',
    external: true,
  },
]
