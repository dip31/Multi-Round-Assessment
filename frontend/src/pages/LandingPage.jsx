import { ArrowRight, BarChart3, BrainCircuit, CheckCircle2, ChevronRight, Play, ShieldCheck, Sparkles, TimerReset } from 'lucide-react';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';

const capabilities = [
  { icon: BrainCircuit, eyebrow: 'Adaptive engine', title: 'A sharper way to measure readiness', copy: 'Move beyond one-size-fits-all tests with rounds that respond to the candidate in front of you.' },
  { icon: BarChart3, eyebrow: 'Evidence-led', title: 'Signals that teams can trust', copy: 'Bring aptitude, coding, interview, and competency evidence into one clear candidate story.' },
  { icon: ShieldCheck, eyebrow: 'Integrity built in', title: 'Assessment with confidence', copy: 'Proctoring and session controls help institutions keep every evaluation fair and defensible.' },
];

const flow = [
  ['01', 'Set the brief', 'Choose the role, skills, and rounds that matter for your campus or hiring drive.'],
  ['02', 'Run the journey', 'Candidates move through a focused sequence of aptitude, coding, and interview experiences.'],
  ['03', 'Read the evidence', 'Review results, competencies, and next actions from one shared workspace.'],
];

export default function LandingPage() {
  return (
    <div className="landing-page min-h-screen overflow-hidden bg-[#f7f8fc] text-slate-950">
      <header className="landing-nav">
        <Link to="/" className="landing-brand" aria-label="NIPUNIQ home">
          <Logo size="sm" showText={true} />
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-slate-500 md:flex" aria-label="Landing navigation"><a href="#capabilities" className="hover:text-indigo-600">Capabilities</a><a href="#flow" className="hover:text-indigo-600">How it works</a><a href="#signal" className="hover:text-indigo-600">The signal</a></nav>
        <Link to="/login" className="landing-nav-cta">Open workspace <ArrowRight size={15} /></Link>
      </header>

      <main>
        <section className="landing-hero">
          <div className="landing-hero-copy"><div className="landing-kicker"><Sparkles size={14} /> Placement readiness, rethought</div><h1>Turn every assessment into a clearer next step.</h1><p>NIPUNIQ gives institutions and candidates a focused, evidence-led way to move from preparation to placement.</p><div className="flex flex-wrap items-center gap-3"><Link to="/login" className="landing-primary-button">Start an assessment <ArrowRight size={16} /></Link><a href="#flow" className="landing-secondary-button"><Play size={15} /> See the flow</a></div><div className="landing-trust-row"><span><CheckCircle2 size={15} /> Multi-round by design</span><span><CheckCircle2 size={15} /> Built for real cohorts</span></div></div>
          <div className="landing-hero-visual" aria-label="Assessment workspace preview"><div className="landing-orbit landing-orbit-one" /><div className="landing-orbit landing-orbit-two" /><div className="landing-preview-window"><div className="landing-preview-topbar"><span className="flex items-center gap-2"><span className="landing-dot bg-rose-300" /><span className="landing-dot bg-amber-300" /><span className="landing-dot bg-emerald-300" /></span><span className="text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">Live readiness board</span><span className="h-6 w-6 rounded-full bg-indigo-100" /></div><div className="grid gap-4 p-5 sm:grid-cols-[1fr_1.3fr]"><div className="space-y-3"><div className="h-3 w-28 rounded-full bg-slate-200" /><div className="h-7 w-44 rounded-lg bg-slate-900" /><p className="text-xs leading-5 text-slate-500">Three rounds. One evidence trail. A more useful conversation about readiness.</p><div className="rounded-2xl border border-indigo-100 bg-indigo-50 p-4"><div className="flex items-center justify-between text-xs font-bold text-indigo-900"><span>Candidate progress</span><span>68%</span></div><div className="mt-3 h-2 rounded-full bg-white"><div className="h-full w-[68%] rounded-full bg-indigo-600" /></div><div className="mt-3 flex justify-between text-[10px] text-indigo-700"><span>Aptitude</span><span>Coding</span><span>Interview</span></div></div></div><div className="landing-chart-card"><div className="flex items-center justify-between"><span className="text-xs font-bold text-slate-700">Evidence overview</span><span className="rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700">Live</span></div><div className="landing-bars"><span style={{ height: '45%' }} /><span style={{ height: '66%' }} /><span style={{ height: '54%' }} /><span style={{ height: '82%' }} /><span style={{ height: '72%' }} /><span style={{ height: '92%' }} /></div><div className="flex items-end justify-between border-t border-slate-100 pt-3"><div><span className="block text-2xl font-black text-slate-950">84</span><span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Readiness score</span></div><div className="text-right text-xs font-semibold text-emerald-600">+14%<span className="block text-[10px] font-normal text-slate-400">this cohort</span></div></div></div></div></div><div className="landing-floating-card landing-floating-card-top"><span className="landing-icon-tile bg-emerald-100 text-emerald-700"><ShieldCheck size={17} /></span><span><strong>Integrity checked</strong><small>Session signals look healthy</small></span></div><div className="landing-floating-card landing-floating-card-bottom"><span className="landing-icon-tile bg-amber-100 text-amber-700"><TimerReset size={17} /></span><span><strong>Next round</strong><small>Coding challenge · 24 min</small></span><ChevronRight size={15} className="ml-auto text-slate-400" /></div></div>
        </section>

        <section id="capabilities" className="landing-section"><div className="landing-section-intro"><div><span className="landing-section-label">One platform, three perspectives</span><h2>Make readiness easier to see.</h2></div><p>Designed for the people who prepare candidates, run assessments, and make decisions from the results.</p></div><div className="landing-capability-grid">{capabilities.map((capability) => { const CapabilityIcon = capability.icon; return <article key={capability.title} className="landing-capability-card"><span className="landing-icon-tile bg-indigo-50 text-indigo-700"><CapabilityIcon size={19} /></span><span className="mt-6 block text-[11px] font-bold uppercase tracking-[0.16em] text-indigo-600">{capability.eyebrow}</span><h3>{capability.title}</h3><p>{capability.copy}</p><Link to="/login" className="landing-card-link">Explore workspace <ArrowRight size={14} /></Link></article>; })}</div></section>

        <section id="flow" className="landing-section landing-flow-section"><div className="landing-section-intro"><div><span className="landing-section-label">A calmer assessment day</span><h2>From brief to better decisions.</h2></div><p>Every part of the journey has a clear place, a clear owner, and a clear outcome.</p></div><div className="landing-flow-grid">{flow.map(([number, title, copy]) => <article key={number} className="landing-flow-step"><span className="landing-flow-number">{number}</span><h3>{title}</h3><p>{copy}</p></article>)}</div></section>

        <section id="signal" className="landing-signal-section"><div><span className="landing-section-label text-indigo-200">The NIPUNIQ signal</span><h2>Less dashboard noise.<br />More useful evidence.</h2><p>Bring every round into one shared language for progress, potential, and support.</p><Link to="/login" className="landing-light-button">Open the NIPUNIQ workspace <ArrowRight size={16} /></Link></div><div className="landing-signal-list"><div><strong>01</strong><span><b>Candidate-first</b><small>Focused interfaces keep attention on the task.</small></span></div><div><strong>02</strong><span><b>Role-aware</b><small>Assessment design follows the opportunity.</small></span></div><div><strong>03</strong><span><b>Actionable</b><small>Results point to the next conversation.</small></span></div></div></section>
      </main>
      <footer className="landing-footer">
        <Link to="/" className="landing-brand">
          <Logo size="sm" showText={true} />
        </Link><span>Assessment infrastructure for the next cohort.</span><Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">Sign in <ArrowRight className="inline" size={14} /></Link></footer>
    </div>
  );
}
