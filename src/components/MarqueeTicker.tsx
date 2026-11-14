"use client";

import React from "react";

const ITEMS = Array.from({ length: 10 }, (_, idx) => idx);

function MarqueeTrack() {
  return (
    <div className="flex shrink-0 items-center">
      {ITEMS.map((id) => (
        <div key={id} className="flex shrink-0 items-center">
          <span className="px-6 text-[18px] font-extrabold tracking-[-0.02em] whitespace-nowrap text-white sm:px-8 sm:text-[22px]">
            Check. Counter. Get paid.
          </span>
          <svg
            className="h-5 w-5 shrink-0 text-[#6E56FF]"
            viewBox="0 0 40 44"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M6 3C3.79086 3 2 4.79086 2 7V21.5C2 31.4 10.1 38.6 18.6 41.6C19.5 41.9 20.5 41.9 21.4 41.6C29.9 38.6 38 31.4 38 21.5V15L26 3H6Z"
              fill="#6E56FF"
            />
            <path d="M26 3L38 15H29C27.3431 15 26 13.6569 26 12V3Z" fill="#B3A6FF" />
            <path
              d="M13.5 22.5L18 27L27 17.5"
              stroke="#FFFFFF"
              strokeWidth="4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ))}
    </div>
  );
}

export function MarqueeTicker() {
  return (
    <div
      aria-label="Check. Counter. Get paid."
      className="relative w-full overflow-hidden border-y border-[#111014] bg-[#111014] py-4 select-none"
    >
      <div className="animate-tekser-marquee">
        <MarqueeTrack />
        <MarqueeTrack />
      </div>
    </div>
  );
}