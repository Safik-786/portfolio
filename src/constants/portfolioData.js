import {
  FaCss3,
  FaDocker,
  FaHtml5,
  FaJs,
  FaNodeJs,
  FaPython,
  FaReact,
} from 'react-icons/fa';
import {
  SiLangchain,
  SiMongodb,
  SiNestjs,
  SiNextdotjs,
  SiPostgresql,
  SiRedis,
  SiTailwindcss,
  SiTypescript,
} from 'react-icons/si';

export const detailedProjects = [
  {
    id: 1,
    title: 'DDocs',
    subtitle: 'AI-Powered Collaborative Document Editor',
    category: 'AI & LLMs',
    year: '2025',
    role: 'Full-Stack & AI Architect',
    impactMetric: '+30% document productivity',
    description:
      'Offline-first document editor with real-time collaboration, AI content editing, and intelligent task generation.',
    problem:
      'Remote teams needed a reliable collaborative editor that works seamlessly offline without losing edits while integrating contextual AI writing and task extraction.',
    solution:
      'Architected an IndexedDB offline-first layer with Dexie synced over Socket.IO, paired with a TipTap rich-text engine and LangChain LLM pipelines for contextual document Q&A and task generation.',
    longDescription:
      'Built an AI-powered document editor with offline-first support, seamless online synchronization, and real-time collaboration using Dexie, Socket.IO, and TipTap. Integrated AI-assisted content editing, contextual document chat, and intelligent task generation using LangChain and LLM APIs — boosting document productivity by 30% and enhancing team collaboration.',
    tech: ['Next.js', 'React', 'TipTap', 'LangChain', 'Socket.IO', 'Dexie', 'Prisma', 'NextAuth'],
    gradient: 'from-violet-600 via-purple-600 to-indigo-600',
    icon: '📝',
    image: 'https://images.unsplash.com/photo-1555421689-491a97ff2040?w=800&q=80',
    highlights: [
      { label: 'Productivity Lift', value: '+30%' },
      { label: 'Sync Mode', value: 'Offline-First' },
      { label: 'AI Engine', value: 'LangChain' },
    ],
    features: [
      'Offline-first persistence with seamless online sync via Dexie',
      'Real-time multi-cursor collaboration powered by Socket.IO',
      'Rich text block editing with TipTap editor',
      'AI-assisted content editing, rewriting & summarization',
      'Contextual document chat with LLM APIs',
      'Intelligent task generation directly from meeting notes',
    ],
  },
  {
    id: 2,
    title: 'Jobil',
    subtitle: 'Automated Job Discovery & Email Outreach',
    category: 'Productivity & CRM',
    year: '2024',
    role: 'Full-Stack Engineer',
    impactMetric: 'Automated 24/7 career monitoring',
    description:
      'Intelligent job discovery platform with CRM-style email campaigns, engagement tracking, and automated career-page monitoring.',
    problem:
      'Job seekers and recruiters waste hours manually checking company career pages and tracking cold outreach follow-ups across spreadsheets.',
    solution:
      'Built scheduled Node-Cron scrapers to detect fresh career-page postings in real time and connected them to a built-in Nodemailer CRM with open-rate tracking and automated follow-up sequences.',
    longDescription:
      'Built an intelligent job discovery and outreach platform with CRM-style email campaigns and engagement tracking including open rates and follow-up sequences. Implemented automated career-page monitoring via cron jobs to detect real-time job postings, significantly improving job discovery efficiency and outreach effectiveness.',
    tech: ['MongoDB', 'Express', 'React', 'Node.js', 'Node-Cron', 'Nodemailer', 'CRM'],
    gradient: 'from-emerald-600 via-teal-600 to-cyan-600',
    icon: '💼',
    image: 'https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&q=80',
    highlights: [
      { label: 'Monitoring', value: 'Cron Jobs' },
      { label: 'Tracking', value: 'Open & Clicks' },
      { label: 'Outreach', value: 'Auto Sequences' },
    ],
    features: [
      'Automated career-page monitoring via scheduled cron jobs',
      'Real-time new role detection & alerts',
      'CRM-style email campaign management',
      'Engagement tracking (open rates, clicks, replies)',
      'Automated multi-step follow-up email sequences',
      'Pipeline analytics dashboard',
    ],
  },
  {
    id: 3,
    title: 'Arogyam GridTech',
    subtitle: 'Elder-Care SaaS Platform',
    category: 'SaaS & Healthcare',
    year: '2025',
    role: 'Tech Lead (Team of 3)',
    impactMetric: '+40% UI speed • -60% access risk',
    description:
      'HIPAA-compliant elder-care SaaS platform with RBAC, scalable architecture, and a three-layered API structure.',
    problem:
      'Care providers needed a compliant, responsive platform to manage sensitive elder-care records with strict role permissions across nurses, families, and admins.',
    solution:
      'Led 3 interns to ship a three-layered API architecture with Next.js, TanStack Query caching, NextAuth, and granular RBAC + FBAC permission guards.',
    longDescription:
      'Led a cross-functional team of 3 interns to design and deliver a fully functional SaaS-based elder care platform in the healthcare domain, ensuring HIPAA-compliant data handling and secure patient workflows. Engineered a scalable architecture using Next.js, Tailwind CSS, and TanStack Query with a three-layered API structure, improving UI responsiveness by 40%. Implemented RBAC, FBAC, and NextAuth-based authentication, reducing unauthorized access risks by 60%.',
    tech: ['Next.js', 'Tailwind CSS', 'TanStack Query', 'NextAuth', 'RBAC', 'Jira'],
    gradient: 'from-blue-600 via-sky-500 to-cyan-500',
    icon: '🏥',
    image: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=800&q=80',
    highlights: [
      { label: 'UI Responsiveness', value: '+40%' },
      { label: 'Access Risk Cut', value: '-60%' },
      { label: 'Compliance', value: 'HIPAA Ready' },
    ],
    features: [
      'HIPAA-compliant data handling & patient workflows',
      'Granular RBAC & FBAC access control enforcement',
      'Three-layered API structure for maintainability',
      'NextAuth-based authentication & session hardening',
      'TanStack Query optimistic updates & caching',
      'Agile sprint leadership of 3 interns via Git & Jira',
    ],
  },
  {
    id: 4,
    title: 'Willow Sports',
    subtitle: 'Cricket E-Commerce Platform',
    category: 'E-Commerce & Infra',
    year: '2024',
    role: 'End-to-End Owner & DevOps',
    impactMetric: '-70% deployment effort',
    description:
      'End-to-end Australia-based cricket e-commerce with Docker CI/CD, Stripe, Afterpay, Twilio, and GA4 integrations.',
    problem:
      'An Australian cricket gear brand required a conversion-focused storefront supporting BNPL checkout, SMS order alerts, and zero-downtime Linux deployments.',
    solution:
      'Owned the full MERN storefront, integrated Stripe + Afterpay + Twilio + Brevo + GA4/Clarity, and automated Docker + Nginx CI/CD pipelines on Linux.',
    longDescription:
      'Owned end-to-end development and deployment of an Australia-based e-commerce platform, managing production infrastructure using Docker and Linux environments with full release ownership. Designed and implemented CI/CD pipelines reducing manual deployment effort by 70%. Integrated Stripe, Afterpay, Twilio, Brevo, Google Analytics (GA4), and Microsoft Clarity for payments, SMS notifications, and SEO performance.',
    tech: ['MongoDB', 'Express', 'React', 'Node.js', 'Docker', 'Nginx', 'Stripe', 'Afterpay', 'Twilio', 'GA4'],
    gradient: 'from-orange-500 via-amber-500 to-yellow-500',
    icon: '🏏',
    image: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800&q=80',
    highlights: [
      { label: 'Deploy Automation', value: '-70% Effort' },
      { label: 'Payments', value: 'Stripe + Afterpay' },
      { label: 'Infra', value: 'Docker + Nginx' },
    ],
    features: [
      'End-to-end production deployment with Docker & Nginx',
      'Automated CI/CD pipelines reducing deployment effort by 70%',
      'Dual Stripe & Afterpay payment gateway integration',
      'Twilio SMS notifications & Brevo email automation',
      'Google Analytics GA4 & Microsoft Clarity behavioral funnels',
      'Full Linux production infrastructure ownership',
    ],
  },
  {
    id: 5,
    title: 'Monoscrum',
    subtitle: 'AI-Powered Task Management System',
    category: 'Productivity & CRM',
    year: '2024',
    role: 'Full-Stack Developer',
    impactMetric: '+35% API speed • +25% team output',
    description:
      'High-performance MERN task management platform with Redis caching, WebSockets, Kanban, and AI features.',
    problem:
      'Growing product teams suffered from sluggish Kanban boards and stale task state during concurrent sprint planning sessions.',
    solution:
      'Engineered Redis read-through caching, TanStack Query state sync, and live WebSocket board broadcasting paired with AI sprint task assistance.',
    longDescription:
      'Built a high-performance AI-powered task management platform using the MERN stack; leveraged TanStack Query and Redis caching to improve API response times and data efficiency by 35%. Implemented scalable modules including Kanban Scrum boards, rich-text editing, and real-time collaboration features using WebSockets, improving team productivity and workflow visibility by 25%.',
    tech: ['MongoDB', 'Express', 'React', 'Node.js', 'TanStack Query', 'Redis', 'WebSockets', 'Kanban'],
    gradient: 'from-purple-600 via-fuchsia-600 to-pink-600',
    icon: '🤖',
    image: 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?w=800&q=80',
    highlights: [
      { label: 'API Speedup', value: '+35%' },
      { label: 'Team Productivity', value: '+25%' },
      { label: 'Realtime', value: 'WebSockets' },
    ],
    features: [
      'AI-powered task breakdown & sprint assistance',
      'Redis caching layer for 35% faster API responses',
      'Interactive Kanban Scrum boards with drag-and-drop',
      'Real-time collaboration via WebSockets',
      'Rich-text task specifications & comments',
      'Team velocity & workflow analytics',
    ],
  },
  {
    id: 6,
    title: 'QuickDesk',
    subtitle: 'AI-Powered Ticket Management System',
    category: 'AI & LLMs',
    year: '2025',
    role: 'AI & Backend/Frontend Engineer',
    impactMetric: '-30% ticket resolution time',
    description:
      'Intelligent ticket management with semantic search, AI classification, and automated response generation.',
    problem:
      'Support agents spent excessive time triaging incoming tickets manually and searching historical resolutions across disconnected threads.',
    solution:
      'Combined NestJS + React with LangChain, LLM APIs, and local @xenova/transformers embeddings to auto-classify tickets, surface similar solved issues, and draft replies.',
    longDescription:
      'Built an AI-powered ticket management platform with intelligent ticket classification, semantic search, and automated response generation using LangChain, LLM APIs, and local embeddings via @xenova/transformers. Developed a scalable React + NestJS architecture with AI-assisted workflow automation, reducing ticket resolution time by approximately 30% and improving support team productivity.',
    tech: ['React', 'NestJS', 'LangChain', 'LLM APIs', '@xenova/transformers', 'Generative AI'],
    gradient: 'from-rose-600 via-red-600 to-orange-600',
    icon: '🎫',
    image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&q=80',
    highlights: [
      { label: 'Resolution Time', value: '-30%' },
      { label: 'Embeddings', value: 'Local Transformers' },
      { label: 'Backend', value: 'NestJS' },
    ],
    features: [
      'Intelligent ticket auto-classification via LangChain',
      'Semantic similarity search with local @xenova/transformers embeddings',
      'Automated AI draft response generation',
      'Modular React + NestJS TypeScript architecture',
      'Rule + AI hybrid workflow routing',
      '30% reduction in average ticket resolution time',
    ],
  },
  {
    id: 7,
    title: 'Mental Load',
    subtitle: 'AI-Powered Family Management Platform',
    category: 'AI & LLMs',
    year: '2025',
    role: 'Full-Stack & AI Product Engineer',
    impactMetric: 'Zero-app SMS-first AI planner',
    description:
      'US-based AI platform that manages family calendars, daily tasks, and schedules entirely via SMS — powered by Claude AI, Twilio, and Stripe.',
    problem:
      'Busy US families experience app fatigue and dropped tasks when every household member has to install and update a separate scheduling app.',
    solution:
      'Created an SMS-native conversational assistant backed by Claude AI, Twilio bidirectional messaging, PostgreSQL/Prisma calendar state, and Stripe family subscriptions.',
    longDescription:
      'Mental Load is a US-based AI platform designed to eliminate the invisible cognitive burden of family organization. Families manage their entire calendar, daily tasks, and schedules through a natural SMS chatbot — no app required. Claude AI powers the intelligent planning engine, understanding family context and automating reminders, scheduling conflicts, and follow-ups. Twilio handles all SMS delivery and bidirectional chat, while Stripe manages subscription billing.',
    tech: ['Next.js', 'React', 'Claude AI', 'Twilio SMS', 'Stripe', 'Node.js', 'PostgreSQL', 'Prisma'],
    gradient: 'from-sky-500 via-blue-600 to-indigo-600',
    icon: '🧠',
    image: 'https://images.unsplash.com/photo-1609557927087-f9cf8e88de18?w=800&q=80',
    highlights: [
      { label: 'Interface', value: '100% SMS' },
      { label: 'Reasoning', value: 'Claude AI' },
      { label: 'Market', value: 'US Families' },
    ],
    features: [
      'SMS-first interface — manage family schedules entirely via text',
      'Claude AI chatbot for natural-language calendar & task planning',
      'Automated conflict detection & schedule resolution',
      'Twilio bidirectional SMS reminders & follow-ups',
      'Stripe subscription billing with multi-tier family plans',
      'Multi-member family sync with timezone-aware notifications',
    ],
  },
  {
    id: 8,
    title: 'Arogyam Call Agent',
    subtitle: 'AI Voice Calling System for Elder Care',
    category: 'SaaS & Healthcare',
    year: '2025',
    role: 'AI Voice & Cloud Engineer',
    impactMetric: 'Multilingual automated medication calls',
    description:
      'Automated AI voice agent that calls elders & patients at medication time using Exotel + Sarvam AI, integrated with the Arogyam GridTech platform.',
    problem:
      'Elderly patients often miss medication doses or struggle with smartphone notifications, requiring natural voice outreach in regional Indian languages.',
    solution:
      'Built a containerized Flask + PostgreSQL service on AWS EC2 integrating Exotel telephony with Sarvam AI voice agents synced live with Arogyam GridTech.',
    longDescription:
      'Arogyam Call Agent is an intelligent voice automation system built to solve medication non-adherence in elder care. When a patient’s medication time is reached, the system automatically triggers an outbound voice call via Exotel’s telephony API. Sarvam AI powers the voice interaction — speaking in natural language (including regional Indian languages) to confirm medication intake, answer basic health queries, and escalate to caregivers if no response is received.',
    tech: ['Python', 'Flask', 'Exotel', 'Sarvam AI', 'Docker', 'AWS EC2', 'REST APIs', 'PostgreSQL'],
    gradient: 'from-green-500 via-emerald-600 to-teal-700',
    icon: '📞',
    image: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef?w=800&q=80',
    highlights: [
      { label: 'Voice AI', value: 'Sarvam AI' },
      { label: 'Telephony', value: 'Exotel API' },
      { label: 'Hosting', value: 'Docker + EC2' },
    ],
    features: [
      'Automated outbound voice calls triggered on medication schedule',
      'Sarvam AI natural & regional Indian language voice agent',
      'Exotel telephony integration for reliable call delivery',
      'Real-time sync with Arogyam GridTech patient schedules',
      'Automatic caregiver escalation on missed/unanswered calls',
      'Containerized Flask service deployed on AWS EC2 with retry queues',
    ],
  },
];

