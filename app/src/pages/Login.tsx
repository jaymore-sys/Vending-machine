// P00 Sign in (simulated) — role picker demonstrates role-scoped views; no real authentication.
import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, Navigate } from 'react-router';
import { Eye, EyeOff, LogIn, Cpu, IndianRupee } from 'lucide-react';
import { useApp } from '../state/app';
import { db } from '../data/db';
import type { RoleCode } from '../data/types';
import { Button, Checkbox, Sim } from '../components/ui';
import { Field, Input } from '../components/forms';
import { homeFor, roleName } from '../components/layout';
import { gsap, t, E, shake, splitHeadline, tiltRise, reduced } from '../motion';
import { inrCompact, num } from '../lib/format';

const ROLES: { role: RoleCode; text: string }[] = [
  { role: 'administrator', text: 'Everything, every warehouse' },
  { role: 'admin', text: 'Client — assigned machines' },
  { role: 'warehouse_manager', text: 'Stock and refills' },
  { role: 'refiller', text: 'Phone-first task view' },
];
const firstOf = (r: RoleCode) => db.users.find(u => u.role === r && u.status === 'active')!;

export default function Login() {
  const { user, signIn } = useApp(); const nav = useNavigate();
  const [role, setRole] = useState<RoleCode>('administrator');
  const [email, setEmail] = useState(firstOf('administrator').email); const [pw, setPw] = useState('demo1234'); const [show, setShow] = useState(false); const [remember, setRemember] = useState(true);
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false); const [fails, setFails] = useState(0); const [lockedUntil, setLockedUntil] = useState(0);
  const root = useRef<HTMLDivElement>(null), h = useRef<HTMLHeadingElement>(null), form = useRef<HTMLFormElement>(null);
  useLayoutEffect(() => {
    document.title = 'Sign in · VendTech24';
    splitHeadline(h.current, 'Welcome back');
    if (!root.current || reduced()) return;
    gsap.fromTo(root.current.querySelector('.login__art'), { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.9, ease: E.outStrong });
    tiltRise(root.current.querySelectorAll('.login__tile'), { delay: 0.35, stagger: 0.1 });
    gsap.fromTo(root.current.querySelectorAll('.login__form > *:not(h1)'), { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.6, ease: E.out, stagger: 0.05, delay: 0.2 });
  }, []);
  if (user) return <Navigate to={homeFor(user.role)} replace />;
  const today = db.orders.filter(o => Date.parse(o.created_at) >= new Date().setHours(0, 0, 0, 0) && o.payments.some(p => p.status === 'captured')).reduce((a, o) => a + o.total_paise, 0);
  const online = db.machines.filter(m => m.connectivity === 'online').length;
  const pick = (r: RoleCode) => { setRole(r); setEmail(firstOf(r).email); setErr(''); };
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
      <span className="brand"><span className="brand__logo">VT</span><span className="brand__text"><b>VendTech24</b><small>Fleet dashboard · prototype</small></span></span>
      <p className="login__pitch">Every machine, slot and rupee — <em>in one calm view.</em></p>
      <div className="login__tiles">
        <div className="login__tile login__tile--hot"><span className="row"><Cpu size={16} />Machines online</span><b style={{ fontSize: 28 }}>{num(online)} / {db.machines.length}</b><small>Live from the demo fleet</small></div>
        <div className="login__tile"><span className="row"><IndianRupee size={16} />Sales today</span><b style={{ fontSize: 28 }}>{inrCompact(today)}</b><small>UPI · mock data</small></div>
      </div>
    </section>
    <main className="login__main">
      <form ref={form} className="login__form" onSubmit={submit} noValidate>
        <h1 ref={h}>Welcome back</h1>
        <p className="muted">Sign in to manage machines, stock and sales. <Sim what="Simulated sign-in" /></p>
        <div><span className="field__label" id="role-l">Demo role</span><div className="rolecards" role="group" aria-labelledby="role-l" style={{ marginTop: 6 }}>{ROLES.map(r => <button key={r.role} type="button" className="rolecard" aria-pressed={role === r.role} onClick={() => pick(r.role)}><b>{roleName(r.role)}</b><small>{r.text}</small></button>)}</div></div>
        <Field label="Email" required error={err && !err.startsWith('Password') ? err : null}><Input type="email" autoComplete="username" value={email} invalid={!!err && !err.startsWith('Password')} onChange={e => { setEmail(e.target.value); setErr(''); }} /></Field>
        <Field label="Password" required error={err.startsWith('Password') ? err : null} hint="Any 6+ characters in this prototype."><span className="inwrap"><Input type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} invalid={err.startsWith('Password')} onChange={e => { setPw(e.target.value); setErr(''); }} style={{ paddingLeft: 14, paddingRight: 40 }} /><button type="button" className="inwrap__clear" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></Field>
        <label className="row" style={{ fontSize: 13, fontWeight: 500 }}><Checkbox checked={remember} onChange={setRemember} label="Remember me" />Remember me on this device</label>
        <Button type="submit" variant="primary" size="lg" block loading={busy} icon={<LogIn size={18} />}>Sign in</Button>
        <p className="muted" style={{ fontSize: 12 }}>Signed in as a demo {roleName(role).toLowerCase()} ({firstOf(role).full_name}). No real account, password or email is used.</p>
      </form>
    </main>
  </div>;
}
