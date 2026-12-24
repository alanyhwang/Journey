import type { CrisisResource } from '@journey/backend/shared';

export function ResourceList({
  resources,
  className,
}: {
  resources: CrisisResource[];
  className: string;
}) {
  return (
    <ul className={className}>
      {resources.map((resource) => (
        <li key={resource.name} className="text-sm">
          <span className="font-bold">{resource.name}</span> ·{' '}
          {resource.url ? (
            <a
              href={resource.url}
              target="_blank"
              rel="noreferrer"
              className="text-meadow underline"
            >
              {resource.contact}
            </a>
          ) : (
            resource.contact
          )}
        </li>
      ))}
    </ul>
  );
}
