// P00 Sign in: real authentication (POST /admin/auth/login, data/auth.ts). The 30-day session cookie replaces "Remember me".
import { useLayoutEffect, useRef, useState } from 'react';
import { useNavigate, Navigate, useLocation } from 'react-router';
import { Eye, EyeOff, LogIn, Cpu, IndianRupee } from 'lucide-react';
import { useApp } from '../state/app';
import { db } from '../data/db';
import { Button } from '../components/ui';
import { Field, Input } from '../components/forms';
import { homeFor } from '../components/layout';
import { ApiError } from '../data/auth';
import { gsap, t, E, shake, splitHeadline, tiltRise, reduced, afterBoot } from '../motion';
import { inrCompact, num } from '../lib/format';


type Errs = { email?: string; password?: string; form?: string };
// validation_failed names each field ("email: Invalid email"); other errors are shown above the button.
const toErrs = (e: unknown): Errs => {
  if (!(e instanceof ApiError)) return { form: 'Something went wrong. Try again.' };
  if (e.code === 'validation_failed') {
    const out: Errs = {};
    for (const part of e.message.split(/;\s*|\n/)) { const m = /^(email|password)\s*:\s*(.+)$/i.exec(part.trim()); if (m) out[m[1].toLowerCase() as 'email' | 'password'] = m[2]; else if (part.trim()) out.form = part.trim(); }
    return out;
  }
  return { form: e.code === 'internal_error' && e.request_id ? `${e.message} (reference ${e.request_id})` : e.message };
};

/** Waits for the page-load session check; a signed-in user goes straight to where they were heading. */
export default function Login() {
  const { user, authStatus } = useApp(); const loc = useLocation();
  const from = (loc.state as { from?: string } | null)?.from;
  if (authStatus === 'checking') return null;
  if (user) return <Navigate to={from && from !== '/login' ? from : homeFor(user.role)} replace />;
  return <LoginView from={from} />;
}

function LoginView({ from }: { from?: string }) {
  const { signIn, authNotice } = useApp(); const nav = useNavigate();
  const [email, setEmail] = useState(''); const [pw, setPw] = useState(''); const [show, setShow] = useState(false);
  const [err, setErr] = useState<Errs>({}); const [busy, setBusy] = useState(false);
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
  const today = db.orders.filter(o => Date.parse(o.created_at) >= new Date().setHours(0, 0, 0, 0) && o.payments.some(p => p.status === 'captured')).reduce((a, o) => a + o.total_paise, 0);
  const online = db.machines.filter(m => m.connectivity === 'online').length;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); if (busy) return;
    const x: Errs = {}; if (!email.trim()) x.email = 'Enter your email.'; if (!pw) x.password = 'Enter your password.';
    if (x.email || x.password) { setErr(x); shake(form.current); return; }
    setBusy(true); setErr({});
    try {
      const { user, commit } = await signIn(email.trim(), pw);
      setPw('');   // the password is only ever sent in the login request body
      const done = () => { commit(); nav(from && from !== '/login' ? from : homeFor(user.role), { replace: true }); };
      if (reduced() || !root.current) return done();
      gsap.to(root.current, { opacity: 0, scale: 0.985, duration: t(0.4), ease: E.in, onComplete: done });
    } catch (ex) { setErr(toErrs(ex)); setBusy(false); shake(form.current); }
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
        <p className="muted">Sign in to manage machines, stock and sales.</p>
        <Field label="Email" required error={err.email ?? null}><Input type="email" autoComplete="username" placeholder="you@company.com" value={email} invalid={!!err.email || !!err.form} onChange={e => { setEmail(e.target.value); setErr({}); }} /></Field>
        <Field label="Password" required error={err.password ?? null}><span className="inwrap"><Input type={show ? 'text' : 'password'} autoComplete="current-password" value={pw} invalid={!!err.password || !!err.form} onChange={e => { setPw(e.target.value); setErr({}); }} style={{ paddingLeft: 14, paddingRight: 40 }} /><button type="button" className="inwrap__clear" aria-label={show ? 'Hide password' : 'Show password'} onClick={() => setShow(s => !s)}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button></span></Field>
        {err.form && <p className="field__error" role="alert">{err.form}</p>}
        {!err.form && authNotice && <p className="field__hint" role="status">{authNotice}</p>}
        <Button type="submit" variant="primary" size="lg" block loading={busy} icon={<LogIn size={18} />}>Sign in</Button>
        <p className="muted" style={{ fontSize: 12 }}>You stay signed in on this device for 30 days unless you sign out. Machines, stock, sales and the other screens still use demo data saved in this browser until their connection is ready.</p>
      </form>
    </main>
  </div>;
}
