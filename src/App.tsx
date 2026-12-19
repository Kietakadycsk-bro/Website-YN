import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { LanguageProvider } from '@/contexts/LanguageContext';
import { PreferencesProvider } from '@/contexts/PreferencesContext';
import { ToastProvider } from '@/components/ui/Toast';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/auth/LoginPage';
import { RegisterPage } from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { CalendarPage } from '@/pages/CalendarPage';
import { MySchedulesPage } from '@/pages/MySchedulesPage';
import { ScheduleDetailPage } from '@/pages/ScheduleDetailPage';
import { InsightsPage } from '@/pages/InsightsPage';
import { TasksPage } from '@/pages/TasksPage';
import { CategoriesPage } from '@/pages/CategoriesPage';
import { SharedSchedulePage } from '@/pages/SharedSchedulePage';
import { PublicSchedulePage } from '@/pages/PublicSchedulePage';
import { PublicTokenSchedulePage } from '@/pages/PublicTokenSchedulePage';
import { ProfilePage } from '@/pages/ProfilePage';
import { SettingsPage } from '@/pages/SettingsPage';

export function App() {
  return (
    <LanguageProvider>
      <PreferencesProvider>
        <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <BrowserRouter>
              <Routes>
                {/* Auth & Standalone Public Share Routes */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/schedule/:slug" element={<PublicSchedulePage />} />
                <Route path="/share/:token" element={<PublicTokenSchedulePage />} />

                {/* Publicly Viewable Workspace (Read-Only for Guests, Editable by Creator/Admin) */}
                <Route
                  path="/dashboard"
                  element={
                    <AppShell>
                      <DashboardPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/calendar"
                  element={
                    <AppShell>
                      <CalendarPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/schedules"
                  element={
                    <AppShell>
                      <MySchedulesPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/schedules/:id"
                  element={
                    <AppShell>
                      <ScheduleDetailPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/tasks"
                  element={
                    <ProtectedRoute>
                      <AppShell>
                        <TasksPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/categories"
                  element={
                    <ProtectedRoute>
                      <AppShell>
                        <CategoriesPage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/shared"
                  element={
                    <ProtectedRoute>
                      <AppShell>
                        <SharedSchedulePage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/insights"
                  element={
                    <AppShell>
                      <InsightsPage />
                    </AppShell>
                  }
                />
                <Route
                  path="/settings"
                  element={
                    <AppShell>
                      <SettingsPage />
                    </AppShell>
                  }
                />

                {/* Protected Personal Profile */}
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <AppShell>
                        <ProfilePage />
                      </AppShell>
                    </ProtectedRoute>
                  }
                />

                {/* Default Redirect to Calendar */}
                <Route path="*" element={<Navigate to="/calendar" replace />} />
              </Routes>
            </BrowserRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
      </PreferencesProvider>
    </LanguageProvider>
  );
}

export default App;
