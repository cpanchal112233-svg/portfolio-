import type { Project } from '../data/narrative'

function ProjectLink({
  href,
  label,
  accessibleName,
}: {
  href: string
  label: string
  accessibleName: string
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer noopener" aria-label={accessibleName}>
      {label}
    </a>
  )
}

export function ProjectCard({ project, index }: { project: Project; index: number }) {
  const number = String(index + 1).padStart(2, '0')

  return (
    <article className="project">
      <div className="project-top">
        <p className="project-kicker">
          <span>{number}</span>
          {project.eyebrow}
        </p>
        <p className="status">{project.status}</p>
      </div>
      <h3>{project.name}</h3>
      <p className="project-summary">{project.summary}</p>
      <p className="project-detail">{project.detail}</p>
      <ul className="chips">
        {project.stack.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      {project.live || project.source ? (
        <p className="project-links">
          {project.live ? (
            <ProjectLink
              href={project.live}
              label="Live site"
              accessibleName={`${project.name} live site, opens in a new tab`}
            />
          ) : null}
          {project.source ? (
            <ProjectLink
              href={project.source}
              label="GitHub"
              accessibleName={`${project.name} on GitHub, opens in a new tab`}
            />
          ) : null}
        </p>
      ) : null}
    </article>
  )
}
