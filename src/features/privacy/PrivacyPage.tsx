import { Link } from 'react-router-dom'

export function PrivacyPage() {
  return (
    <section className="prose-sm mx-auto max-w-2xl space-y-4 pt-8 text-[var(--foreground)]">
      <h1 className="text-3xl font-semibold tracking-tight">Privacy notice</h1>
      <p className="text-[var(--muted)]">
        This MVP stores assessment progress to measure System Design mastery. It is not a hiring or
        surveillance product.
      </p>
      <ul className="list-disc space-y-2 pl-5 text-sm text-[var(--muted)]">
        <li>
          <strong className="text-[var(--foreground)]">Account data:</strong> email and auth session when
          you sign up (Amplify Gen 3 auth).
        </li>
        <li>
          <strong className="text-[var(--foreground)]">Assessment data:</strong> attempt configuration,
          answers, and derived mastery/confidence summaries tied to your account when using the backend.
        </li>
        <li>
          <strong className="text-[var(--foreground)]">Local demo:</strong> this browser may keep attempt
          history and study-guide checkmarks in <code>localStorage</code> only on this device. Demo
          scores ignore answer keys and are not authoritative. Checkmarks are keyed by attempt and
          subconcept.
        </li>
        <li>
          <strong className="text-[var(--foreground)]">Answer keys:</strong> evaluation metadata stays on
          the server (`private.question_evaluation`). The client never receives correct option IDs,
          weights, or explanations.
        </li>
        <li>
          <strong className="text-[var(--foreground)]">No AI grading:</strong> scoring and study
          recommendations are deterministic — no LLM processing of your answers.
        </li>
      </ul>
      <p className="text-sm text-[var(--muted)]">
        Delete local data by clearing site storage for this origin. Cloud account deletion follows your
        Amplify/AWS account controls.
      </p>
      <Link className="text-sm underline" to="/">
        Back home
      </Link>
    </section>
  )
}
