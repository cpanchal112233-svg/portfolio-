import { useEffect, useRef, type ReactNode } from 'react'
import { GuideRail } from './components/GuideRail'
import { ProjectCard } from './components/ProjectCard'
import {
  certifications,
  channels,
  navSections,
  profile,
  projects,
  sectionIds,
  sections,
  skillSets,
  timeline,
  type Channel,
  type TimelineItem,
} from './data/narrative'
import { useActiveSection } from './hooks/useActiveSection'

function ScrollProgress() {
  const barRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const bar = barRef.current
    if (!bar) return

    const scroller = document.querySelector<HTMLElement>('[data-scroller]')

    const update = () => {
      const nested = scroller && scroller.scrollHeight > scroller.clientHeight + 2
      const max = nested
        ? scroller.scrollHeight - scroller.clientHeight
        : document.documentElement.scrollHeight - window.innerHeight
      const position = nested ? scroller.scrollTop : window.scrollY
      const value = max > 0 ? Math.min(1, Math.max(0, position / max)) : 0
      bar.style.transform = `scaleX(${value})`
    }

    update()
    scroller?.addEventListener('scroll', update, { passive: true })
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      scroller?.removeEventListener('scroll', update)
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])

  return <div className="nav-progress" ref={barRef} aria-hidden />
}

function Outbound({
  href,
  children,
  className,
  newTabLabel,
}: {
  href: string
  children: ReactNode
  className?: string
  newTabLabel: string
}) {
  return (
    <a className={className} href={href} target="_blank" rel="noreferrer noopener" aria-label={newTabLabel}>
      {children}
    </a>
  )
}

function TimelineEntry({ item }: { item: TimelineItem }) {
  return (
    <li className={item.kind === 'education' ? 'timeline-item is-study' : 'timeline-item'}>
      <h3>{item.title}</h3>
      <p className="timeline-org">{item.org}</p>
      <p className="timeline-dates">{item.dates}</p>
      <TimelineBody item={item} />
    </li>
  )
}

function TimelineBody({ item }: { item: TimelineItem }) {
  switch (item.kind) {
    case 'role':
      return (
        <ul className="timeline-points">
          {item.points.map((point) => (
            <li key={point}>{point}</li>
          ))}
        </ul>
      )
    case 'education':
      return item.detail ? <p className="timeline-detail">{item.detail}</p> : null
    default: {
      const exhaustive: never = item
      return exhaustive
    }
  }
}

function ContactCard({ channel }: { channel: Channel }) {
  const body = (
    <>
      <span className="contact-label">{channel.label}</span>
      <span className="contact-value">{channel.value}</span>
      <span className="contact-detail">{channel.detail}</span>
    </>
  )

  if (channel.external) {
    return (
      <Outbound
        className="contact-card"
        href={channel.href}
        newTabLabel={`${channel.label}, ${channel.value}. ${channel.detail}. Opens in a new tab`}
      >
        {body}
      </Outbound>
    )
  }

  return (
    <a className="contact-card" href={channel.href}>
      {body}
    </a>
  )
}

