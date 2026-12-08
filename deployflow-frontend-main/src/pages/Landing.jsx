import { ArrowRight, Boxes, CheckCircle2, GitBranch, Layers3, ShieldCheck, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import { isAuthenticated } from '../utils/auth'

const highlights = [
  {
    icon: GitBranch,
    title: 'Ship from Git',
    description: 'Connect a repository and keep every deployment tied to its source.',
  },
  {
    icon: Zap,
    title: 'See every rollout',
    description: 'Follow deployment status, logs, and recent activity from one workspace.',
  },
  {
    icon: ShieldCheck,
    title: 'Built for visibility',
    description: 'Keep projects and infrastructure signals easy to find as you ship.',
  },
]

function Landing() {
  // A signed-in visitor gets "Go to dashboard" instead of Sign in / Sign up
  const signedIn = isAuthenticated()

  return (
    <div className="min-h-screen overflow-hidden bg-bg-primary text-text-primary">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-40 -top-48 h-[34rem] w-[34rem] rounded-full bg-brand-primary/15 blur-[120px]" />
        <div className="absolute -right-40 top-48 h-[30rem] w-[30rem] rounded-full bg-brand-secondary/10 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
      </div>

      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <Link to="/" className="flex items-center gap-3" aria-label="DeployFlow home">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-primary to-brand-secondary shadow-lg shadow-brand-primary/25">
            <Boxes size={21} className="text-white" />
          </span>
          <span className="text-lg font-bold tracking-tight">DeployFlow</span>
        </Link>
        <nav className="flex items-center gap-3">
          <a href="#features" className="hidden px-4 py-2 text-sm text-text-secondary transition hover:text-text-primary sm:inline-flex">
            Features
          </a>
          {signedIn ? (
            <Link
              to="/app"
              className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-brand-primary/30 bg-brand-primary/15 px-4 py-2.5 text-sm font-semibold text-brand-primary transition hover:border-brand-primary/60 hover:bg-brand-primary/25"
            >
              Go to dashboard <ArrowRight size={15} />
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className="inline-flex items-center whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium text-text-secondary transition hover:text-text-primary"
              >
                Sign in
              </Link>
              <Link
                to="/signup"
                className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-brand-primary/30 bg-brand-primary/15 px-4 py-2.5 text-sm font-semibold text-brand-primary transition hover:border-brand-primary/60 hover:bg-brand-primary/25"
              >
                Sign up <ArrowRight size={15} />
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="relative z-10">
        <section className="mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-12 lg:grid-cols-[1.05fr_0.95fr] lg:px-10 lg:pb-32 lg:pt-20">
          <div className="max-w-2xl">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-brand-primary/25 bg-brand-primary/10 px-3.5 py-1.5 text-xs font-medium text-brand-primary">
              <span className="h-1.5 w-1.5 rounded-full bg-brand-secondary shadow-[0_0_8px_#2bb3b8]" />
              Deployment visibility, in one place
            </div>
            <h1 className="text-5xl font-bold leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
              From commit
              <br />
              to <span className="bg-gradient-to-r from-brand-primary to-brand-secondary bg-clip-text text-transparent">live.</span>
              <br />
              Without the guesswork.
            </h1>
            <p className="mt-7 max-w-xl text-base leading-7 text-text-secondary sm:text-lg">
              A clear view of your projects, deployments, and infrastructure.
              Keep your team focused on shipping what matters.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                to={signedIn ? '/app' : '/signup'}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-brand-primary to-brand-secondary px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-primary/25 transition hover:-translate-y-0.5 hover:shadow-brand-primary/40"
              >
                {signedIn ? 'Open your dashboard' : 'Create your account'} <ArrowRight size={17} />
              </Link>
              {!signedIn && (
                <Link to="/login" className="rounded-xl px-5 py-3.5 text-sm font-medium text-text-secondary transition hover:text-text-primary">
                  I already have an account
                </Link>
              )}
            </div>
            <div className="mt-10 flex flex-wrap gap-x-6 gap-y-3 text-xs text-text-tertiary">
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-status-success" /> Project overview</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-status-success" /> Deployment history</span>
              <span className="inline-flex items-center gap-2"><CheckCircle2 size={15} className="text-status-success" /> Operational signals</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-xl">
            <div className="absolute -inset-5 rounded-[2rem] bg-gradient-to-br from-brand-primary/20 to-brand-secondary/10 blur-2xl" />
            <div className="glass relative overflow-hidden rounded-2xl border-border-subtle bg-white/90 shadow-2xl shadow-pink-900/10">
              <div className="flex items-center justify-between border-b border-slate-900/[0.08] px-5 py-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-primary/15 text-brand-primary"><Layers3 size={16} /></span>
                  <div>
                    <p className="text-sm font-semibold">Workspace overview</p>
                    <p className="text-[11px] text-text-tertiary">Your delivery at a glance</p>
                  </div>
                </div>
                <span className="rounded-full border border-status-success/20 bg-status-success/10 px-2.5 py-1 text-[10px] font-medium text-status-success">Sample workspace</span>
              </div>

              <div className="grid grid-cols-3 gap-3 p-5">
                {[
                  ['Projects', '12', '+2 this month'],
                  ['Deployments', '48', 'Across 6 services'],
                  ['Success rate', '98.4%', 'Last 30 days'],
                ].map(([label, value, note]) => (
                  <div key={label} className="rounded-xl border border-slate-900/[0.07] bg-slate-900/[0.025] p-3.5">
                    <p className="text-[11px] text-text-tertiary">{label}</p>
                    <p className="mt-2 text-xl font-semibold tracking-tight">{value}</p>
                    <p className="mt-1 text-[10px] text-text-tertiary">{note}</p>
                  </div>
                ))}
              </div>

              <div className="px-5 pb-5">
                <div className="mb-3 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Recent deployments</p>
                    <p className="mt-0.5 text-[11px] text-text-tertiary">Track every change from commit to release</p>
                  </div>
                  <span className="text-[11px] text-text-tertiary">Sample data</span>
                </div>
                <div className="space-y-2">
                  {[
                    ['api-gateway', 'main · 8f2a91c', 'Just now', 'Deployed'],
                    ['web-dashboard', 'release · 43b7dd0', '12 min ago', 'Deployed'],
                    ['worker-service', 'main · a5c10e2', '38 min ago', 'Building'],
                  ].map(([name, detail, time, status], index) => (
                    <div key={name} className="flex items-center justify-between rounded-xl border border-slate-900/[0.06] bg-slate-900/[0.02] px-3.5 py-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${index === 2 ? 'bg-status-pending animate-pulse' : 'bg-status-success'}`} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-medium">{name}</p>
                          <p className="mt-0.5 truncate text-[10px] text-text-tertiary">{detail}</p>
                        </div>
                      </div>
                      <div className="ml-3 text-right">
                        <p className={`text-[10px] ${index === 2 ? 'text-status-pending' : 'text-status-success'}`}>{status}</p>
                        <p className="mt-0.5 text-[10px] text-text-tertiary">{time}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 border-t border-slate-900/[0.07] bg-slate-900/[0.02] px-5 py-3 text-[10px] text-text-tertiary">
                <span className="h-1.5 w-1.5 rounded-full bg-status-success" />
                Sample workspace preview
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="border-t border-slate-900/[0.07] bg-slate-900/[0.015]">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10">
            <div className="max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-primary">One clear workflow</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">Stay in control as you ship.</h2>
              <p className="mt-4 text-sm leading-6 text-text-secondary">
                Bring the day-to-day deployment signals together in a workspace
                that is easy to understand and quick to navigate.
              </p>
            </div>
            <div className="mt-10 grid gap-4 md:grid-cols-3">
              {highlights.map(({ icon: Icon, title, description }) => (
                <article key={title} className="glass rounded-2xl p-6 transition hover:-translate-y-1 hover:border-brand-primary/30">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-primary/10 text-brand-primary">
                    <Icon size={20} />
                  </span>
                  <h3 className="mt-5 text-base font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-text-secondary">{description}</p>
                </article>
              ))}
            </div>
            <div className="mt-12 flex flex-col items-start justify-between gap-5 rounded-2xl border border-brand-primary/20 bg-gradient-to-r from-brand-primary/10 via-bg-secondary to-brand-secondary/10 p-7 sm:flex-row sm:items-center sm:p-9">
              <div>
                <h3 className="text-xl font-semibold">Ready to see your workspace?</h3>
                <p className="mt-1.5 text-sm text-text-secondary">Create an account or sign in to your DeployFlow workspace.</p>
              </div>
              <div className="flex shrink-0 gap-3">
                {signedIn ? (
                  <Link to="/app" className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-700">
                    Go to dashboard <ArrowRight size={16} />
                  </Link>
                ) : (
                  <>
                    <Link to="/login" className="inline-flex items-center gap-2 rounded-lg border border-border-strong px-5 py-3 text-sm font-semibold transition hover:bg-bg-hover">
                      Sign in
                    </Link>
                    <Link to="/signup" className="inline-flex items-center gap-2 rounded-lg bg-brand-primary px-5 py-3 text-sm font-semibold text-white transition hover:bg-pink-700">
                      Sign up <ArrowRight size={16} />
                    </Link>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-slate-900/[0.07] px-6 py-6 text-center text-xs text-text-tertiary">
        © {new Date().getFullYear()} DeployFlow · Deployment visibility for teams that ship.
      </footer>
    </div>
  )
}

export default Landing
