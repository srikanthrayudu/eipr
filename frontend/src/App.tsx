import { Navigate, Route, Routes } from 'react-router-dom'
import { AppFrame, AttendancePage, AuditVaultPage, BriefingsPage, CompliancePage, DashboardPage, DocumentsPage, LoginPage, RegisterPage, ReportsPage, SessionsPage, SettingsPage, SitesPage, WorkersPage } from './safetrade'

function ProtectedRoutes() {
  return (
    <AppFrame>
      <Routes>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/sites" element={<SitesPage />} />
        <Route path="/workers" element={<WorkersPage />} />
        <Route path="/briefings" element={<BriefingsPage />} />
        <Route path="/sessions" element={<SessionsPage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/documents" element={<DocumentsPage />} />
        <Route path="/compliance" element={<CompliancePage />} />
        <Route path="/audit-vault" element={<AuditVaultPage />} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppFrame>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/*" element={<ProtectedRoutes />} />
    </Routes>
  )
}

export default App
