import { useEffect, useState, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap } from 'gsap';
import { useReveal } from '../hooks/useReveal';
import { splitTextReveal, magnetic, tilt3D, parallax, staggerEntrance } from '../lib/heavyAnimations';
import { lazy, Suspense } from 'react';
const Hero3D = lazy(() => import('../components/Hero3D'));
import { api } from '../api';

const STEPS = ['Received', 'Assigned', 'In Progress', 'Resolved'];

export default function Home() {
  const [stats, setStats] = useState(null);
  const location = useLocation();
  const heroRef = useRef(null);
  useReveal('.reveal', []);
  useEffect(() => {
    api.get('/stats/public').then(setStats).catch(() => setStats(null));
  }, []);
  useEffect(() => {
    if (location.hash) {
      const el = document.querySelector(location.hash);
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);
  useEffect(() => {
    if (!heroRef.current) return;
    const ctx = gsap.context(() => {
      const h1 = heroRef.current.querySelector('h1');
      if (h1) splitTextReveal(h1, { delay: 0.2 });
      gsap.fromTo(heroRef.current.querySelectorAll('.hero-anim'), { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.15, ease: 'power3.out', delay: 0.6 });
      // magnetic buttons
      heroRef.current.querySelectorAll('.btn').forEach((b) => magnetic(b, 0.25));
    }, heroRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    // 3D tilt on cards
    const cards = document.querySelectorAll('.card.reveal');
    const cleanups = Array.from(cards).map((c) => tilt3D(c, 12));
    // stagger entrance for grids
    document.querySelectorAll('.grid').forEach((g) => staggerEntrance(g, '.card', {}));
    return () => cleanups.forEach((fn) => fn && fn());
  }, [stats]);

  return (
    <div>
      <section style={{ padding: '72px 0 48px' }}>
        <div className="container" style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr', gap: 48, alignItems: 'center' }}>
          <div ref={heroRef}>
            <h1 className="hero-anim" style={{ fontSize: 46, lineHeight: 1.1, letterSpacing: '-1.5px', margin: '0 0 18px', fontWeight: 700 }}>
              Speak up. We’ll take it from here.
            </h1>
            <p className="hero-anim" style={{ fontSize: 17, color: 'var(--color-text-secondary)', marginBottom: 28, maxWidth: 520 }}>
              A simple and transparent platform to report issues, reach the right university authorities, and track every step toward resolution.
            </p>
            <div className="hero-anim" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link to="/submit" className="btn btn-primary">Submit a Complaint</Link>
              <Link to="/track" className="btn btn-secondary">Track Your Complaint</Link>
            </div>
          </div>
          <Suspense fallback={<div style={{ height: 420, display: 'grid', placeItems: 'center' }}><span className="spinner" /></div>}>
            <Hero3D />
          </Suspense>
        </div>
      </section>

      <section id="how" style={{ padding: '48px 0' }}>
        <div className="container">
          <h2 style={{ fontSize: 26, marginBottom: 8, textAlign: 'center' }}>How It Works</h2>
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', marginBottom: 32 }}>Three simple steps from issue to resolution.</p>
          <div className="grid grid-3">
            {[
              { t: 'Submit', d: 'Describe your issue and select a category.' },
              { t: 'Route', d: 'Your complaint is assigned to the appropriate department.' },
              { t: 'Resolve', d: 'Follow progress and receive status updates.' },
            ].map((c, i) => (
              <div className="card reveal" key={c.t} style={{ padding: 28 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-primary)', marginBottom: 10 }}>0{i + 1}</div>
                <h3 style={{ margin: '0 0 8px', fontSize: 18 }}>{c.t}</h3>
                <p style={{ color: 'var(--color-text-secondary)', margin: 0, fontSize: 14 }}>{c.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '48px 0' }}>
        <div className="container">
          <h2 style={{ fontSize: 26, marginBottom: 8, textAlign: 'center' }}>Why ResolveIT</h2>
          <div className="grid grid-3" style={{ marginTop: 24 }}>
            {[
              'Transparent status tracking from submission to resolution.',
              'Automatic routing to the right university department.',
              'Secure, role-based access for students, officers, and admins.',
              'Search, filter, and history for every complaint.',
              'In-app notifications on every status change.',
              'Accessible on desktop, tablet, and mobile.',
            ].map(b => (
              <div className="card reveal" key={b} style={{ padding: 20, fontSize: 14, color: 'var(--color-text-secondary)' }}>{b}</div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '48px 0' }}>
        <div className="container">
          <h2 style={{ fontSize: 26, marginBottom: 8, textAlign: 'center' }}>Complaint Categories</h2>
          <div className="grid grid-4" style={{ marginTop: 24 }}>
            {['IT Services', 'Facilities & Maintenance', 'Academic Affairs', 'Administration', 'Accounts & Finance', 'Student Support', 'Other'].map(c => (
              <div className="card reveal" key={c} style={{ padding: 18, textAlign: 'center', fontSize: 14, fontWeight: 500 }}>{c}</div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ padding: '48px 0' }}>
        <div className="container">
          <h2 style={{ fontSize: 26, marginBottom: 8, textAlign: 'center' }}>Platform at a glance</h2>
          <div className="grid grid-3" style={{ marginTop: 24, maxWidth: 720, margin: '24px auto 0' }}>
            {stats ? (
              <>
                <div className="card stat-card"><div className="label">Total complaints</div><div className="value">{stats.total}</div></div>
                <div className="card stat-card"><div className="label">Resolved</div><div className="value">{stats.resolved}</div></div>
                <div className="card stat-card"><div className="label">Departments</div><div className="value">{stats.departments}</div></div>
              </>
            ) : (
              <div className="empty-state" style={{ gridColumn: '1 / -1' }}>
                <h3>No data yet</h3>
                <p>Statistics will appear once complaints are submitted.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      <section style={{ padding: '48px 0' }}>
        <div className="container" style={{ maxWidth: 760 }}>
          <h2 style={{ fontSize: 26, marginBottom: 16, textAlign: 'center' }}>Frequently Asked Questions</h2>
          {[
            { q: 'Who can submit a complaint?', a: 'Any registered user — students, faculty, or staff — can submit a complaint.' },
            { q: 'How is my complaint routed?', a: 'It is automatically assigned to the department matching your selected category.' },
            { q: 'Can I track my complaint?', a: 'Yes. Use Track Complaint or your dashboard to follow status, remarks, and resolution.' },
            { q: 'Who can change a complaint status?', a: 'Only authorized department officers and administrators.' },
          ].map(f => (
            <div key={f.q} className="card" style={{ padding: 18, marginBottom: 10 }}>
              <div style={{ fontWeight: 600, marginBottom: 4 }}>{f.q}</div>
              <div style={{ color: 'var(--color-text-secondary)', fontSize: 14 }}>{f.a}</div>
            </div>
          ))}
        </div>
      </section>

      <section style={{ padding: '64px 0', background: 'var(--color-primary)', color: '#fff', marginTop: 32 }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <h2 style={{ color: '#fff', fontSize: 30, marginBottom: 12 }}>Ready to be heard?</h2>
          <p style={{ opacity: .9, marginBottom: 24 }}>Submit your concern in minutes. We’ll route it to the right team.</p>
          <Link to="/submit" className="btn" style={{ background: '#fff', color: 'var(--color-primary)' }}>Raise a Complaint</Link>
        </div>
      </section>
    </div>
  );
}