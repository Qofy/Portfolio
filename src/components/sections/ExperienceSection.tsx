import '../../styles/components/ExperienceSection.scss';
import { SectionMesh } from '../common/SectionMesh';

interface Experience {
  company: string;
  role: string;
  period: string;
  summary: string;
  highlights: string[];
  technologies?: string[];
  projects?: string;
}

const experiences: Experience[] = [
  {
    company: 'Independent Projects',
    role: 'Independent Software Developer & Tech Content Creator',
    period: 'Ongoing',
    summary:
      'Designing and developing software applications while sharing practical programming knowledge, emerging technologies, and real-world development experiences through YouTube.',
    highlights: [
      'Developing modern web applications using React, Next.js, TypeScript, and Python.',
      'Building AI-powered solutions and integrating machine learning capabilities into applications.',
      'Exploring e-commerce platforms, marketplaces, automation, and software architecture.',
      'Creating programming tutorials and project-based educational content.',
      'Exploring embedded systems, electronics, and robotics through hands-on experimentation.'
    ],
    technologies: ['React', 'Next.js', 'TypeScript', 'Python', 'AI Integration'],
    projects: 'NutriScan, KANTA, Northline and Job Pilot AI'
  },
  {
    company: 'Intuivo OÜ',
    role: 'Software Engineering Intern — Frontend Development',
    period: 'Sep 2025 – Mar 2026',
    summary:
      'Contributed to the development, testing, and maintenance of modern web applications, with a focus on frontend engineering, user experience, and software quality.',
    highlights: [
      'Developed responsive and reusable frontend components using modern JavaScript frameworks and TypeScript.',
      'Integrated REST APIs and managed frontend data flows.',
      'Worked with backend services built using Node.js, NestJS, and Python.',
      'Implemented automated end-to-end testing using Cypress.',
      'Identified, debugged, and resolved application issues to improve reliability and usability.',
      'Collaborated within a professional development environment using Git, GitHub, and GitLab.'
    ],
    technologies: ['React', 'Svelte', 'TypeScript', 'JavaScript', 'REST APIs', 'Cypress', 'Git', 'GitHub', 'GitLab']
  },
  {
    company: 'theSOFTtribe Ltd',
    role: 'Frontend Developer',
    period: 'Mar 2022 – Jul 2023',
    summary:
      'Contributed to the development of user-focused web applications, translating business requirements into functional and accessible digital experiences.',
    highlights: [
      'Developed and maintained frontend interfaces using modern web technologies.',
      'Created responsive and user-friendly web layouts.',
      'Translated design requirements into functional web interfaces.',
      'Identified and resolved frontend issues.',
      'Contributed to improving application usability and maintainability.'
    ]
  }
];

export function ExperienceSection() {
  return (
    <section className="experience" data-section="experience">
      <SectionMesh />
      <div className="experience-container">
        <div className="experience-header">
          <h2>/EXPERIENCE</h2>
          <span className="experience-badge">Professional &amp; Independent Experience</span>
        </div>

        <div className="experience-stage">
          <div className="experience-list">
            {experiences.map((exp) => (
              <div key={exp.company} className="experience-item">
                <div className="experience-info">
                  <h3 className="company-name">{exp.company}</h3>
                  <p className="job-role">{exp.role}</p>
                  <p className="job-description">{exp.summary}</p>
                  <ul className="experience-highlights">
                    {exp.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                  {exp.technologies && (
                    <p className="experience-tech">
                      <strong>Technologies:</strong> {exp.technologies.join(', ')}
                    </p>
                  )}
                  {exp.projects && (
                    <p className="experience-tech">
                      <strong>Selected projects:</strong> {exp.projects}
                    </p>
                  )}
                </div>
                <div className="experience-period">{exp.period}</div>
              </div>
            ))}
          </div>
          <div className="experience-doors" aria-hidden="true">
            <div className="experience-door experience-door--left" />
            <div className="experience-door experience-door--right" />
          </div>
        </div>
      </div>
    </section>
  );
}