export const detailedExperiences = [
  {
    id: 'stackdot-sde',
    role: 'Junior Web Developer',
    company: 'StackDot',
    companyUrl: 'https://stackdot.in/',
    period: 'Feb 2025 – Present',
    employmentType: 'Full-Time',
    location: 'Remote / India',
    logoType: 'stackdot',
    color: 'from-violet-500 to-purple-600',
    current: true,
    summary:
      'Delivering production-grade full-stack SaaS products, architecting client portals, and driving release quality across modern JavaScript and Python stacks.',
    outcomes: [
      'Shipped end-to-end features across multi-tenant web applications with zero regression rollbacks.',
      'Improved code quality through structured PR reviews, modular API design, and automated deployment workflows.',
      'Collaborated directly with product stakeholders to translate requirements into responsive UI & reliable backend APIs.',
    ],
    responsibilities: [
      'Full-stack development on production-grade SaaS products using React, Next.js, Node.js, and Django.',
      'Owned feature lifecycle from schema design and API contracts to frontend polish and production deployment.',
      'Participated in peer code reviews, performance profiling, and CI/CD release checklists.',
    ],
    techStack: ['React', 'Next.js', 'Node.js', 'Django', 'TypeScript', 'PostgreSQL', 'Docker'],
  },
  {
    id: 'arogyam-lead',
    role: 'Tech Lead',
    company: 'Arogyam GridTech',
    companyUrl: 'https://www.arogyamgrid.in/',
    period: 'Jan 2025 – Present',
    employmentType: 'Leadership / Product',
    location: 'India',
    logoType: 'arogyam',
    color: 'from-emerald-500 to-teal-600',
    current: true,
    summary:
      'Led a cross-functional engineering team of 3 interns to architect and launch a HIPAA-compliant elder-care SaaS platform and AI voice medication reminder agent.',
    outcomes: [
      'Boosted UI responsiveness by 40% via Next.js, TanStack Query caching, and a clean three-layered API architecture.',
      'Reduced unauthorized access risks by 60% by implementing NextAuth + Role-Based (RBAC) & Feature-Based (FBAC) access control.',
      'Integrated Sarvam AI + Exotel voice calling workflows for automated patient medication follow-ups.',
    ],
    responsibilities: [
      'Architected the Next.js + Tailwind CSS + TanStack Query frontend and three-layered backend API structure.',
      'Implemented HIPAA-conscious patient data workflows with strict RBAC and FBAC enforcement.',
      'Mentored 3 engineering interns using Git branching standards and Jira sprint planning.',
    ],
    techStack: ['Next.js', 'TanStack Query', 'NextAuth', 'RBAC/FBAC', 'Python', 'Sarvam AI', 'AWS EC2'],
  },
  {
    id: 'stackdot-intern',
    role: 'Web Developer Intern',
    company: 'StackDot',
    companyUrl: 'https://stackdot.in/',
    period: 'Aug 2024 – Jan 2025',
    employmentType: 'Internship',
    location: 'India',
    logoType: 'stackdot',
    color: 'from-blue-500 to-cyan-600',
    current: false,
    summary:
      'Transitioned from client-facing technical sales into full-time engineering execution — building, testing, and deploying production client applications.',
    outcomes: [
      'Owned end-to-end deployment for Willow Sports e-commerce, cutting manual release effort by 70% via Docker CI/CD.',
      'Contributed full-stack modules across multiple client engagements with Stripe, Twilio, and analytics integrations.',
    ],
    responsibilities: [
      'Built responsive React interfaces and RESTful Node.js/Express APIs backed by MongoDB and PostgreSQL.',
      'Configured Docker containers, Nginx reverse proxies, and Linux production servers.',
      'Worked across payments (Stripe, Afterpay), messaging (Twilio, Brevo), and telemetry (GA4, Clarity).',
    ],
    techStack: ['MongoDB', 'Express', 'React', 'Node.js', 'Docker', 'Nginx', 'Stripe'],
  },
  {
    id: 'stackdot-sales',
    role: 'Technical Sales Executive Intern',
    company: 'StackDot',
    companyUrl: 'https://stackdot.in/',
    period: 'Aug 2024 – Jan 2025',
    employmentType: 'Internship (Overlap)',
    location: 'India',
    logoType: 'stackdot',
    color: 'from-amber-500 to-orange-600',
    current: false,
    summary:
      'Bridged engineering and business growth by running outbound email campaigns, technical discovery calls, and client scoping.',
    outcomes: [
      'Developed sharp product-thinking and client empathy that directly informs UI/UX and feature prioritization today.',
      'Managed CRM outreach funnels and translated non-technical client needs into clear technical briefs.',
    ],
    responsibilities: [
      'Executed targeted email outreach campaigns and tracked engagement metrics.',
      'Conducted client communication and requirements discovery for web & SaaS projects.',
    ],
    techStack: ['CRM', 'Email Automation', 'Client Discovery', 'Product Scoping'],
  },
  {
    id: 'edunet-intern',
    role: 'Full-Stack Web Development Intern',
    company: 'Edunet Foundation',
    companyUrl: null,
    period: 'Dec 2023 – Feb 2024',
    employmentType: 'Internship',
    location: 'Remote',
    logoType: 'edunet',
    color: 'from-orange-500 to-amber-600',
    current: false,
    summary:
      'Completed an intensive mentorship-driven full-stack internship focused on clean MERN architecture, Git workflows, and agile delivery.',
    outcomes: [
      'Delivered end-to-end web modules across database modeling, REST APIs, and responsive UI components.',
      'Established disciplined agile sprint habits and clean component-driven engineering.',
    ],
    responsibilities: [
      'Built full-stack web applications covering authentication, CRUD APIs, and responsive UIs.',
      'Collaborated in mentored code reviews and sprint demos.',
    ],
    techStack: ['HTML5', 'CSS3', 'JavaScript', 'React', 'Node.js', 'MongoDB'],
  },
];

