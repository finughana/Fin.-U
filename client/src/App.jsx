import { useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Outlet, Route, Routes } from 'react-router-dom';
import { api } from './api.js';
import SignupModal from './components/SignupModal.jsx';
import BottomNav from './components/BottomNav.jsx';
import Header from './components/Header.jsx';
import LegalPage from './features/public/LegalPage.jsx';
import { privacy, terms } from './features/public/legal.js';
import Footer from './components/Footer.jsx';
import Home from './features/public/Home.jsx';
import AuthForm, { forms } from './features/auth/AuthForm.jsx';
import Account from './features/auth/Account.jsx';
import Apply from './features/loans/Apply.jsx';
import Review from './features/review/Review.jsx';
import MyLoans from './features/loans/MyLoans.jsx';
import Finance from './features/admin/Finance.jsx';
import Terms from './features/admin/Terms.jsx';
import Dashboard from './features/admin/Dashboard.jsx';
import Staff from './features/admin/Staff.jsx';
import Applications from './features/loans/Applications.jsx';

const Page = () => (
  <div className="mx-auto max-w-5xl px-5 py-12">
    <Outlet />
  </div>
);

export default function App() {
  const [session, setSession] = useState({ loading: true });
  const load = useCallback(() => {
    setSession({ loading: true });
    api.me().then(
      ({ user }) => setSession({ user }),
      (err) => setSession({ error: err.status === 401 ? null : err.message }),
    );
  }, []);
  useEffect(load, [load]);
  const { user, loading, error } = session;
  const [signup, setSignup] = useState(false);
  // Greet a signed-out visitor once per browser tab, on the home page only.
  useEffect(() => {
    if (loading || user || error || window.location.pathname !== '/') return;
    try {
      if (sessionStorage.getItem('signup-seen')) return;
      sessionStorage.setItem('signup-seen', '1');
    } catch {
      return;
    }
    setSignup(true);
  }, [loading, user, error]);
  const setUser = (next) => setSession({ user: next });

  return (
    <BrowserRouter>
      <div className="flex min-h-screen flex-col pb-[calc(5rem+env(safe-area-inset-bottom))] text-ink md:pb-0">
        <Header user={user} onSignup={() => setSignup(true)} />
        <SignupModal open={signup && !user} onClose={() => setSignup(false)} />
        <main className="w-full flex-1">
          {loading && <p role="status">Loading…</p>}
          {error && (
            <p role="alert">
              {error}{' '}
              <button onClick={load} className="underline">
                Try again
              </button>
            </p>
          )}
          {!loading && !error && (
            <Routes>
              <Route path="/" element={<Home user={user} />} />
              <Route
                path="/privacy"
                element={<LegalPage title="Privacy Policy" sections={privacy} />}
              />
              <Route
                path="/terms"
                element={<LegalPage title="Terms and Conditions" sections={terms} />}
              />
              <Route element={<Page />}>
                <Route
                  path="/account"
                  element={<Account user={user} onLogout={() => setUser()} />}
                />
                {Object.keys(forms)
                  .filter((action) => action !== 'password')
                  .map((action) => (
                    <Route
                      key={action}
                      path={`/${action}`}
                      element={<AuthForm key={action} action={action} onLogin={setUser} />}
                    />
                  ))}
                <Route path="/review" element={<Review user={user} />} />
                {user?.role === 'customer' && <Route path="/loans" element={<MyLoans />} />}
                {['finance_officer', 'admin', 'super_admin'].includes(user?.role) && (
                  <Route path="/finance" element={<Finance user={user} />} />
                )}
                {user?.role === 'super_admin' && (
                  <Route path="/terms-settings" element={<Terms />} />
                )}
                {['finance_officer', 'admin', 'super_admin'].includes(user?.role) && (
                  <Route path="/dashboard" element={<Dashboard />} />
                )}
                {user?.role === 'super_admin' && (
                  <Route path="/staff" element={<Staff user={user} />} />
                )}
                <Route path="/apply" element={<Apply user={user} />} />
                <Route path="/applications" element={<Applications user={user} />} />
              </Route>
              <Route path="*" element={<p>Page not found.</p>} />
            </Routes>
          )}
        </main>
        <Footer />
        <BottomNav user={user} />
      </div>
    </BrowserRouter>
  );
}
