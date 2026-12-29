import { NavLink } from 'react-router-dom';
import { tabsFor } from './nav.js';

export default function BottomNav({ user }) {
  return (
    <nav
      aria-label="Main"
      className="glass fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col rounded-t-3xl px-2 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] md:hidden"
    >
      {tabsFor(user).map(([to, label, Icon]) => (
        <NavLink
          key={to}
          to={to}
          end
          className={({ isActive }) =>
            `flex min-w-0 flex-col items-center gap-1 rounded-2xl py-2 text-xs font-semibold ${isActive ? 'bg-tint text-accent' : 'text-muted'}`
          }
        >
          <Icon size={24} aria-hidden="true" />
          {label}
        </NavLink>
      ))}
    </nav>
  );
}