export const skillCatalog = [
  {
    name: 'React',
    category: 'Frontend & UI',
    level: 94,
    years: '2.5+ yrs',
    icon: FaReact,
    accent: 'text-sky-600',
    summary: 'Component architecture, custom hooks, performance tuning & interactive motion UIs.',
    usedIn: ['DDocs', 'Monoscrum', 'Willow Sports', 'QuickDesk'],
  },
  {
    name: 'Next.js',
    category: 'Frontend & UI',
    level: 92,
    years: '2+ yrs',
    icon: SiNextdotjs,
    accent: 'text-neutral-900',
    summary: 'SSR/App Router SaaS apps, NextAuth security, API routes & SEO-ready storefronts.',
    usedIn: ['Arogyam GridTech', 'DDocs', 'Mental Load'],
  },
  {
    name: 'TypeScript',
    category: 'Frontend & UI',
    level: 88,
    years: '2+ yrs',
    icon: SiTypescript,
    accent: 'text-blue-600',
    summary: 'Strict API contracts, shared domain types & maintainable full-stack codebases.',
    usedIn: ['Arogyam GridTech', 'QuickDesk', 'Mental Load'],
  },
  {
    name: 'Tailwind CSS',
    category: 'Frontend & UI',
    level: 95,
    years: '2.5+ yrs',
    icon: SiTailwindcss,
    accent: 'text-cyan-600',
    summary: 'Design systems, custom tokens, responsive bento grids & accessible states.',
    usedIn: ['Portfolio', 'Arogyam GridTech', 'DDocs'],
  },
  {
    name: 'JavaScript (ES6+)',
    category: 'Frontend & UI',
    level: 94,
    years: '3+ yrs',
    icon: FaJs,
    accent: 'text-amber-500',
    summary: 'Async patterns, browser APIs, IndexedDB/Dexie offline sync & DOM engineering.',
    usedIn: ['DDocs', 'Jobil', 'Monoscrum'],
  },
  {
    name: 'HTML5 & CSS3',
    category: 'Frontend & UI',
    level: 95,
    years: '3+ yrs',
    icon: FaHtml5,
    accent: 'text-orange-600',
    summary: 'Semantic landmarks, WCAG accessibility, CSS Grid/Flexbox & custom animations.',
    usedIn: ['All Web Projects'],
  },
  {
    name: 'Node.js & Express',
    category: 'Backend & APIs',
    level: 90,
    years: '2.5+ yrs',
    icon: FaNodeJs,
    accent: 'text-emerald-600',
    summary: 'Three-layered REST APIs, Socket.IO WebSockets, Node-Cron jobs & webhook handlers.',
    usedIn: ['Jobil', 'Willow Sports', 'Monoscrum', 'Mental Load'],
  },
  {
    name: 'NestJS',
    category: 'Backend & APIs',
    level: 84,
    years: '1.5+ yrs',
    icon: SiNestjs,
    accent: 'text-rose-600',
    summary: 'Modular enterprise TypeScript services, dependency injection & AI workflow APIs.',
    usedIn: ['QuickDesk'],
  },
  {
    name: 'Python & Flask',
    category: 'Backend & APIs',
    level: 85,
    years: '2+ yrs',
    icon: FaPython,
    accent: 'text-blue-700',
    summary: 'Voice AI microservices, telephony webhooks (Exotel) & backend automation.',
    usedIn: ['Arogyam Call Agent', 'StackDot SaaS'],
  },
  {
    name: 'LangChain & LLMs',
    category: 'AI & Voice',
    level: 88,
    years: '1.5+ yrs',
    icon: SiLangchain,
    accent: 'text-emerald-700',
    summary: 'Claude AI / LLM orchestration, semantic embeddings, Sarvam AI voice & RAG workflows.',
    usedIn: ['DDocs', 'QuickDesk', 'Mental Load', 'Arogyam Call Agent'],
  },
  {
    name: 'PostgreSQL',
    category: 'Databases & Cache',
    level: 86,
    years: '2+ yrs',
    icon: SiPostgresql,
    accent: 'text-indigo-600',
    summary: 'Relational schema design with Prisma, indexing, transactional integrity & multi-tenancy.',
    usedIn: ['Mental Load', 'Arogyam Call Agent', 'DDocs'],
  },
  {
    name: 'MongoDB',
    category: 'Databases & Cache',
    level: 89,
    years: '2.5+ yrs',
    icon: SiMongodb,
    accent: 'text-green-700',
    summary: 'Flexible document schemas, aggregation pipelines & e-commerce catalog modeling.',
    usedIn: ['Willow Sports', 'Jobil', 'Monoscrum'],
  },
  {
    name: 'Redis',
    category: 'Databases & Cache',
    level: 82,
    years: '1.5+ yrs',
    icon: SiRedis,
    accent: 'text-red-600',
    summary: 'High-throughput read caching, session state & 35% API latency reductions.',
    usedIn: ['Monoscrum'],
  },
  {
    name: 'Docker & Linux',
    category: 'DevOps & Cloud',
    level: 85,
    years: '2+ yrs',
    icon: FaDocker,
    accent: 'text-sky-600',
    summary: 'Containerized deployments, Nginx reverse proxies, AWS EC2 & CI/CD pipelines.',
    usedIn: ['Willow Sports', 'Arogyam Call Agent'],
  },
];

