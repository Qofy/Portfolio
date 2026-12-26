import '../../styles/components/AboutSection.scss';
import { SectionMesh } from '../common/SectionMesh';
import { useRef } from 'react';

export function AboutSection() {
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section className="about" data-section="about" ref={sectionRef}>
      <SectionMesh />
      <div className="about-container">
        <div className="about-header">
          <h2>About Me</h2>
          <div className="header-line"></div>
        </div>

        <div className="about-content">
          <div className="about-text">
            <p>
              Hi, I'm Kofi Agyekum Safo, a Software Engineering graduate based in Germany, with a passion for building meaningful digital experiences, exploring emerging technologies, and transforming ideas into real-world solutions.
            </p>

            <p>
              I hold a bachelor's degree in Software Engineering from the University of Europe for Applied Sciences. My professional experience and personal projects span modern web development, artificial intelligence, API integration, and software architecture, with a strong focus on creating intuitive, scalable, and user-friendly applications.
            </p>

            <p>
              As a developer, I primarily work with React, Next.js, TypeScript, JavaScript, and Python. However, my curiosity extends beyond traditional software development. I actively explore artificial intelligence, machine learning, embedded systems, electronics, robotics, and game development.
            </p>

            <p>
              Beyond building software, I am also a YouTube content creator. I share my knowledge, development journey, practical programming concepts, and experiences building real-world applications with modern technologies and AI-powered development tools. I believe knowledge becomes more valuable when it is shared.
            </p>

            <p>
              I am equally passionate about entrepreneurship and developing technology-driven solutions that address everyday challenges, particularly within Africa's growing digital economy.
            </p>

            <p>
              For me, technology is more than a profession. It is a tool for creativity, innovation, education, and positive change.
            </p>

            <p>
              I am continuously learning, experimenting, and challenging myself to become a better engineer, creator, and problem solver.
            </p>

            <p className="about-goal">
              <strong>My goal is not simply to write code, but to build solutions that matter, share what I learn, and create a lasting impact.</strong>
            </p>

            <p className="focus-intro">
              My toolkit includes:
            </p>
            <ul className="focus-list">
              <li>React & Next.js for scalable, modern frontend applications</li>
              <li>TypeScript for robust, type-safe code</li>
              <li>Responsive design and CSS mastery</li>
              <li>State management with Redux and Context</li>
              <li>AI-assisted development with Claude and Codex</li>
            </ul>
          </div>

          <div className="about-stats">
            <div className="stat">
              <div className="stat-number">3</div>
              <div className="stat-label">Years of Experience</div>
            </div>
            <div className="stat">
              <div className="stat-number">20+</div>
              <div className="stat-label">Projects Completed</div>
            </div>
            <div className="stat">
              <div className="stat-number">15+</div>
              <div className="stat-label">Technologies</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
