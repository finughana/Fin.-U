import { Link, NavLink } from 'react-router-dom';
import ThemeToggle from './ThemeToggle.jsx';
import { linksFor, tabsFor } from './nav.js';

const pill = ({ isActive }) =>
  `shrink-0 rounded-full border px-4 py-2 font-semibold ${isActive ? 'border-accent bg-tint text-accent' : 'border-line text-muted'}`;

export default function Header({ user, onSignup }) {
  const tabs = tabsFor(user).map(([to]) => to);
  const links = linksFor(user);
  // On a phone, the row under the logo holds only what the tab bar does not.
  const extra = links.filter(([to]) => !tabs.includes(to));
  return (
    <header className="glass sticky top-0 z-20 pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex max-w-6xl items-center gap-2 px-5 py-3">
        <Link to="/" className="font-display text-2xl font-extrabold text-accent">
          FIN. U
        </Link>
        <nav className="ml-auto hidden flex-wrap justify-end gap-1 md:flex">
          {links.map(([to, label]) => (
            <NavLink key={to} to={to} end className={pill}>
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <ThemeToggle />
          {!user && (
            <button
              onClick={onSignup}
              className="rounded-full bg-brand px-5 py-2 font-semibold text-on-brand"
            >
              Sign up
            </button>
          )}
        </div>
      </div>
      {extra.length > 0 && (
        <nav aria-label="More" className="flex gap-2 overflow-x-auto px-5 pb-3 md:hidden">
          {extra.map(([to, label]) => (
            <NavLink key={to} to={to} end className={pill}>
              {label}
            </NavLink>
          ))}
        </nav>
      )}
    </header>
  );
}
