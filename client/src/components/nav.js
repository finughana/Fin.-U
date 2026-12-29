import {
  Banknote,
  ClipboardCheck,
  FileText,
  Home,
  LayoutDashboard,
  LogIn,
  PlusCircle,
  User,
  Wallet,
} from 'lucide-react';

const money = ['finance_officer', 'admin', 'super_admin'];

// Every page this person can open: [path, label, icon].
export function linksFor(user) {
  const role = user?.role;
  const customer = role === 'customer';
  const staff = Boolean(role) && !customer;
  return [
    ['/', 'Home', Home, true],
    ['/apply', 'Apply', PlusCircle, !staff],
    ['/applications', 'Applications', FileText, customer],
    ['/loans', 'My loans', Wallet, customer],
    ['/review', 'Review', ClipboardCheck, staff],
    ['/finance', 'Finance', Banknote, money.includes(role)],
    ['/dashboard', 'Dashboard', LayoutDashboard, money.includes(role)],
    ['/staff', 'Staff', User, role === 'super_admin'],
    ['/terms-settings', 'Loan terms', FileText, role === 'super_admin'],
    ['/account', 'Account', User, Boolean(user)],
    ['/login', 'Log in', LogIn, !user],
  ].filter((link) => link[3]);
}

// The phone tab bar holds up to four; Account or Log in is always last.
export function tabsFor(user) {
  const links = linksFor(user);
  return [...links.slice(0, -1).slice(0, 3), links.at(-1)];
}
