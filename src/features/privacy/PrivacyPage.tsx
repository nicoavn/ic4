import { Link } from 'react-router-dom'
import { MetaLabel } from '@/components/MetaLabel'

export function PrivacyPage() {
  return (
    <section className="mx-auto flex max-w-2xl flex-col gap-gutter-md text-on-surface">
      <MetaLabel className="text-primary">[Privacy]</MetaLabel>
      <h1 className="font-display text-headline-lg-mobile text-primary md:text-headline-lg">Privacy notice</h1>
      <p className="font-body text-body-md text-on-surface-variant">
        This MVP stores assessment progress to measure System Design mastery. It is not a hiring or
        surveillance product.
      </p>
      <ul className="list-disc space-y-2 pl-5 font-body text-body-md text-on-surface-variant">
        <li>
          <strong className="text-on-surface">Account data:</strong> email and auth session when
          you sign up (Amplify Gen 3 auth).
        </li>
        <li>
          <strong className="text-on-surface">Assessment data:</strong> attempt configuration,
          answers, and derived mastery/confidence summaries tied to your account when using the backend.
        </li>
        <li>
          <strong className="text-on-surface">Local demo:</strong> this browser may keep attempt
          history and study-guide checkmarks in <code>localStorage</code> only on this device. Demo
          scores ignore answer keys and are not authoritative. Checkmarks are keyed by attempt and
          subconcept.
        </li>
        <li>
          <strong className="text-on-surface">Answer keys:</strong> evaluation metadata stays on
          the server (`private.question_evaluation`). The client never receives correct option IDs,
          weights, or explanations.
        </li>
        <li>
          <strong className="text-on-surface">No AI grading:</strong> scoring and study
          recommendations are deterministic — no LLM processing of your answers.
        </li>
      </ul>
      <p className="font-body text-body-md text-on-surface-variant">
        Delete local data by clearing site storage for this origin. Cloud account deletion follows your
        Amplify/AWS account controls.
      </p>
      <Link className="font-body text-body-md underline" to="/">
        Back home
      </Link>
    </section>
  )
}
