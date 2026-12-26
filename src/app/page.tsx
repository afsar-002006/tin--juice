"use client";

import React, { useEffect } from "react";
import { syncRootThemeColors } from "@/store/useStore";
import { initScrollSystem } from "@/lib/scroll";
import { setupDirectorLifecycle } from "@/lib/director";
import { WebGLStage } from "@/three/WebGLStage";
import { PreloaderGate } from "@/components/PreloaderGate";
import { Navbar } from "@/components/Navbar";
import { Toast } from "@/components/Toast";
import { FixedBackdrops } from "@/components/FixedBackdrops";
import { HeroSection } from "@/components/HeroSection";
import {
  ChillSection,
  DiveSection,
  FlavourSection,
  PourSection,
  ReadSection,
} from "@/components/StorySections";
import { RangeSection } from "@/components/RangeSection";
import { SixPackSection } from "@/components/SixPackSection";
import { Footer } from "@/components/Footer";

export default function HomePage() {
  useEffect(() => {
    const unsubTheme = syncRootThemeColors();
    const cleanupScroll = initScrollSystem();
    const cleanupDirector = setupDirectorLifecycle();

    return () => {
      unsubTheme();
      cleanupDirector();
      cleanupScroll();
    };
  }, []);

  return (
    <>
      {/* Stable 100svh measurement probe */}
      <div id="vh-probe" className="vh-probe" aria-hidden="true" />

      {/* Film grain overlay */}
      <div className="film-grain" aria-hidden="true" />

      {/* Preloader cream gate */}
      <PreloaderGate />

      {/* Navigation & Toast */}
      <Navbar />
      <Toast />

      {/* Layer 1: Fixed backdrops for dark room, cold room, taproom */}
      <FixedBackdrops />

      {/* Layer 3: Single fixed WebGL canvas (pointer-events off) */}
      <WebGLStage />

      {/* Layer 2 & 4: Scrollable DOM stages (back panels z:10, front panels z:30) */}
      <main>
        <HeroSection />
        <DiveSection />
        <ReadSection />
        <FlavourSection />
        <ChillSection />
        <PourSection />
        <RangeSection />
        <SixPackSection />
        <Footer />
      </main>
    </>
  );
}
