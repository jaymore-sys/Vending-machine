// P00 Sign in (simulated): any account saved in this browser; no real authentication.
import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, Navigate } from 'react-router';
import { Eye, EyeOff, LogIn, Cpu, IndianRupee } from 'lucide-react';
import { useApp } from '../state/app';
import { db } from '../data/db';
import { Button, Checkbox, Sim } from '../components/ui';
import { Field, Input } from '../components/forms';
import { homeFor, roleName } from '../components/layout';
import { gsap, t, E, shake, splitHeadline, tiltRise, reduced, afterBoot } from '../motion';
import { inrCompact, num } from '../lib/format';


export default function Login() {
  const { user, signIn } = useApp(); const nav = useNavigate();
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false); const [remember, setRemember] = useState(true);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [fails, setFails] = useState(0); const [lockedUntil, setLockedUntil] = useState(0);
  const root = useRef<HTMLDivElement>(null), h = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    document.title = 'Sign in · VendTech24';
    const r = root.current, hd = h.current;
    afterBoot(() => {
      splitHeadline(hd, 'Welcome back');
      if (!r || reduced()) return;
      gsap.fromTo(r.querySelector('.login__art'), { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.9, ease: E.outStrong });
      tiltRise(r.querySelectorAll('.login__tile'), { delay: 0.35, stagger: 0.1 });
      gsap.fromTo(r.querySelectorAll('.login__form > *:not(h1)'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: E.out, stagger: 0.05, delay: 0.2 });
    });
  }, []);
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const today = db.orders.filter(o => Date.parse(o.created_at) >= new Date().setHours(0, 0, 0, 0) && o.payments.some(p => p.status === 'captured')).reduce((a, o) => a + o.total_paise, 0);
  const online = db.machines.filter(m => m.connectivity === 'online').length;
  const accounts = db.users.filter(u => u.status === 'active');
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (Date.now() < lockedUntil) { setErr(`Too many attempts. Try again in ${Math.ceil((lockedUntil - Date.now()) / 1000)} s.`); shake(form.current); return; }
    const u = db.users.find(x => x.email.toLowerCase() === email.trim().toLowerCase());
    const bad = !u ? 'No account uses that email.' : u.status !== 'active' ? `This account is ${u.status}. Ask an Administrator.` : pw.length < 6 ? 'Password must be at least 6 characters.' : '';
    if (bad) { const f = fails + 1; setFails(f); if (f >= 5) { setLockedUntil(Date.now() + 60000); setFails(0); } setErr(f >= 5 ? 'Too many attempts — locked for 60 s.' : bad); shake(form.current); return; }
    setBusy(true); setErr('');
    setTimeout(() => {
      const done = () => { signIn(u!.role, u!.id); nav(homeFor(u!.role), { replace: true }); };
      if (reduced() || !root.current) return done();
      gsap.to(root.current, { opacity: 0, scale: 0.985, duration: t(0.4), ease: E.in, onComplete: done });
    }, 600);
  };
  return <div ref={root} className="login">
    <section className="login__art" aria-hidden>
      <span className="brand"><img className="brand__img brand__img--lg" src="/brand/valencia-nutrition.webp" alt="Valencia Nutrition" width="480" height="167" data-brand-target /></span>
      <p className="login__pitch">Every machine, slot and rupee — <em>in one calm view.</em></p>
      {db.machines.length > 0 && <div className="login__tiles">
        <div className="login__tile login__tile--hot"><span className="row"><Cpu size={16} />Machines online</span><b style={{ fontSize: 28 }}>{num(online)} / {db.machines.length}</b><small>Across your fleet</small></div>
        <div className="login__tile"><span className="row"><IndianRupee size={16} />Sales today</span><b style={{ fontSize: 28 }}>{inrCompact(today)}</b><small>UPI payments</small></div>
      </div>}
    </section>
    <main className="login__main">
      <form ref={form} className="login__form" onSubmit={submit} noValidate>
        <h1 ref={h}>Welcome back</h1>
        <p className="muted">Sign in to manage machines, stock and sales. <Sim what="Simulated sign-in" /></p>
        {accounts.length > 1 && <div><span className="field__label" id="acc-l">Accounts on this browser</span><div className="rolecards" role="group" aria-labelledby="acc-l" style={{ marginTop: 6 }}>{accounts.slice(0, 6).map(u => <button key={u.id} type="button" className="rolecard" aria-pressed={email === u.email} onClick={() => { setEmail(u.email); setErr(''); }}><b className="ellipsis">{u.full_name}</b><small>{roleName(u.role)}</small></button>)}</div></div>}
        <Field label="Email" required error={err && !err.startsWith('Password') ? err : null}><Input type="email" autoComplete="username" placeholder="you@company.com" value={email} invalid={!!err && !err.startsWith('Password')} onChange={e => { setEmail(e.target.value); setErr(''); }} /></Field>
        <Field label="Password" required error={err.startsWith('Password') ? err : null}><span className="inwrap"><Input type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} invalid={err.startsWith('Password')} onChange={e => { setPw(e.target.value); setErr(''); }} style={{ paddingLeft: 14, paddingRight: 40 }} /><button type="button" className="inwrap__clear" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></Field>
        <label className="row" style={{ fontSize: 13, fontWeight: 500 }}><Checkbox checked={remember} onChange={setRemember} label="Remember me" />Remember me on this device</label>
        <Button type="submit" variant="primary" size="lg" block loading={busy} icon={<LogIn size={18} />}>Sign in</Button>
        <p className="muted" style={{ fontSize: 12 }}>First sign-in: <b className="mono">admin@vendtech24.in</b> with any password of 6+ characters. Add more people in Users. Nothing is sent to a server; data stays in this browser.</p>
      </form>
    </main>
  </div>;
}
