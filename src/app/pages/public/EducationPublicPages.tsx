import { Link, useParams } from "react-router";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GraduationCap,
  Mail,
  MapPin,
  Menu,
  MessageSquareQuote,
  Phone,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
} from "lucide-react";
import { EmptyState } from "../../components/ui/EmptyState";
import { PublicSeo } from "../../components/PublicSeo";
import logoFull from "../../../logo/1.png";
import logoDark from "../../../logo/2.png";

interface PublicCourse {
  title: string;
  slug: string;
  category: string;
  level: string;
  duration: string;
  price: string;
  rating: number;
  students: string;
  description: string;
}

const courseCatalog: PublicCourse[] = [];

const stats: Array<{ label: string; value: string }> = [];

const categories = [
  { title: "Business & Leadership", icon: Briefcase },
  { title: "Technology", icon: BookOpen },
  { title: "AI & Data", icon: Sparkles },
  { title: "Academics", icon: GraduationCap },
];

const testimonials: Array<{ name: string; role: string; quote: string }> = [];

function PublicShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white text-slate-900 dark:bg-[#070b1a] dark:text-slate-50">
      <PublicSeo />
      <header className="sticky top-0 z-50 border-b border-stone-100 bg-white/95 backdrop-blur dark:border-slate-800 dark:bg-slate-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <Link to="/" className="flex items-center">
            <img src={logoFull} alt="Lapcou e-learning" className="h-10 w-auto sm:h-12 dark:hidden" />
            <img src={logoDark} alt="Lapcou e-learning" className="hidden h-10 w-auto sm:h-12 dark:block" />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-slate-600 lg:flex dark:text-slate-300">
            <Link to="/" className="transition hover:text-slate-900 dark:hover:text-white">Home</Link>
            <Link to="/about" className="transition hover:text-slate-900 dark:hover:text-white">About</Link>
            <Link to="/courses" className="transition hover:text-slate-900 dark:hover:text-white">Courses</Link>
            <Link to="/instructors" className="transition hover:text-slate-900 dark:hover:text-white">Instructors</Link>
            <Link to="/pricing" className="transition hover:text-slate-900 dark:hover:text-white">Pricing</Link>
            <Link to="/institutions" className="transition hover:text-slate-900 dark:hover:text-white">Institutions</Link>
            <Link to="/contact" className="transition hover:text-slate-900 dark:hover:text-white">Contact</Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="hidden rounded-full border border-stone-200 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-indigo-600 sm:inline-flex dark:border-slate-700 dark:text-slate-200"
            >
              Sign in
            </Link>
            <Link
              to="/register"
              className="hidden rounded-full bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 sm:inline-flex"
            >
              Get started
            </Link>
            <details className="relative lg:hidden">
              <summary aria-label="Open navigation menu" className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-stone-200 text-slate-700 dark:border-slate-700 dark:text-white [&::-webkit-details-marker]:hidden">
                <Menu className="h-5 w-5" />
              </summary>
              <nav aria-label="Mobile navigation" className="absolute right-0 mt-2 w-52 rounded-2xl border border-stone-200 bg-white p-2 text-sm shadow-xl dark:border-slate-700 dark:bg-slate-900">
                {[
                  ["Home", "/"], ["About", "/about"], ["Courses", "/courses"],
                  ["Instructors", "/instructors"], ["Pricing", "/pricing"],
                  ["Institutions", "/institutions"], ["Contact", "/contact"],
                  ["Sign in", "/login"], ["Get started", "/register"],
                ].map(([label, path]) => (
                  <Link key={path} to={path} onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")} className="block rounded-lg px-4 py-2.5 text-slate-700 hover:bg-stone-100 dark:text-slate-200 dark:hover:bg-slate-800">
                    {label}
                  </Link>
                ))}
              </nav>
            </details>
          </div>
        </div>
      </header>

      <main>{children}</main>

      <footer className="border-t border-slate-200 bg-slate-950 text-slate-300">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 py-14 md:grid-cols-4">
          <div className="md:col-span-1">
            <img src={logoDark} alt="Lapcou e-learning" className="mb-4 h-14 w-auto" />
            <p className="text-sm text-slate-400">
              Free e-learning for schools, colleges, polytechnics and academies across India. Part of Poeage Group.
            </p>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Platform</h3>
            <div className="space-y-2 text-sm">
              <div><Link className="hover:text-white" to="/courses">Courses</Link></div>
              <div><Link className="hover:text-white" to="/instructors">Instructors</Link></div>
              <div><Link className="hover:text-white" to="/pricing">Pricing</Link></div>
              <div><Link className="hover:text-white" to="/institutions">Institutions</Link></div>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Company</h3>
            <div className="space-y-2 text-sm">
              <div><Link className="hover:text-white" to="/about">About</Link></div>
              <div><Link className="hover:text-white" to="/contact">Contact</Link></div>
              <div><Link className="hover:text-white" to="/login">Sign in</Link></div>
              <div><Link className="hover:text-white" to="/register">Register</Link></div>
            </div>
          </div>

          <div>
            <h3 className="mb-4 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Legal</h3>
            <div className="space-y-2 text-sm">
              <div><Link className="hover:text-white" to="/privacy">Privacy Policy</Link></div>
              <div><Link className="hover:text-white" to="/terms">Terms & Conditions</Link></div>
            </div>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between">
            <span>© {new Date().getFullYear()} Lapcou. All rights reserved.</span>
            <span>Role-based access · Tenant-isolated data · Audit-ready administration</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

function PublicPageHeader({ eyebrow, title, description }: { eyebrow: string; title: string; description?: string }) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-[#fff3eb] px-6 py-12 sm:px-10 sm:py-16 dark:bg-[#251713]">
      <div aria-hidden="true" className="absolute -right-10 -top-20 h-56 w-56 rounded-full bg-orange-200/40 blur-3xl dark:bg-orange-900/20" />
      <div className="relative mx-auto max-w-3xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-600">{eyebrow}</p>
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl dark:text-white">{title}</h1>
        {description && <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 dark:text-slate-300">{description}</p>}
      </div>
    </div>
  );
}

export function HomePage() {
  return (
    <PublicShell>
      <section className="relative overflow-hidden rounded-b-[3rem] bg-[#fff3eb] dark:bg-[#251713] sm:rounded-b-[5rem]">
        <div aria-hidden="true" className="absolute -left-20 top-8 h-64 w-64 rounded-full bg-orange-200/40 blur-3xl dark:bg-orange-900/20" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div className="max-w-xl">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold uppercase tracking-wider text-indigo-700 shadow-sm dark:bg-slate-900 dark:text-indigo-300">
              <Sparkles className="h-4 w-4" /> Lapcou · Poeage Group
            </p>
            <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
              Learning grows <span className="text-indigo-600">better together.</span>
            </h1>
            <p className="mt-6 max-w-lg text-lg leading-relaxed text-slate-600 dark:text-slate-300">
              Lapcou is a free e-learning platform for schools, colleges, polytechnic colleges, education institutes and academies across India.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/register" className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-3.5 font-semibold text-white shadow-lg shadow-red-900/10 transition hover:bg-indigo-700">
                Get started <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/courses" className="inline-flex items-center rounded-full border border-indigo-200 bg-white px-6 py-3.5 font-semibold text-indigo-700 transition hover:bg-indigo-50 dark:bg-slate-900 dark:text-indigo-200">
                Explore courses
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg py-6">
            <div aria-hidden="true" className="absolute inset-8 rounded-full bg-orange-200/60 dark:bg-orange-900/20" />
            <div className="relative mx-auto w-[86%] rounded-[2rem] border border-white/80 bg-white p-6 shadow-2xl shadow-orange-900/10 sm:p-8 dark:border-slate-700 dark:bg-slate-900">
              <div className="flex items-center gap-3 border-b border-stone-100 pb-5 dark:border-slate-700">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><BookOpen className="h-6 w-6" /></span>
                <div><p className="font-bold">Your learning space</p><p className="text-sm text-slate-500">A place to learn and grow</p></div>
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-orange-50 p-4 dark:bg-orange-900/20"><GraduationCap className="h-6 w-6 text-orange-600" /><p className="mt-4 text-sm font-semibold">Discover courses</p></div>
                <div className="rounded-2xl bg-green-50 p-4 dark:bg-green-900/20"><Users className="h-6 w-6 text-green-700" /><p className="mt-4 text-sm font-semibold">Learn together</p></div>
              </div>
              <div className="mt-5 rounded-xl bg-stone-50 px-4 py-3 text-sm text-slate-600 dark:bg-slate-800 dark:text-slate-300">Built for learners and educators</div>
            </div>
            <div className="absolute -left-1 bottom-2 rounded-2xl bg-white px-4 py-3 shadow-xl sm:-left-4 dark:bg-slate-800">
              <span className="flex items-center gap-2 text-sm font-semibold"><span className="h-2.5 w-2.5 rounded-full bg-green-500" /> Learning, made simpler</span>
            </div>
          </div>
        </div>
      </section>
      {stats.length > 0 && <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="grid gap-5 md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-3xl font-black text-slate-900 dark:text-white">{stat.value}</div>
              <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">{stat.label}</div>
            </div>
          ))}
        </div>
      </section>}

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Featured paths</p>
            <h2 className="mt-2 text-3xl font-black">Explore high-impact learning tracks</h2>
          </div>
          <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">
            View all courses <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 lg:grid-cols-4">
          {courseCatalog.length === 0 && <div className="lg:col-span-4"><EmptyState title="No courses published" description="Published courses will appear here when available." /></div>}
          {courseCatalog.map((course) => (
            <div key={course.slug} className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl dark:border-slate-800 dark:bg-slate-900">
              <div className="bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-500 p-6 text-white">
                <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-indigo-100">
                  <span>{course.category}</span>
                  <span>{course.level}</span>
                </div>
                <div className="mt-8 text-xl font-bold leading-snug">{course.title}</div>
              </div>
              <div className="space-y-4 p-5">
                <p className="text-sm text-slate-600 dark:text-slate-300">{course.description}</p>
                <div className="flex items-center justify-between text-sm text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {course.rating}</span>
                  <span>{course.students} learners</span>
                </div>
                <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-sm dark:border-slate-700">
                  <span className="flex items-center gap-2"><Clock3 className="h-4 w-4" /> {course.duration}</span>
                  <span className="text-lg font-bold text-slate-900 dark:text-white">{course.price}</span>
                </div>
                <Link to={`/courses/${course.slug}`} className="inline-flex items-center gap-2 font-semibold text-indigo-600">
                  View details <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Categories</p>
          <h2 className="mt-2 text-3xl font-black">Learn across disciplines</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-4">
          {categories.map(({ title, icon: Icon }) => (
            <div key={title} className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">Structured courses with mentor guidance, workshops, and assessments.</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white/80 py-16 dark:border-slate-800 dark:bg-slate-950/80">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 text-center">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Why teams choose Lapcou</p>
            <h2 className="mt-2 text-3xl font-black">Built from the classroom to the boardroom</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { icon: ShieldCheck, title: "Secure access", text: "Protect course content, student data, and institution boundaries with confident role-based controls." },
              { icon: Users, title: "Institution ready", text: "Operate campuses, departments, branches, and cohorts with isolated and scalable administration." },
              { icon: BookOpen, title: "Connected learning", text: "Bring courses, assignments and assessments together in one learning space." },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-lg border border-slate-200 bg-slate-50 p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-600 dark:bg-indigo-500/10 dark:text-indigo-300">
                  <Icon className="h-6 w-6" />
                </div>
                <h3 className="mt-5 text-xl font-bold">{title}</h3>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {testimonials.length > 0 && <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">Testimonials</p>
          <h2 className="mt-2 text-3xl font-black">Loved by students and institutions</h2>
        </div>
        <div className="grid gap-6 md:grid-cols-3">
          {testimonials.length === 0 && <div className="md:col-span-3"><EmptyState title="No testimonials yet" description="Learner and institution stories will appear here when published." /></div>}
          {testimonials.map((item) => (
            <div key={item.name} className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <MessageSquareQuote className="h-8 w-8 text-indigo-500" />
              <p className="mt-4 text-slate-600 dark:text-slate-300">“{item.quote}”</p>
              <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-700">
                <div className="font-bold">{item.name}</div>
                <div className="text-sm text-slate-500 dark:text-slate-400">{item.role}</div>
              </div>
            </div>
          ))}
        </div>
      </section>}

      <section className="bg-slate-50 py-16 dark:bg-slate-900/40">
        <div className="mx-auto max-w-7xl px-6">
          <div className="mb-10 max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">How it works</p>
            <h2 className="mt-2 text-3xl font-extrabold">From onboarding to outcomes in four steps</h2>
          </div>
          <div className="grid gap-6 md:grid-cols-4">
            {[
              { step: "01", title: "Onboard your institution", text: "We create your tenant and issue a secure join code for your learners." },
              { step: "02", title: "Set up roles", text: "Institution admins, branch admins, instructors, students and parents each get a tailored panel." },
              { step: "03", title: "Deliver learning", text: "Publish courses, timetables, assignments and exams with attendance tracking." },
              { step: "04", title: "Measure progress", text: "Track results and engagement across branches in real time." },
            ].map((item) => (
              <div key={item.step} className="rounded-lg border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="text-sm font-bold text-indigo-600">{item.step}</div>
                <h3 className="mt-3 text-lg font-bold">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="mb-8 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-600">FAQ</p>
          <h2 className="mt-2 text-3xl font-extrabold">Common questions</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[
            ["Is each institution's data isolated?", "Yes. Every record is scoped to an institution and enforced by server-side security rules."],
            ["Who can manage the platform?", "A platform super admin manages institutions, users and courses across all tenants."],
            ["How do students join?", "Students register with the join code issued by their institution."],
            ["Can we get a demo?", "Yes — use the Request a demo button and our team will get in touch."],
          ].map(([q, a]) => (
            <div key={q} className="rounded-lg border border-slate-200 p-5 dark:border-slate-800">
              <h3 className="font-bold">{q}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{a}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-20 pt-6">
        <div className="rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-600 p-10 text-white shadow-xl">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-indigo-100">Launch your next learning experience</p>
              <h2 className="mt-2 text-3xl font-black">Bring your academy, campus, or training brand online</h2>
            </div>
            <div className="flex flex-wrap gap-4">
              <Link to="/pricing" className="rounded-md bg-white px-6 py-3 font-semibold text-indigo-700">View pricing</Link>
              <Link to="/contact" className="rounded-md border border-white/30 px-6 py-3 font-semibold text-white">Talk to sales</Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

export function CourseCatalogPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-7xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Course catalog" title="Build the skills your learners need" description="Explore learning opportunities for your institution and learners." />
        <div className="mb-6 mt-12 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">Discover</p>
            <h2 className="mt-2 text-2xl font-bold">Explore courses</h2>
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courseCatalog.length === 0 && <div className="rounded-3xl border border-stone-100 bg-stone-50 p-6 sm:col-span-2 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900"><EmptyState title="No courses published" description="The course catalog will be updated when courses are available." /></div>}
          {courseCatalog.map((course) => (
            <div key={course.slug} className="rounded-3xl border border-stone-100 bg-white p-6 shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs uppercase tracking-[0.18em] text-indigo-600">
                <span>{course.category}</span>
                <span>{course.level}</span>
              </div>
              <h2 className="mt-5 text-2xl font-bold">{course.title}</h2>
              <p className="mt-3 text-sm text-slate-600 dark:text-slate-300">{course.description}</p>
              <div className="mt-5 flex items-center gap-6 text-sm text-slate-500 dark:text-slate-400">
                <span className="flex items-center gap-1"><Clock3 className="h-4 w-4" /> {course.duration}</span>
                <span className="flex items-center gap-1"><Star className="h-4 w-4 fill-amber-400 text-amber-400" /> {course.rating}</span>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-slate-200 pt-4 dark:border-slate-700">
                <div className="text-xl font-black">{course.price}</div>
                <Link to={`/courses/${course.slug}`} className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-2 text-sm font-semibold text-white">
                  View course <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

export function CourseDetailPage() {
  const { slug } = useParams();
  const course = courseCatalog.find((entry) => entry.slug === slug);

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-16">
        <Link to="/courses" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600">
          <ChevronRight className="h-4 w-4 rotate-180" /> Back to courses
        </Link>

        {!course ? (
          <div className="mt-8">
            <PublicPageHeader eyebrow="Course catalog" title="Course not found" description="This course is not currently published." />
          </div>
        ) : (
        <div className="mt-8 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="bg-gradient-to-r from-indigo-600 via-indigo-600 to-violet-500 p-8 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-xs uppercase tracking-[0.2em] text-indigo-100">{course.category}</div>
                <h1 className="mt-2 text-4xl font-black">{course.title}</h1>
              </div>
              <div className="rounded-full bg-white/10 px-4 py-2 text-lg font-bold">{course.price}</div>
            </div>
          </div>

          <div className="grid gap-8 p-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <p className="text-slate-600 dark:text-slate-300">{course.description}</p>
              <div className="mt-6 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                  <div className="text-sm text-slate-500 dark:text-slate-400">Duration</div>
                  <div className="mt-2 text-lg font-bold">{course.duration}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                  <div className="text-sm text-slate-500 dark:text-slate-400">Level</div>
                  <div className="mt-2 text-lg font-bold">{course.level}</div>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800">
                  <div className="text-sm text-slate-500 dark:text-slate-400">Rating</div>
                  <div className="mt-2 text-lg font-bold">{course.rating}/5</div>
                </div>
              </div>

              <div className="mt-8">
                <h2 className="text-2xl font-bold">What you’ll learn</h2>
                <ul className="mt-4 space-y-3 text-slate-600 dark:text-slate-300">
                  {["Product strategy and UX foundations", "AI-assisted instruction and content planning", "Scalable delivery workflows for institutions and teams", "Portfolio-ready assessment and feedback loops"].map((item) => (
                    <li key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-500" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-5 dark:border-slate-700 dark:bg-slate-800">
              <div className="mb-4 text-xl font-bold">Enroll in {course.title}</div>
              <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <div className="flex justify-between"><span>Mentor support</span><span>Included</span></div>
                <div className="flex justify-between"><span>Assignments</span><span>12 tasks</span></div>
                <div className="flex justify-between"><span>Certificate</span><span>Yes</span></div>
                <div className="flex justify-between"><span>Access</span><span>12 months</span></div>
              </div>
              <Link to="/register" className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-indigo-600 to-indigo-600 px-5 py-3 text-sm font-semibold text-white">
                Enroll now <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
        )}
      </div>
    </PublicShell>
  );
}

export function AboutPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="About Lapcou · Since 2025 · Poeage Group" title="Learning experiences for institutions across India" description="A free learning platform bringing educators and learners together." />
        <div className="mt-12 grid gap-8 md:grid-cols-2">
          <div className="rounded-3xl border border-stone-100 bg-white p-8 shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600"><BookOpen className="h-6 w-6" /></div>
            <h2 className="mb-4 text-xl font-bold">Learning together</h2>
            <p className="text-slate-600 dark:text-slate-300">
              Lapcou helps schools, training centers, and teams deliver instructions, assessments, and progress tracking without fragmented tooling.
            </p>
            <p className="mt-4 text-slate-600 dark:text-slate-300">
              Our platform blends strong institutional administration with learner-first experiences for a secure, motivating, and measurable digital education journey.
            </p>
          </div>
          <div className="rounded-3xl border border-stone-100 bg-white p-8 shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-green-50 text-green-700"><Sparkles className="h-6 w-6" /></div>
            <h2 className="text-lg font-bold">Our story</h2>
            <ul className="mt-4 space-y-4 text-sm text-slate-600 dark:text-slate-300">
              <li><span className="font-semibold text-indigo-600">2025</span> — Lapcou E-Learning is founded as a digital learning platform under Poeage Group.</li>
              <li><span className="font-semibold text-indigo-600">Poeage Group</span> — Lapcou is part of the Poeage Group family of companies, backed by its commitment to quality education technology.</li>
              <li><span className="font-semibold text-indigo-600">Today</span> — We help institutions run courses, attendance, exams and progress tracking from one secure platform.</li>
            </ul>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

export function InstructorsPage() {
  const instructors: Array<{ name: string; title: string }> = [];

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Instructors" title="Meet the people behind the learning" description="Discover the educators who support learning on Lapcou." />
        <div className="mt-12 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {instructors.length === 0 && <div className="md:col-span-2 xl:col-span-4"><EmptyState title="No instructors listed" description="Instructor profiles will appear when they are available." /></div>}
          {instructors.map((instructor) => (
            <div key={instructor.name} className="rounded-lg border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-indigo-500 text-xl font-bold text-white">
                {instructor.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}
              </div>
              <div className="mt-5 text-xl font-bold">{instructor.name}</div>
              <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{instructor.title}</div>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

export function PricingPage() {
  const plans: Array<{ name: string; price: string; description: string; features: string[] }> = [];

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Pricing" title="Free e-learning for institutions and learners" description="Lapcou is free for schools, colleges, polytechnics and academies across India." />
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {plans.length === 0 && <div className="rounded-3xl border border-stone-100 bg-stone-50 p-8 text-center lg:col-span-3 dark:border-slate-800 dark:bg-slate-900"><h2 className="text-2xl font-bold">Free to use</h2><p className="mt-3 text-slate-600 dark:text-slate-300">Bring your institution and learners together on Lapcou.</p><Link to="/register" className="mt-6 inline-flex rounded-full bg-indigo-600 px-6 py-3 font-semibold text-white">Get started</Link></div>}
          {plans.map((plan) => (
            <div key={plan.name} className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="text-sm uppercase tracking-[0.18em] text-indigo-600">{plan.name}</div>
              <div className="mt-5 text-4xl font-black">{plan.price}<span className="text-base font-medium text-slate-500">/mo</span></div>
              <div className="mt-2 text-sm text-slate-500 dark:text-slate-400">{plan.description}</div>
              <ul className="mt-6 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> {feature}</li>
                ))}
              </ul>
              <Link to="/register" className="mt-8 inline-flex w-full justify-center rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white">Get started</Link>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

export function InstitutionsPage() {
  const institutions = [
    "Schools",
    "Colleges and universities",
    "Polytechnic colleges",
    "Online academies",
    "Education and training institutes",
  ];

  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Institutions across India" title="Free learning for schools, colleges and academies" description="Bring your school, polytechnic college, institute or academy together on Lapcou." />
        <div className="mt-12 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {institutions.map((name) => (
            <div key={name} className="rounded-3xl border border-stone-100 bg-white p-8 text-center shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
              <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Building2 className="h-7 w-7" /></span>
              <div className="mt-4 text-lg font-bold">{name}</div>
            </div>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}

export function ContactPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-6xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Contact" title="We'd love to hear from you" description="Connect with the Lapcou team about your learning goals." />
        <div className="mt-12 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="rounded-3xl border border-stone-100 bg-white p-8 shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600"><Mail className="h-6 w-6" /></div>
            <h2 className="mt-5 text-2xl font-bold">Get in touch</h2>
            <div className="mt-6 space-y-4 text-slate-600 dark:text-slate-300">
              <p>Contact details will be published here when available.</p>
            </div>
          </div>
          <div className="rounded-3xl border border-stone-100 bg-white p-8 shadow-lg shadow-stone-200/40 dark:border-slate-800 dark:bg-slate-900">
            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">Name</label>
                <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800" placeholder="Your name" />
              </div>
              <div>
                <label className="mb-2 block text-sm font-medium">Email</label>
                <input className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800" placeholder="you@example.com" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-2 block text-sm font-medium">Message</label>
                <textarea className="min-h-[140px] w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800" placeholder="Tell us about your goals" />
              </div>
            </div>
            <button className="mt-6 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-5 py-3 font-semibold text-white">
              Send message <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </PublicShell>
  );
}

export function TermsPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Legal" title="Terms & Conditions" />
        <div className="mt-8 space-y-4 rounded-3xl border border-stone-100 bg-white p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <p>These terms govern access to Lapcou services.</p>
          <p>Users are responsible for maintaining account security and lawful use of learning resources.</p>
          <p>Institutions may manage cohorts, access permissions, and course data according to the policies configured in the platform.</p>
        </div>
      </div>
    </PublicShell>
  );
}

export function PrivacyPage() {
  return (
    <PublicShell>
      <div className="mx-auto max-w-4xl px-6 py-10 sm:py-14">
        <PublicPageHeader eyebrow="Legal" title="Privacy Policy" />
        <div className="mt-8 space-y-4 rounded-3xl border border-stone-100 bg-white p-8 text-slate-600 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          <p>Lapcou protects personal data and learning records through role-based access and secure storage patterns.</p>
          <p>We collect only the information necessary to support learner access, institutional administration, payments, and service delivery.</p>
          <p>Data is not shared with third parties except where required for secure payment, cloud hosting, or authorized service operations.</p>
        </div>
      </div>
    </PublicShell>
  );
}
