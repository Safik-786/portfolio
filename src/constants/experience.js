import { FaAngular, FaBootstrap, FaCss3, FaHtml5, FaJava, FaJs, FaNodeJs, FaPython, FaReact, FaGithub, FaDocker, FaAws } from "react-icons/fa";
import { SiMongodb, SiMysql, SiNextdotjs, SiTypescript, SiRedis, SiPostgresql } from "react-icons/si";

export const skills = [
    { name: 'HTML5', icon: FaHtml5, color: 'from-orange-500 to-red-500', iconColor: 'text-[#E34F26]', category: 'frontend' },
    { name: 'CSS3', icon: FaCss3, color: 'from-blue-500 to-cyan-500', iconColor: 'text-[#1572B6]', category: 'frontend' },
    { name: 'JavaScript', icon: FaJs, color: 'from-yellow-400 to-yellow-600', iconColor: 'text-[#F7DF1E]', category: 'frontend' },
    { name: 'TypeScript', icon: SiTypescript, color: 'from-blue-500 to-blue-700', iconColor: 'text-[#3178C6]', category: 'frontend' },
    { name: 'React', icon: FaReact, color: 'from-cyan-400 to-blue-500', iconColor: 'text-[#61DAFB]', category: 'frontend' },
    { name: 'Next.js', icon: SiNextdotjs, color: 'from-gray-700 to-gray-900', iconColor: 'text-white', category: 'frontend' },
    { name: 'Node.js', icon: FaNodeJs, color: 'from-green-500 to-emerald-600', iconColor: 'text-[#339933]', category: 'backend' },
    { name: 'Python', icon: FaPython, color: 'from-blue-400 to-yellow-400', iconColor: 'text-[#3776AB]', category: 'backend' },
    { name: 'MongoDB', icon: SiMongodb, color: 'from-green-600 to-emerald-500', iconColor: 'text-[#47A248]', category: 'database' },
    { name: 'PostgreSQL', icon: SiPostgresql, color: 'from-blue-700 to-indigo-700', iconColor: 'text-[#4169E1]', category: 'database' },
    { name: 'Redis', icon: SiRedis, color: 'from-red-600 to-rose-600', iconColor: 'text-[#DC382D]', category: 'database' },
    { name: 'Docker', icon: FaDocker, color: 'from-blue-500 to-sky-600', iconColor: 'text-[#2496ED]', category: 'devops' },
];

export const experiences = [
    {
        role: 'Junior Web Developer',
        company: 'StackDot',
        companyUrl: 'https://stackdot.in/',
        period: 'February 2025 – Present',
        logoType: 'stackdot',
        color: 'from-violet-500 to-purple-600',
        responsibilities: [
            'Full-stack development on production-grade SaaS products',
            'Junior SDE — feature development, code reviews & deployments',
        ],
        current: true
    },
    {
        role: 'Tech Lead',
        company: 'Arogyam GridTech',
        companyUrl: 'https://www.arogyamgrid.in/',
        period: 'Jan 2025 – Present',
        logoType: 'arogyam',
        color: 'from-emerald-500 to-teal-600',
        responsibilities: [
            'Led a cross-functional team to build an elder-care SaaS platform',
            'Architected scalable Next.js + TanStack Query + RBAC system',
        ],
        current: true
    },
    {
        role: 'Web Developer Intern',
        company: 'StackDot',
        companyUrl: 'https://stackdot.in/',
        period: 'August 2024 – January 2025',
        logoType: 'stackdot',
        color: 'from-blue-500 to-cyan-600',
        responsibilities: [
            'Full-stack development — system design, building, testing & deploying',
            'Contributed to client-facing features across multiple projects',
        ]
    },
    {
        role: 'Full-Stack Web Development Intern',
        company: 'Edunet Foundation',
        companyUrl: null,
        period: 'Dec 2023 – Feb 2024',
        logoType: 'edunet',
        color: 'from-orange-500 to-amber-600',
        responsibilities: [
            'Developed full-stack web applications in a structured mentorship program',
            'Gained hands-on experience across frontend, backend & database layers',
        ]
    }
];