export const architectureLayers = [
  {
    layer: '01 · Presentation & Experience',
    color: 'border-amber-500/40 bg-amber-50/70',
    badge: 'UI / Client',
    items: ['React 19 & Next.js', 'TypeScript', 'Tailwind CSS', 'Framer Motion', 'TanStack Query', 'TipTap & Dexie'],
    outcome: 'Sub-second perceived latency, offline resilience & accessible interfaces.',
  },
  {
    layer: '02 · API, Auth & Realtime',
    color: 'border-emerald-600/35 bg-emerald-50/60',
    badge: 'Service Tier',
    items: ['Node.js / Express', 'NestJS', 'Python Flask / Django', 'Socket.IO / WebSockets', 'NextAuth + RBAC/FBAC'],
    outcome: 'Three-layered API isolation, 60% access risk reduction & live collaboration.',
  },
  {
    layer: '03 · AI, Voice & Automation',
    color: 'border-teal-600/35 bg-teal-50/60',
    badge: 'Intelligence',
    items: ['LangChain & Claude AI', 'Sarvam AI Voice', '@xenova/transformers', 'Twilio SMS & Exotel', 'Node-Cron'],
    outcome: 'Contextual RAG, SMS-native scheduling & multilingual healthcare voice calls.',
  },
  {
    layer: '04 · Data & Cloud Infrastructure',
    color: 'border-[#0a3d2e]/35 bg-white/75',
    badge: 'Persistence & Ops',
    items: ['PostgreSQL & Prisma', 'MongoDB', 'Redis Caching', 'Docker & Nginx', 'AWS EC2 & CI/CD'],
    outcome: '35% faster API reads via Redis & 70% lower deployment effort via Docker.',
  },
];

