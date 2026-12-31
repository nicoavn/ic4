import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { MetaLabel } from '@/components/MetaLabel'

export function LandingPage() {
  return (
    <>
      <section className="border-b border-outline-variant bg-surface-container-low px-gutter-md py-gutter-xl lg:px-gutter-lg">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <MetaLabel className="text-primary">[Assessment workbench]</MetaLabel>
          <MetaLabel>[Adaptive scoring]</MetaLabel>
          <MetaLabel>[No AI grading]</MetaLabel>
        </div>
        <h1 className="mt-gutter-md font-display text-display-lg-mobile text-primary text-balance md:text-display-lg">
          System Design Assessment
        </h1>
        <p className="mt-gutter-md max-w-2xl font-body text-body-lg text-on-surface-variant text-pretty">
          Adaptive self-check across a structured curriculum — server-side scoring, no AI grading.
        </p>
        <div className="mt-gutter-lg flex flex-wrap gap-gutter-sm">
          <Link
            to="/assessment"
            className="inline-flex items-center justify-center gap-gutter-sm rounded-sm border border-primary bg-primary px-gutter-lg py-gutter-sm font-label text-label-lg text-on-primary transition-colors duration-100 ease-out hover:bg-primary-container hover:text-on-primary-container"
          >
            Start assessment
            <ArrowRight className="size-4" aria-hidden />
          </Link>
          <Link
            to="/auth"
            className="inline-flex items-center justify-center rounded-sm border border-outline-variant bg-surface-container-lowest px-gutter-lg py-gutter-sm font-label text-label-lg text-primary transition-colors duration-100 ease-out hover:border-primary hover:bg-surface-container-low"
          >
            Sign in
          </Link>
        </div>
      </section>

      <section className="mt-section grid gap-gutter-lg md:grid-cols-2">
        {[
          {
            title: 'What',
            body: '14 concept groups and 53 subconcepts, adaptive L1→L3 questions, mastery and confidence as separate metrics.',
          },
          {
            title: 'Who',
            body: 'Engineers preparing for System Design interviews or auditing fundamentals mid-career.',
          },
          {
            title: 'How',
            body: 'Pick Quick / Comprehensive / Custom and a target level. Answers are recorded; mid-flow feedback stays score-only.',
          },
          {
            title: 'Results',
            body: 'Strengths, weaknesses, insufficient-evidence callouts, and a derived study guide you can export or print.',
          },
        ].map((item) => (
          <article
            key={item.title}
            className="rounded-sm border border-outline-variant bg-surface-container-lowest p-gutter-lg"
          >
            <MetaLabel>[{item.title}]</MetaLabel>
            <h2 className="mt-gutter-sm font-title text-title-md text-on-surface">{item.title}</h2>
            <p className="mt-gutter-sm font-body text-body-md text-on-surface-variant">{item.body}</p>
          </article>
        ))}
      </section>
    </>
  )
}