function App() {
  const activeId = useActiveSection(sectionIds, sections[0].id)
  const active = sections.find((section) => section.id === activeId) ?? sections[0]

  return (
    <div className="page">
      <a className="skip" href="#content">
        Skip to content
      </a>

      <header className="nav">
        <div className="nav-row">
          <a className="nav-brand" href="#about">
            <span className="monogram" aria-hidden>
              CP
            </span>
            <span className="nav-brand-long">{profile.name}</span>
            <span className="nav-brand-short">Chintan</span>
          </a>
          <nav aria-label="Sections">
            <ul className="nav-links">
              {navSections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} aria-current={active.id === section.id ? 'true' : undefined}>
                    {section.nav}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <Outbound className="nav-cv" href={profile.resumeHref} newTabLabel="Download CV, opens in a new tab">
            CV
          </Outbound>
        </div>
        <ScrollProgress />
      </header>

      <div className="layout">
        <main id="content" data-scroller>
          <section className="hero" id="about" aria-labelledby="profile-name">
            <p className="kicker">{profile.location}</p>
            <h1 id="profile-name">{profile.name}</h1>
            <p className="role">{profile.role}</p>
            <img
              className="hero-portrait"
              alt=""
              src="/actor/about.webp"
              width={760}
              height={1140}
              decoding="async"
              fetchPriority="high"
            />
            <p className="lede">
              I build reliable full-stack and mobile products end to end — from auth and data models
              through polished UI and cloud deploy.
            </p>
            <p className="availability">
              Open to software engineering roles and builder partnerships in the UK — hybrid, remote, or
              on-site.
            </p>
            <ul className="proof">
              <li>MSc Computer Science, University of East London</li>
              <li>AWS Certified Cloud Practitioner</li>
              <li>Shipped TARU, an AI health companion</li>
            </ul>
            <div className="actions">
              <Outbound
                className="btn btn-primary"
                href={profile.resumeHref}
                newTabLabel="Download CV as PDF, opens in a new tab"
              >
                Download CV
              </Outbound>
              <a className="btn btn-secondary" href={`mailto:${profile.email}`}>
                Email
              </a>
              <Outbound
                className="btn btn-secondary"
                href={profile.github}
                newTabLabel="Chintan Panchal on GitHub, opens in a new tab"
              >
                GitHub
              </Outbound>
              <Outbound
                className="btn btn-secondary"
                href={profile.linkedin}
                newTabLabel="Chintan Panchal on LinkedIn, opens in a new tab"
              >
                LinkedIn
              </Outbound>
            </div>
          </section>

          <section id="projects" aria-labelledby="projects-title">
            <header className="section-head">
              <p className="section-index">01</p>
              <h2 id="projects-title">Selected work</h2>
              <p>Systems I designed, built, and shipped.</p>
            </header>
            <div className="project-list">
              {projects.map((project, index) => (
                <ProjectCard key={project.name} project={project} index={index} />
              ))}
            </div>
          </section>

          <section id="skills" aria-labelledby="skills-title">
            <header className="section-head">
              <p className="section-index">02</p>
              <h2 id="skills-title">Skills</h2>
              <p>The toolkit I use when the work has to go live.</p>
            </header>
            <div className="skill-grid">
              {skillSets.map((group) => (
                <article className="skill" key={group.label}>
                  <h3>{group.label}</h3>
                  <ul className="chips">
                    {group.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <h3 className="block-label">Certifications</h3>
            <ul className="certs">
              {certifications.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <p className="note">
              LinkedIn top skills: dashboard building, branding, and product development.
            </p>
          </section>

          <section id="experience" aria-labelledby="experience-title">
            <header className="section-head">
              <p className="section-index">03</p>
              <h2 id="experience-title">Experience</h2>
              <p>Roles, delivery, and study.</p>
            </header>
            <ol className="timeline">
              {timeline.map((item) => (
                <TimelineEntry key={`${item.kind}-${item.title}`} item={item} />
              ))}
            </ol>
          </section>

          <section id="resume" aria-labelledby="resume-title">
            <header className="section-head">
              <p className="section-index">04</p>
              <h2 id="resume-title">Resume</h2>
              <p>Print-ready A4, with the links left clickable.</p>
            </header>
            <div className="resume-panel">
              <p className="resume-name">Chintan Panchal — Software Engineer</p>
              <p className="resume-meta">
                MSc Computer Science · AWS Certified Cloud Practitioner · London, UK
              </p>
              <p>
                Full-stack and mobile engineer with ERP delivery experience and shipped AI-powered
                health and web products.
              </p>
              <p className="resume-stack">
                React · Next.js · TypeScript · Node.js · Flutter · Firebase · Laravel · PostgreSQL · AWS
              </p>
              <div className="actions">
                <Outbound
                  className="btn btn-primary"
                  href={profile.resumeHref}
                  newTabLabel="Download CV as PDF, opens in a new tab"
                >
                  Download CV (PDF)
                </Outbound>
                <Outbound
                  className="btn btn-secondary"
                  href={profile.resumeHtmlHref}
                  newTabLabel="View HTML resume, opens in a new tab"
                >
                  View HTML resume
                </Outbound>
              </div>
            </div>
          </section>

          <section id="contact" aria-labelledby="contact-title">
            <header className="section-head">
              <p className="section-index">05</p>
              <h2 id="contact-title">Contact</h2>
              <p>London, United Kingdom. Email is the fastest way to reach me.</p>
            </header>
            <div className="contact-grid">
              {channels.map((channel) => (
                <ContactCard key={channel.label} channel={channel} />
              ))}
            </div>
          </section>

          <footer className="site-footer">
        <div className="footer-inner">
          <p className="footer-name">{profile.name}</p>
          <p>Software Engineer · {profile.location}</p>
          <ul className="footer-links">
            <li>
              <Outbound href={profile.resumeHref} newTabLabel="Resume PDF, opens in a new tab">
                Resume
              </Outbound>
            </li>
            <li>
              <Outbound href={profile.github} newTabLabel="GitHub profile, opens in a new tab">
                GitHub
              </Outbound>
            </li>
            <li>
              <Outbound href={profile.linkedin} newTabLabel="LinkedIn profile, opens in a new tab">
                LinkedIn
              </Outbound>
            </li>
            <li>
              <Outbound href={profile.companyWebsite} newTabLabel="uncodeworld, opens in a new tab">
                uncodeworld
              </Outbound>
            </li>
          </ul>
        </div>
          </footer>
        </main>

        <GuideRail section={active} />
      </div>
    </div>
  )
}

export default App
