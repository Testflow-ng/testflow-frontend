import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { ORG_NAME, ORG_PATH, PRODUCT_NAME_PUBLIC, PRODUCT_PATH } from '../../constants/products.js';
import Logo from '../Logo.jsx';
import { WAITLIST_EMAIL } from '../../features/waitlist/waitlist.js';
import { WHATSAPP_CHANNEL_URL } from '../../constants/social.js';
import { LOGIN_PATH, REGISTER_PATH } from '../../features/auth/paths.js';
import '../../pages/landing.css';

function LandingFooter({ tone = 'light' }) {
  return (
    <div className={`tfl tfl-footer-scope${tone === 'night' ? ' is-night' : ''}`}>
      <footer className="container footer">
        <div className="footer-top">
          <div className="footer-brand">
            <Link to="/" className="logo" aria-label="Testflow home">
              <span className="logo-chip"><Logo size={20} withWordmark={false} /></span>
              <span className="logo-word">Testflow</span>
            </Link>
            <p>Focused practice for students, schools and tutorial centres. Built by <Link to={ORG_PATH}>{ORG_NAME}</Link>.</p>
            <Link to={REGISTER_PATH} className="footer-cta">
              Start practising <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="footer-grid">
            <div>
              <h4>Explore</h4>
              <Link to="/#approach">Approach</Link>
              <Link to="/#paths">Students &amp; schools</Link>
              <Link to="/#subjects">Courses</Link>
              <Link to="/#how-it-works">How it works</Link>
              <Link to="/#faq">FAQs</Link>
            </div>
            <div>
              <h4>Account</h4>
              <Link to={REGISTER_PATH}>Get started</Link>
              <Link to={LOGIN_PATH}>Log in</Link>
              <Link to="/help">Help center</Link>
            </div>
            <div>
              <h4>Products</h4>
              <Link to={PRODUCT_PATH}>{PRODUCT_NAME_PUBLIC}</Link>
              <Link to="/ads">Advertise with TestFlow</Link>
              <Link to="/ads/terms">Advertising terms</Link>
              <Link to="/ads/rules">Ad content rules</Link>
            </div>
            <div>
              <h4>Company</h4>
              <Link to={ORG_PATH}>{ORG_NAME}</Link>
              <Link to={`${ORG_PATH}#team`}>Meet the team</Link>
              <Link to="/ui-kit">UI Kit</Link>
              <a href={WHATSAPP_CHANNEL_URL} target="_blank" rel="noopener noreferrer">WhatsApp channel</a>
              <a href={`mailto:${WAITLIST_EMAIL}`}>Contact us</a>
              <Link to="/privacy">Privacy</Link>
              <Link to="/terms">Terms</Link>
            </div>
          </div>
        </div>
        <div className="footer-mark" aria-hidden="true">Testflow</div>
        <div className="footer-bar">
          <span>© {new Date().getFullYear()} Testflow. All rights reserved.</span>
          <span className="footer-motto">Small steps. Real confidence.</span>
        </div>
      </footer>
    </div>
  );
}

export default LandingFooter;
