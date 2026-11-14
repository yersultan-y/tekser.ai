"use client";

import React, { useCallback, useEffect, useState } from "react";

interface IntroSplashAnimationProps {
  onComplete: () => void;
}

const BRAND_TEXT = "tekser.ai";
const SLOGAN_TEXT = "Check. Counter. Get paid.";

export function IntroSplashAnimation({
  onComplete,
}: IntroSplashAnimationProps) {
  const [frame, setFrame] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [brandChars, setBrandChars] = useState(0);
  const [sloganChars, setSloganChars] = useState(0);
  const [bouncing, setBouncing] = useState(false);
  const [flightTransform, setFlightTransform] = useState<{
    x: number;
    y: number;
    scale: number;
  } | null>(null);

  const handleSkip = useCallback(() => {
    document.body.style.overflow = "";
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        handleSkip();
      }
    };
    window.addEventListener("keydown", handleKeyDown);

    const timers: Array<ReturnType<typeof setTimeout>> = [];

    // Frame 2 (0.40s – 0.85s): Original logo spring bounce
    timers.push(
      setTimeout(() => {
        setFrame(2);
        setBouncing(true);
      }, 400)
    );

    // Frame 3 (0.85s – 1.35s): Typewriter "tekser.ai" + horizontal split
    timers.push(
      setTimeout(() => {
        setFrame(3);
        const stepMs = Math.floor(450 / BRAND_TEXT.length);
        for (let i = 1; i <= BRAND_TEXT.length; i++) {
          timers.push(
            setTimeout(() => {
              setBrandChars(i);
            }, i * stepMs)
          );
        }
      }, 850)
    );

    // Frame 4 (1.35s – 2.10s): Typewriter slogan "Check. Counter. Get paid."
    timers.push(
      setTimeout(() => {
        setFrame(4);
        const stepMs = Math.floor(620 / SLOGAN_TEXT.length);
        for (let i = 1; i <= SLOGAN_TEXT.length; i++) {
          timers.push(
            setTimeout(() => {
              setSloganChars(i);
            }, i * stepMs)
          );
        }
      }, 1350)
    );

    // Frame 5 (2.10s – 2.60s): Reverse typewriter erases slogan right-to-left
    timers.push(
      setTimeout(() => {
        setFrame(5);
        const stepMs = Math.floor(460 / SLOGAN_TEXT.length);
        for (let i = 1; i <= SLOGAN_TEXT.length; i++) {
          timers.push(
            setTimeout(() => {
              setSloganChars(SLOGAN_TEXT.length - i);
            }, i * stepMs)
          );
        }
      }, 2100)
    );

    // Frame 6 (2.60s – 3.20s): Smooth 600ms flight to top-left Navbar + unlock scroll
    timers.push(
      setTimeout(() => {
        setFrame(6);
        document.body.style.overflow = previousOverflow;

        const anchor = document.getElementById("tekser-navbar-logo-anchor");
        const vw = window.innerWidth;
        const vh = window.innerHeight;

        if (anchor) {
          const rect = anchor.getBoundingClientRect();
          const targetCenterX = rect.left + rect.width / 2;
          const targetCenterY = rect.top + rect.height / 2;
          setFlightTransform({
            x: targetCenterX - vw / 2,
            y: targetCenterY - vh / 2,
            scale: 0.24,
          });
        } else {
          setFlightTransform({
            x: -vw / 2 + 120,
            y: -vh / 2 + 36,
            scale: 0.24,
          });
        }
      }, 2600)
    );

    // Complete at 3.20s
    timers.push(
      setTimeout(() => {
        document.body.style.overflow = previousOverflow;
        onComplete();
      }, 3200)
    );

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      timers.forEach((t) => clearTimeout(t));
    };
  }, [onComplete, handleSkip]);

  const visibleBrand = BRAND_TEXT.slice(0, brandChars);
  const tekserPart = visibleBrand.slice(0, 6);
  const aiPart = visibleBrand.slice(6);
  const visibleSlogan = SLOGAN_TEXT.slice(0, sloganChars);

  return (
    <div
      onClick={handleSkip}
      aria-label="tekser ai intro animation (click to skip)"
      className={`fixed inset-0 z-50 flex cursor-pointer items-center justify-center transition-colors duration-600 ${
        frame === 6 ? "pointer-events-none bg-white/0" : "bg-white"
      }`}
    >
      <div
        style={{
          transform: flightTransform
            ? `translate3d(${flightTransform.x}px, ${flightTransform.y}px, 0) scale(${flightTransform.scale})`
            : "translate3d(0, 0, 0) scale(1)",
          transition:
            frame === 6
              ? "transform 600ms cubic-bezier(0.22, 1, 0.36, 1)"
              : "transform 360ms cubic-bezier(0.2, 0.8, 0.2, 1)",
        }}
        className="flex flex-col items-center justify-center"
      >
        <div className="flex items-center justify-center transition-all duration-350">
          <div
            className={`transition-transform duration-350 ${
              bouncing ? "animate-tekser-bounce" : ""
            }`}
          >
            <svg
              className="h-[136px] w-[124px] shrink-0 sm:h-[180px] sm:w-[164px]"
              viewBox="0 0 40 44"
              fill="none"
            >
              <path
                d="M6 3C3.79086 3 2 4.79086 2 7V21.5C2 31.4 10.1 38.6 18.6 41.6C19.5 41.9 20.5 41.9 21.4 41.6C29.9 38.6 38 31.4 38 21.5V15L26 3H6Z"
                fill="#111014"
              />
              <path
                d="M26 3L38 15H29C27.3431 15 26 13.6569 26 12V3Z"
                fill="#6E56FF"
              />
              <path
                d="M13.5 22.5L18 27L27 17.5"
                stroke="#FFFFFF"
                strokeWidth="3.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <div
            className={`overflow-hidden transition-all duration-350 ${
              brandChars > 0
                ? "ml-5 max-w-[540px] opacity-100 sm:ml-7"
                : "ml-0 max-w-0 opacity-0"
            }`}
          >
            <span className="inline-flex items-baseline text-[56px] leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap text-[#111014] sm:text-[88px]">
              <span>{tekserPart}</span>
              <span className="text-[#6E56FF]">{aiPart}</span>
              {frame === 3 && (
                <span className="animate-tekser-cursor ml-1 inline-block h-[48px] w-[4px] bg-[#6E56FF] sm:h-[74px]" />
              )}
            </span>
          </div>
        </div>

        <div className="mt-6 flex h-10 items-center justify-center">
          {(frame === 4 || frame === 5) && visibleSlogan.length > 0 && (
            <p className="inline-flex items-center font-mono text-[18px] font-semibold tracking-[-0.01em] text-[#55545C] sm:text-[24px]">
              <span>{visibleSlogan}</span>
              <span className="animate-tekser-cursor ml-1 inline-block h-6 w-[2.5px] bg-[#6E56FF]" />
            </p>
          )}
        </div>
      </div>

      {frame !== 6 && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleSkip();
          }}
          className="fixed right-6 bottom-6 rounded-[10px] border border-[#E3E2E8] bg-[#F6F6F8] px-3 py-1.5 text-[12px] font-semibold text-[#55545C] transition-colors hover:bg-[#EEEEF2] hover:text-[#111014]"
        >
          Skip intro
        </button>
      )}
    </div>
  );
}