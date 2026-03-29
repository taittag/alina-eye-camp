import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { AppShell } from './components/shell/AppShell'
import { HomePage } from './pages/HomePage'
import { SettingsPage } from './pages/SettingsPage'
import { AdminDashboard } from './pages/AdminDashboard'
import { ImportPage } from './pages/ImportPage'
import { SyncStatusPage } from './pages/SyncStatusPage'
import { NetworkDiagPage } from './pages/NetworkDiagPage'
import { PatientListPage } from './pages/PatientListPage'
// Station pages
import { RegistrationHub } from './pages/stations/RegistrationHub'
import { RegistrationFormPage } from './pages/stations/RegistrationFormPage'
import { VisionQueuePage } from './pages/stations/VisionQueuePage'
import { VisionExamPage } from './pages/stations/VisionExamPage'
import { RefractionQueuePage } from './pages/stations/RefractionQueuePage'
import { RefractionExamPage } from './pages/stations/RefractionExamPage'
import { ConsultationQueuePage } from './pages/stations/ConsultationQueuePage'
import { ConsultationPage } from './pages/stations/ConsultationPage'
import { PaymentQueuePage } from './pages/stations/PaymentQueuePage'
import { PaymentPage } from './pages/stations/PaymentPage'

export default function App() {
  const location = useLocation()

  return (
    <AppShell>
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<HomePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/dashboard" element={<AdminDashboard />} />
          <Route path="/import" element={<ImportPage />} />
          <Route path="/sync" element={<SyncStatusPage />} />
          <Route path="/network" element={<NetworkDiagPage />} />
          <Route path="/patients" element={<PatientListPage />} />

          <Route path="/station/registration" element={<RegistrationHub />} />
         <Route path="/station/registration/new" element={<RegistrationFormPage />} />
          <Route path="/station/vision" element={<VisionQueuePage />} />
          <Route path="/station/vision/:patientId" element={<VisionExamPage />} />
          <Route path="/station/refraction" element={<RefractionQueuePage />} />
          <Route path="/station/refraction/:patientId" element={<RefractionExamPage />} />
          <Route path="/station/consultation" element={<ConsultationQueuePage />} />
          <Route path="/station/consultation/:patientId" element={<ConsultationPage />} />
          <Route path="/station/payment" element={<PaymentQueuePage />} />
          <Route path="/station/payment/:patientId" element={<PaymentPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AnimatePresence>
    </AppShell>
  )
}

