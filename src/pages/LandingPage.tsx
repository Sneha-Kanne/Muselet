import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '@/src/components/layout/Navbar';
import { HeroSection } from '@/src/components/features/landing/HeroSection';
import { JourneySection } from '@/src/components/features/landing/JourneySection';
import { StudioPreviewsSection } from '@/src/components/features/landing/StudioPreviewsSection';
import { GalleryReadingSection } from '@/src/components/features/landing/GalleryReadingSection';
import { FinalCtaAndFooter } from '@/src/components/features/landing/FinalCtaAndFooter';
import { useAuth } from '@/src/hooks/useAuth';

interface LandingPageProps {
  isDark: boolean;
  onToggleTheme: () => void;
  onNotify: (message: string) => void;
}

export function LandingPage({
  isDark,
  onToggleTheme,
  onNotify,
}: LandingPageProps) {
  const { user } = useAuth();
  const navigate = useNavigate();

  const handleEnterStudio = () => {
    navigate(user ? '/dashboard' : '/auth/signup');
  };

  return (
    <div className="paper-grain min-h-screen bg-[var(--bg-primary)] text-[var(--text-primary)]">
      <Navbar
        onOpenAuth={handleEnterStudio}
        primaryLabel={user ? 'Open Dashboard' : 'Begin Writing'}
      />

      <main>
        <HeroSection
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onOpenAuth={handleEnterStudio}
          primaryLabel={user ? 'Go to Dashboard' : 'Open Your Desk'}
          secondaryAuthLink={!user ? '/auth/signin' : undefined}
        />
        <JourneySection />
        <StudioPreviewsSection onNotify={onNotify} />
        <GalleryReadingSection
          onOpenAuth={handleEnterStudio}
          onNotify={onNotify}
        />
        <FinalCtaAndFooter
          isDark={isDark}
          onToggleTheme={onToggleTheme}
          onOpenAuth={handleEnterStudio}
          ctaLabel={user ? 'Return to Dashboard' : 'Start Your Creative Desk'}
        />
      </main>
    </div>
  );
}