export const roadmapEras = [
  {
    id: 1,
    year: '2010 – 2018',
    shortLabel: 'Schooling',
    title: 'Completed Schooling',
    subtitle: 'Foundation Years',
    location: 'Odisha, India',
    mindset: 'Curiosity & Logical Foundations',
    description:
      'Built a strong foundation in Science & Mathematics, developing analytical thinking and structured problem-solving skills that shaped my engineering mindset.',
    skillsUnlocked: ['Mathematics', 'Analytical Reasoning', 'Scientific Method'],
    achievements: [
      'Excellence in Mathematics & Science',
      'Developed structured analytical thinking',
      'Strong academic foundation',
    ],
  },
  {
    id: 2,
    year: '2018 – 2020',
    shortLabel: '+2 CS',
    title: 'Completed +2 (Intermediate)',
    subtitle: 'Computer Science Focus',
    location: 'India',
    mindset: 'First Lines of Code',
    description:
      'Focused on Computer Science & Problem-Solving, where I discovered my passion for programming, algorithms, and building software from scratch.',
    skillsUnlocked: ['Programming Fundamentals', 'Logic Building', 'CS Core'],
    achievements: [
      'Computer Science specialization',
      'First programming projects',
      'Algorithmic problem-solving foundations',
    ],
  },
  {
    id: 3,
    year: '2020 – 2024',
    shortLabel: 'B.Tech CSE',
    title: 'B.Tech in Computer Science',
    subtitle: 'Engineering Degree',
    location: 'Bhubaneswar, India',
    mindset: 'Systems & Full-Stack Mastery',
    description:
      'Gained deep expertise in Programming, Full-Stack Web Development, Operating Systems, Databases, and Data Structures & Algorithms through coursework and real builds.',
    skillsUnlocked: ['DSA', 'DBMS', 'MERN Stack', 'System Design', 'Git'],
    achievements: [
      'Computer Science & Engineering degree',
      'Full-stack web development expertise',
      'DSA & system design mastery',
      'Multiple real-world project launches',
    ],
  },
  {
    id: 4,
    year: 'Dec 2023 – Feb 2024',
    shortLabel: 'Edunet',
    title: 'Full-Stack Intern',
    subtitle: 'Edunet Foundation',
    location: 'Remote',
    mindset: 'Industry Standards & Agile Delivery',
    description:
      'Worked on mentored web development projects, learning industry best practices, version control workflows, and how to ship scalable full-stack applications.',
    skillsUnlocked: ['Agile Sprints', 'REST APIs', 'Clean Git Workflows', 'Production UI'],
    achievements: [
      'Industry-standard development practices',
      'Agile methodology exposure',
      'Team collaboration & code reviews',
      'End-to-end mentored project delivery',
    ],
  },
  {
    id: 5,
    year: 'Aug 2024 – Jan 2025',
    shortLabel: 'StackDot Growth',
    title: 'Technical Sales & Web Dev Intern',
    subtitle: 'StackDot',
    location: 'India',
    mindset: 'Product Empathy Meets Engineering',
    description:
      'Paired hands-on web development with inside technical sales — learning client communication, email outreach systems, and how engineering drives business ROI.',
    skillsUnlocked: ['Client Discovery', 'Docker & Nginx', 'Stripe & Twilio', 'CI/CD'],
    achievements: [
      'Delivered Willow Sports e-commerce end-to-end',
      'Automated deployments (-70% manual effort)',
      'Mastered client communication & scoping',
    ],
  },
  {
    id: 6,
    year: 'Feb 2025 – Present',
    shortLabel: 'SDE & Lead',
    title: 'Junior Web Developer & Tech Lead',
    subtitle: 'StackDot & Arogyam GridTech',
    location: 'India (Remote)',
    mindset: 'Architecting AI & SaaS at Scale',
    description:
      'Building scalable SaaS platforms using React, Next.js, Node.js, and Python while leading cross-functional interns and shipping GenAI + Voice AI products.',
    skillsUnlocked: ['Next.js + RBAC', 'LangChain & Claude AI', 'Sarvam Voice AI', 'Team Leadership'],
    achievements: [
      'Tech Lead for HIPAA-ready Arogyam GridTech',
      'Built AI Voice Call Agent & Mental Load SMS AI',
      'Production SaaS feature ownership at StackDot',
    ],
    current: true,
  },
];

