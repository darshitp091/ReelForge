import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { FilmGrainOverlay } from './components/FilmGrainOverlay';
import { PublicLayout } from './layouts/PublicLayout';
import { StudioLayout } from './layouts/StudioLayout';
import { HomePage } from './pages/HomePage';
import { FeaturesPage } from './pages/FeaturesPage';
import { HowItWorksPage } from './pages/HowItWorksPage';
import { PricingPage } from './pages/PricingPage';
import { GalleryPage } from './pages/GalleryPage';
import { GalleryDetailPage } from './pages/GalleryDetailPage';
import { AboutPage } from './pages/AboutPage';
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  ResetPasswordPage,
  SignupPage,
} from './pages/AuthPages';
import { BlogIndexPage, BlogPostPage } from './pages/BlogPages';
import { PrivacyPage, TermsPage } from './pages/LegalPages';
import { ErrorFallbackPage, NotFoundPage } from './pages/SystemPages';
import { StudioOverviewPage } from './pages/studio/StudioOverviewPage';
import { StudioCreatePage } from './pages/studio/StudioCreatePage';
import { StudioReelsPage } from './pages/studio/StudioReelsPage';
import { StudioReelDetailPage } from './pages/studio/StudioReelDetailPage';
import { StudioSchedulePage } from './pages/studio/StudioSchedulePage';
import { StudioTemplatesPage } from './pages/studio/StudioTemplatesPage';
import { StudioAnalyticsPage } from './pages/studio/StudioAnalyticsPage';
import { StudioBillingPage } from './pages/studio/StudioBillingPage';
import { StudioSettingsPage } from './pages/studio/StudioSettingsPage';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <ErrorFallbackPage onReset={() => this.setState({ hasError: false })} />;
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppErrorBoundary>
        <FilmGrainOverlay />
        <BrowserRouter>
          <Routes>
            {/* Public marketing & showcase routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/features" element={<FeaturesPage />} />
              <Route path="/how-it-works" element={<HowItWorksPage />} />
              <Route path="/pricing" element={<PricingPage />} />
              <Route path="/gallery" element={<GalleryPage />} />
              <Route path="/gallery/:id" element={<GalleryDetailPage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/blog" element={<BlogIndexPage />} />
              <Route path="/blog/:slug" element={<BlogPostPage />} />
              <Route path="/legal/privacy" element={<PrivacyPage />} />
              <Route path="/legal/terms" element={<TermsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>

            {/* Auth routes */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<SignupPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/auth/callback" element={<AuthCallbackPage />} />

            {/* Studio routes */}
            <Route path="/studio" element={<StudioLayout />}>
              <Route index element={<StudioOverviewPage />} />
              <Route path="create" element={<StudioCreatePage />} />
              <Route path="reels" element={<StudioReelsPage />} />
              <Route path="reels/:id" element={<StudioReelDetailPage />} />
              <Route path="schedule" element={<StudioSchedulePage />} />
              <Route path="templates" element={<StudioTemplatesPage />} />
              <Route path="analytics" element={<StudioAnalyticsPage />} />
              <Route path="billing" element={<StudioBillingPage />} />
              <Route path="settings" element={<StudioSettingsPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </AppErrorBoundary>
    </MotionConfig>
  );
}
