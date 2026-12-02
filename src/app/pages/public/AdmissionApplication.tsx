import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ArrowRight, CheckCircle2, Zap } from "lucide-react";
import { httpsCallable } from "firebase/functions";
import { functions, isFirebaseConfigured } from "../../lib/firebase";

type DepartmentOption = { id: string; name: string };

const inputClass =
  "w-full px-4 py-2.5 rounded-lg border border-border bg-muted/40 text-sm focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/50 focus:bg-card transition-all";

const emptyForm = {
  tenantJoinCode: "",
  departmentId: "",
  name: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  gender: "",
  address: "",
  guardianName: "",
  guardianPhone: "",
  previousQualification: "",
  previousInstitution: "",
  previousMarks: "",
  statement: "",
};

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-semibold">{label}</label>
      {children}
    </div>
  );
}

export function AdmissionApplication() {
  const [form, setForm] = useState(emptyForm);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [institutionName, setInstitutionName] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ reference: string; institution: string } | null>(null);

  const update = (field: keyof typeof emptyForm, value: string) => setForm((current) => ({ ...current, [field]: value }));

  useEffect(() => {
    setDepartments([]);
    setInstitutionName("");
    setForm((current) => ({ ...current, departmentId: "" }));
    const callable = functions;
    if (!callable || form.tenantJoinCode.length < 24) return;
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      try {
        const { data } = await httpsCallable<
          { tenantJoinCode: string },
          { institution: string; departments: DepartmentOption[] }
        >(callable, "listDepartmentsByJoinCode")({ tenantJoinCode: form.tenantJoinCode });
        if (cancelled) return;
        setInstitutionName(data.institution);
        setDepartments(data.departments);
        setError("");
      } catch (lookupError) {
        if (!cancelled) setError(lookupError instanceof Error ? lookupError.message : "Unable to load departments.");
      }
    }, 400);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [form.tenantJoinCode]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!functions) return;
    setIsSubmitting(true);
    setError("");
    try {
      const { data } = await httpsCallable<
        typeof emptyForm,
        { reference: string; institution: string }
      >(functions, "submitAdmissionApplication")(form);
      setSubmitted({ reference: data.reference, institution: data.institution });
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Unable to submit your application.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-8 text-center shadow-sm">
          <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
          <h1 className="mt-4 text-2xl font-bold">Application submitted</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {submitted.institution} will review your application. If it is approved, the institution will share your
            sign-in details with you.
          </p>
          <p className="mt-4 rounded-lg bg-muted p-3 text-sm">
            Reference number: <span className="font-mono font-semibold">{submitted.reference}</span>
          </p>
          <Link to="/" className="mt-6 inline-flex items-center justify-center rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto w-full max-w-2xl">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <div className="mb-8 text-center">
            <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-lg bg-primary">
              <Zap className="h-7 w-7 text-white" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight">Admission application</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Apply to an institution on Lapcou. You do not need an account to apply.
            </p>
          </div>

          {!isFirebaseConfigured && (
            <p className="mb-4 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              Applications are unavailable until Firebase is configured.
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
                {error}
              </div>
            )}

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold">Institution and department</legend>
              <Field label="Institution join code" htmlFor="apply-code">
                <input id="apply-code" className={inputClass} value={form.tenantJoinCode} onChange={(e) => update("tenantJoinCode", e.target.value.trim())} placeholder="Ask the institution for its join code" autoComplete="off" required />
              </Field>
              {institutionName && <p role="status" className="text-sm text-emerald-700 dark:text-emerald-300">Applying to {institutionName}</p>}
              <Field label="Preferred department" htmlFor="apply-department">
                <select id="apply-department" className={inputClass} value={form.departmentId} onChange={(e) => update("departmentId", e.target.value)} disabled={departments.length === 0} required>
                  <option value="">{departments.length === 0 ? "Enter a valid join code first" : "Select a department"}</option>
                  {departments.map((department) => <option key={department.id} value={department.id}>{department.name}</option>)}
                </select>
              </Field>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold">Applicant details</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="apply-name">
                  <input id="apply-name" className={inputClass} value={form.name} onChange={(e) => update("name", e.target.value)} required />
                </Field>
                <Field label="Email" htmlFor="apply-email">
                  <input id="apply-email" type="email" className={inputClass} value={form.email} onChange={(e) => update("email", e.target.value)} required />
                </Field>
                <Field label="Phone number" htmlFor="apply-phone">
                  <input id="apply-phone" type="tel" className={inputClass} value={form.phone} onChange={(e) => update("phone", e.target.value)} required />
                </Field>
                <Field label="Date of birth" htmlFor="apply-dob">
                  <input id="apply-dob" type="date" className={inputClass} value={form.dateOfBirth} max={new Date().toISOString().slice(0, 10)} onChange={(e) => update("dateOfBirth", e.target.value)} required />
                </Field>
                <Field label="Gender (optional)" htmlFor="apply-gender">
                  <select id="apply-gender" className={inputClass} value={form.gender} onChange={(e) => update("gender", e.target.value)}>
                    <option value="">Prefer not to say</option>
                    <option value="Female">Female</option>
                    <option value="Male">Male</option>
                    <option value="Other">Other</option>
                  </select>
                </Field>
              </div>
              <Field label="Address" htmlFor="apply-address">
                <textarea id="apply-address" className={inputClass} rows={2} value={form.address} onChange={(e) => update("address", e.target.value)} required />
              </Field>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold">Parent / guardian</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Guardian name" htmlFor="apply-guardian">
                  <input id="apply-guardian" className={inputClass} value={form.guardianName} onChange={(e) => update("guardianName", e.target.value)} required />
                </Field>
                <Field label="Guardian phone" htmlFor="apply-guardian-phone">
                  <input id="apply-guardian-phone" type="tel" className={inputClass} value={form.guardianPhone} onChange={(e) => update("guardianPhone", e.target.value)} required />
                </Field>
              </div>
            </fieldset>

            <fieldset className="space-y-4">
              <legend className="text-base font-semibold">Previous education</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Last qualification" htmlFor="apply-qualification">
                  <input id="apply-qualification" className={inputClass} value={form.previousQualification} onChange={(e) => update("previousQualification", e.target.value)} placeholder="e.g. 12th grade, Diploma" required />
                </Field>
                <Field label="Marks (%) (optional)" htmlFor="apply-marks">
                  <input id="apply-marks" type="number" min="0" max="100" step="0.01" className={inputClass} value={form.previousMarks} onChange={(e) => update("previousMarks", e.target.value)} />
                </Field>
              </div>
              <Field label="Previous school or college (optional)" htmlFor="apply-previous">
                <input id="apply-previous" className={inputClass} value={form.previousInstitution} onChange={(e) => update("previousInstitution", e.target.value)} />
              </Field>
              <Field label="Why do you want to join? (optional)" htmlFor="apply-statement">
                <textarea id="apply-statement" className={inputClass} rows={3} maxLength={1000} value={form.statement} onChange={(e) => update("statement", e.target.value)} />
              </Field>
            </fieldset>

            <button
              type="submit"
              disabled={isSubmitting || !functions}
              className="flex w-full items-center justify-center gap-2 rounded-md bg-primary py-2.5 font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
            >
              {isSubmitting ? "Submitting..." : "Submit application"}
              {!isSubmitting && <ArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            Already admitted?{" "}
            <Link to="/login" className="font-semibold text-primary hover:underline">Sign in</Link>
            {" · "}
            <Link to="/register" className="font-semibold text-primary hover:underline">Register</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
