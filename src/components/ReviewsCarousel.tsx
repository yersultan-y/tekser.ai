"use client";

import React, { useState } from "react";

interface ReviewItem {
  id: string;
  name: string;
  age: number;
  role: string;
  location: string;
  badgeText: string;
  badgeVariant: "safe" | "violet";
  candidatePaths: string[];
  initials: string;
  quoteEn: string;
  quoteRu: string;
}

const REVIEWS: ReviewItem[] = [
  {
    id: "zhanibek-sydykov",
    name: "Zhanibek Sydykov",
    age: 31,
    role: "Senior Backend Engineer",
    location: "Austin, TX",
    badgeText: "+$19K salary",
    badgeVariant: "safe",
    candidatePaths: [
      "/zhanibek.webp",
      "/zhanibek.webp",
      "/zhanibek.webp",
      "/zhanibek.webp",
      "/reviews/zhanibek.webp",
      "/reviews/zhanibek.webp",
    ],
    initials: "ZS",
    quoteEn:
      "Found a hidden clause assigning all my side projects to the company and showed the offer was 16% below market. Sent the generated counter-offer — raised my base by +$19,000.",
    quoteRu:
      "Нашло скрытый пункт о передаче всех моих пет-проектов компании и показало, что оффер на 16% ниже рынка. Отправил сгенерированный контр-оффер — подняли базу на +$19,000.",
  },
  {
    id: "arman-nurgaziyev",
    name: "Arman Nurgaziyev",
    age: 28,
    role: "Freelance Product Designer",
    location: "Brooklyn, NY",
    badgeText: "Protected SOW",
    badgeVariant: "violet",
    candidatePaths: [
      "/arman.webp",
      "/arman.png",
      "/arman.jpeg",
      "/arman.webp",
      "/reviews/arman.jpg",
      "/reviews/arman.png",
    ],
    initials: "AN",
    quoteEn:
      "I check every new client SOW here. Yesterday it caught vague revision language that would have left my edits unpaid, and I inserted the ready-made protective clause immediately.",
    quoteRu:
      "Проверяю здесь каждый новый клиентский SOW. Вчера поймала расплывчатую формулировку, из-за которой мне бы не оплатили правки, и сразу вставила готовый абзац защиты.",
  },
  {
    id: "eduard-tupikov",
    name: "Eduard Tupikov",
    age: 36,
    role: "Remote DevOps Lead",
    location: "Seattle, WA",
    badgeText: "Saved from scam",
    badgeVariant: "safe",
    candidatePaths: [
      "/eduard.webp",
      "/eduard.png",
      "/eduard.jpeg",
      "/eduard.webp",
      "/reviews/eduard.jpg",
      "/reviews/eduard.png",
    ],
    initials: "ET",
    quoteEn:
      "Detected a scam offer with a spoofed recruiter domain and predatory signing-bonus traps before I ever sent my personal documents.",
    quoteRu:
      "Распознало скам-оффер с поддельным доменом рекрутера до того, как я отправил свои документы.",
  },
];

function FiveStars() {
  return (
    <div
      className="flex items-center gap-1 text-[#6E56FF]"
      aria-label="5 out of 5 stars"
    >
      {[0, 1, 2, 3, 4].map((idx) => (
        <svg
          key={idx}
          className="h-4 w-4 fill-current"
          viewBox="0 0 20 20"
          aria-hidden="true"
        >
          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
        </svg>
      ))}
    </div>
  );
}

function ReviewCard({
  review,
  lang,
}: {
  review: ReviewItem;
  lang: "EN" | "RU";
}) {
  const [pathIdx, setPathIdx] = useState(0);
  const currentSrc = review.candidatePaths[pathIdx];

  return (
    <article className="mx-3 flex w-[360px] shrink-0 flex-col justify-between rounded-[20px] border border-[#E3E2E8] bg-white p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#CFCED6] sm:w-[420px] sm:p-8">
      <div>
        <div className="flex items-center justify-between gap-2">
          <FiveStars />
          <span
            className={`inline-flex h-7 items-center rounded-full px-3 text-[13px] font-semibold ${
              review.badgeVariant === "safe"
                ? "bg-[#ECFDF3] text-[#067647]"
                : "bg-[#E9E5FF] text-[#4A33D9]"
            }`}
          >
            ✓ {review.badgeText}
          </span>
        </div>

        <p className="mt-4 text-[15px] leading-[24px] font-normal text-[#111014]">
          &ldquo;{lang === "EN" ? review.quoteEn : review.quoteRu}&rdquo;
        </p>
      </div>

      <div className="mt-6 flex items-center gap-3.5 border-t border-[#E3E2E8] pt-4">
        {currentSrc ? (
          <img
            src={currentSrc}
            alt={review.name}
            onError={() => setPathIdx((prev) => prev + 1)}
            className="h-12 w-12 shrink-0 rounded-full border border-[#E3E2E8] object-cover"
          />
        ) : (
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E9E5FF] text-[14px] font-bold text-[#4A33D9]">
            {review.initials}
          </div>
        )}
        <div>
          <h4 className="text-[15px] font-bold text-[#111014]">
            {review.name}, {review.age}
          </h4>
          <p className="text-[13px] font-medium text-[#6B6A73]">
            {review.role} ({review.location})
          </p>
        </div>
      </div>
    </article>
  );
}

export function ReviewsCarousel() {
  const [lang, setLang] = useState<"EN" | "RU">("RU");

  return (
    <section
      id="reviews"
      aria-label="Customer Reviews"
      className="overflow-hidden border-y border-[#E3E2E8] bg-[#F6F6F8] py-16 sm:py-24"
    >
      <div className="mx-auto max-w-[1200px] px-6 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="text-[13px] font-semibold tracking-[0.06em] text-[#55545C] uppercase">
              VERIFIED USER OUTCOMES
            </span>
            <h2 className="mt-2 text-[30px] leading-[36px] font-extrabold tracking-[-0.03em] text-[#111014] sm:text-[40px] sm:leading-[46px]">
              Trusted by US engineers, designers &amp; freelancers who refused to
              sign <span className="text-[#6E56FF]">blind.</span>
            </h2>
          </div>

          <div className="flex items-center gap-1 rounded-[14px] border border-[#E3E2E8] bg-white p-1">
            <button
              type="button"
              onClick={() => setLang("RU")}
              className={`rounded-[10px] px-3 py-1 text-[13px] font-semibold transition-colors ${
                lang === "RU"
                  ? "bg-[#111014] text-white"
                  : "text-[#6B6A73] hover:text-[#111014]"
              }`}
            >
              RU
            </button>
            <button
              type="button"
              onClick={() => setLang("EN")}
              className={`rounded-[10px] px-3 py-1 text-[13px] font-semibold transition-colors ${
                lang === "EN"
                  ? "bg-[#111014] text-white"
                  : "text-[#6B6A73] hover:text-[#111014]"
              }`}
            >
              EN
            </button>
          </div>
        </div>
      </div>

      {/* Right-to-Left Infinite Carousel Track (3x repeated for seamless wide-screen loop) */}
      <div className="relative mt-10 w-full overflow-hidden py-2">
        <div className="animate-tekser-carousel">
          {[0, 1, 2].map((groupIdx) => (
            <div key={groupIdx} className="flex shrink-0">
              {REVIEWS.map((review) => (
                <ReviewCard
                  key={`${groupIdx}-${review.id}`}
                  review={review}
                  lang={lang}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}