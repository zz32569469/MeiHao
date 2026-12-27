import VisitorCounter from "./VisitorCounter";
import EmailPanel from "./EmailPanel";

export const SOCIAL_LINKS = [{ label: "GITHUB", href: "https://github.com/zz32569469" }];

export function SiteLinks() {
  return (
    <ul className="flex flex-wrap gap-x-2 gap-y-2 text-xs">
      <li>
        <EmailPanel />
      </li>
      {SOCIAL_LINKS.map((link) => (
        <li key={link.label}>
          <a
            href={link.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center px-2 text-accent hover:text-accent-strong"
          >
            [ {link.label} ]
          </a>
        </li>
      ))}
    </ul>
  );
}

export default function SiteFooter() {
  return (
    <footer className="border-t-4 border-line">
      <div className="mx-auto flex max-w-4xl flex-col gap-4 px-6 py-6 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <p className="text-xs text-muted">© {new Date().getFullYear()} MeihAO</p>
        <VisitorCounter />
        <SiteLinks />
      </div>
    </footer>
  );
}
