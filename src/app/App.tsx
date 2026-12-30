import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/app/AppShell'
import { ThemeProvider } from '@/theme/ThemeProvider'
import { LandingPage } from '@/features/landing/LandingPage'
import { AssessmentSetupPage } from '@/features/assessment/AssessmentSetupPage'
import { AssessmentRunPage } from '@/features/assessment/AssessmentRunPage'
import { ResultsPage } from '@/features/results/ResultsPage'
import { StudyGuidePage } from '@/features/study-guide/StudyGuidePage'
import { HistoryPage } from '@/features/history/HistoryPage'
import { AuthPage } from '@/features/auth/AuthPage'
import { PrivacyPage } from '@/features/privacy/PrivacyPage'

export function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route index element={<LandingPage />} />
            <Route path="auth" element={<AuthPage />} />
            <Route path="privacy" element={<PrivacyPage />} />
            <Route path="assessment" element={<AssessmentSetupPage />} />
            <Route path="assessment/run" element={<AssessmentRunPage />} />
            <Route path="results/:attemptId" element={<ResultsPage />} />
            <Route path="results" element={<Navigate to="/history" replace />} />
            <Route path="study-guide" element={<StudyGuidePage />} />
            <Route path="study-guide/:attemptId" element={<StudyGuidePage />} />
            <Route path="history" element={<HistoryPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  )
}
