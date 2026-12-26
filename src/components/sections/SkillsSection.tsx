import '../../styles/components/SkillsSection.scss';
import { SectionMesh } from '../common/SectionMesh';

const skillsData = [
  {
    category: 'Frontend Engineering',
    skills: [
      'React',
      'Next.js',
      'TypeScript',
      'JavaScript',
      'HTML5',
      'CSS3',
      'Tailwind CSS',
      'SCSS',
      'Shadcn/UI'
    ]
  },
  {
    category: 'State Management & Data Fetching',
    skills: [
      'Redux Toolkit',
      'Context API',
      'TanStack Query',
      'Axios',
      'Zod',
      'Formik'
    ]
  },
  {
    category: 'Backend & Databases',
    skills: [
      'Python',
      'Django',
      'Node.js',
      'REST APIs',
      'Firebase',
      'Supabase',
      'PostgreSQL'
    ]
  },
  {
    category: 'Testing & Quality',
    skills: [
      'Cypress',
      'Jest',
      'Unit Testing',
      'Integration Testing'
    ]
  },
  {
    category: 'Development & Deployment',
    skills: [
      'Git',
      'GitHub',
      'GitLab',
      'Docker',
      'Vercel',
      'CI/CD',
      'AWS',
      'Bun',
      'npm',
      'pnpm'
    ]
  },
  {
    category: 'AI & Emerging Technologies',
    skills: [
      'AI Integration',
      'Transformers.js',
      'AI-assisted Development',
      'Claude Code',
      'OpenAI Codex'
    ]
  }
];

export function SkillsSection() {
  return (
    <section className="skills" data-section="skills">
      <SectionMesh />
      <div className="skills-container">
        <div className="skills-header">
          <h2>/SKILLS & STACKS</h2>
          <p className="skills-subtitle">Technologies I work with</p>
        </div>

        <div className="skills-grid">
          {skillsData.map((skillGroup) => (
            <div key={skillGroup.category} className="skill-group">
              <h3 className="skill-category">{skillGroup.category}</h3>
              <div className="skill-list">
                {skillGroup.skills.map((skill) => (
                  <span key={skill} className="skill-tag">{skill}</span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
