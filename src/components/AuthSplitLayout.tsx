import React from 'react';
import { Link } from 'react-router-dom';
import { HERO_MOVIE_DEFINITION, GENERATED_IMAGES } from '../lib/mock-data';
import { ReelVideoCanvas } from './ReelVideoCanvas';

interface AuthSplitLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export function AuthSplitLayout({ title, subtitle, children }: AuthSplitLayoutProps) {
  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-[#09090B]">
      {/* Left: Brand & live motion specimen */}
      <div className="hidden lg:flex lg:col-span-6 flex-col justify-between border-r border-white/[0.08] bg-[#101015] p-12">
        <Link
          to="/"
          className="font-display text-2xl font-extrabold tracking-tight text-[#FAFAFA]"
        >
          ReelForge
        </Link>

        <div className="my-auto flex flex-col items-center gap-8 py-8">
          <div className="w-[240px] aspect-[9/16] rounded-[28px] border border-white/[0.14] bg-[#09090B] p-2 shadow-2xl">
            <ReelVideoCanvas
              movie={HERO_MOVIE_DEFINITION}
              fallbackImage={GENERATED_IMAGES.architecture}
              autoPlay
              showControls={false}
              className="h-full w-full rounded-[22px]"
            />
          </div>
          <div className="max-w-md text-center space-y-2">
            <p className="font-display text-xl font-bold text-[#FAFAFA]">
              Every frame compiled from JSON.
            </p>
            <p className="text-sm text-[#A1A1AA]">
              Audit timelines, swap assets, and render 60 fps reels without stochastic drift.
            </p>
          </div>
        </div>

        <p className="text-xs text-[#52525B] font-mono">
          Adaptive W×H @ 60 fps · © {new Date().getFullYear()} ReelForge
        </p>
      </div>

      {/* Right: Auth form */}
      <div className="lg:col-span-6 flex flex-col justify-center px-6 py-12 sm:px-12 lg:px-16">
        <div className="mx-auto w-full max-w-md space-y-8">
          <div className="lg:hidden">
            <Link
              to="/"
              className="font-display text-xl font-extrabold tracking-tight text-[#FAFAFA]"
            >
              ReelForge
            </Link>
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#FAFAFA]">
              {title}
            </h1>
            <p className="text-sm text-[#A1A1AA]">{subtitle}</p>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
