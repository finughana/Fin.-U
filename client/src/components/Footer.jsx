import { Link } from 'react-router-dom';
import { Mail, MessageCircle } from 'lucide-react';

const link = 'flex items-center gap-2 hover:underline';

export default function Footer() {
  return (
    <footer className="bg-brand text-on-brand">
      <div className="mx-auto grid max-w-6xl gap-8 px-5 py-12 sm:grid-cols-3">
        <div>
          <p className="font-display text-2xl font-extrabold">FIN. U</p>
          <p className="mt-2 text-on-brand">Building financial opportunities.</p>
        </div>
        <ul className="flex flex-col gap-2">
          <li>
            <Link className={link} to="/privacy">
              Privacy Policy
            </Link>
          </li>
          <li>
            <Link className={link} to="/terms">
              Terms and Conditions
            </Link>
          </li>
        </ul>
        <ul className="flex flex-col gap-3 break-all">
          <li>
            <a className={link} href="mailto:finughana@gmail.com">
              <Mail size={18} aria-hidden="true" /> finughana@gmail.com
            </a>
          </li>
          <li>
            <a
              className={link}
              href="https://whatsapp.com/channel/0029Vb9tql76LwHollHLa03X"
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} aria-hidden="true" /> WhatsApp Channel
            </a>
          </li>
        </ul>
      </div>
    </footer>
  );
}