export const futureGoals = [
  {
    title: 'Senior Full-Stack Architect',
    horizon: '2026',
    desc: 'Designing distributed, high-throughput multi-tenant SaaS architectures with zero-downtime observability.',
  },
  {
    title: 'Production AI & Voice Systems',
    horizon: '2026',
    desc: 'Building reliable multi-agent LLM workflows, RAG pipelines, and multilingual voice interfaces.',
  },
  {
    title: 'Engineering Leadership',
    horizon: '2026–2027',
    desc: 'Mentoring engineers, establishing design systems, and leading product squads from zero to scale.',
  },
  {
    title: 'Open Source & Castack Ventures',
    horizon: 'Ongoing',
    desc: 'Shipping developer tools and impactful digital products with Castack.in and the open-source community.',
  },
];

export const contactFaqs = [
  {
    q: 'What kind of projects or roles are you open to?',
    a: 'I am open to full-time SDE / Full-Stack Developer roles as well as select freelance or consulting engagements for SaaS MVPs, AI integrations, and high-craft web applications.',
  },
  {
    q: 'What is your core tech stack?',
    a: 'My primary stack is React, Next.js, TypeScript, Tailwind CSS, Node.js / NestJS, Python (Flask/Django), PostgreSQL, MongoDB, Redis, Docker, and AI frameworks like LangChain, Claude AI, and Sarvam AI.',
  },
  {
    q: 'How quickly do you respond to inquiries?',
    a: 'I respond to all emails and project inquiries within 24 hours (IST / UTC+5:30). For urgent builds, include your target timeline in the form.',
  },
  {
    q: 'Can you integrate AI or Voice/SMS agents into an existing app?',
    a: 'Yes — I have shipped production LLM assistants (DDocs, QuickDesk), SMS AI planners (Mental Load via Twilio + Claude), and automated voice callers (Arogyam Call Agent via Exotel + Sarvam AI).',
  },
];

export const getProjectSlug = (title) =>
  title.toLowerCase().trim().replace(/\s+/g, '-');

export const findProjectBySlug = (slug) =>
  detailedProjects.find((p) => getProjectSlug(p.title) === slug);
