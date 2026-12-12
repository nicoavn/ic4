import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { LandingPage } from '@/features/landing/LandingPage'
import { AssessmentPlaceholderPage } from '@/features/assessment/AssessmentPlaceholderPage'
import { ResultsPlaceholderPage } from '@/features/results/ResultsPlaceholderPage'
import { StudyGuidePlaceholderPage } from '@/features/study-guide/StudyGuidePlaceholderPage'
import { HistoryPlaceholderPage } from '@/features/history/HistoryPlaceholderPage'
import { AuthPlaceholderPage } from '@/features/auth/AuthPlaceholderPage'
import { AppShell } from '@/app/AppShell'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<LandingPage />} />
          <Route path="auth" element={<AuthPlaceholderPage />} />
          <Route path="assessment" element={<AssessmentPlaceholderPage />} />
          <Route path="results" element={<ResultsPlaceholderPage />} />
          <Route path="study-guide" element={<StudyGuidePlaceholderPage />} />
          <Route path="history" element={<HistoryPlaceholderPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
