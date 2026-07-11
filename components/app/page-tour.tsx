"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { KyroStar } from "@/components/kyro-logo";
import {
  getChainNext,
  TOUR_REGISTRY,
  tourRouteForPage,
  type TourPageId,
  type TourStepSide,
} from "@/lib/tours/registry";
import {
  dismissChain,
  isChainActive,
  markTourCompleted,
  startChain,
} from "@/lib/tours/storage";
import { cn } from "@/lib/utils";
import { track } from "@/lib/analytics";

type PageTourProps = {
  pageId: TourPageId;
  active: boolean;
  stepIndex: number;
  onStepChange: (index: number) => void;
  onClose: () => void;
  onChainNext?: () => void;
  onNavigateTour?: (pageId: TourPageId) => void;
  showChainPrompt?: boolean;
  firstName?: string;
};

const POPOVER_W = 320;
const POPOVER_H = 200;
const GAP = 12;
const PAD = 16;

function getAnchorElement(anchor: string): HTMLElement | null {
  return document.querySelector(`[data-tour="${anchor}"]`);
}

function getAnchorRect(anchor: string): DOMRect | null {
  const rect = getAnchorElement(anchor)?.getBoundingClientRect() ?? null;
  if (!rect || rect.width <= 0 || rect.height <= 0) return null;
  return rect;
}

function waitForAnchorVisible(
  anchor: string,
  callback: () => void,
  maxMs = 1500,
): () => void {
  let cancelled = false;
  const started = Date.now();

  const tick = () => {
    if (cancelled) return;
    const rect = getAnchorRect(anchor);
    if (rect) {
      callback();
      return;
    }
    if (Date.now() - started >= maxMs) {
      callback();
      return;
    }
    requestAnimationFrame(tick);
  };

  requestAnimationFrame(tick);
  return () => {
    cancelled = true;
  };
}

function scrollAnchorIntoView(el: HTMLElement, reducedMotion: boolean) {
  el.scrollIntoView({
    behavior: reducedMotion ? "instant" : "smooth",
    block: "center",
    inline: "nearest",
  });
}

function getScrollableParent(el: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = el.parentElement;
  while (node && node !== document.body) {
    const { overflowY } = getComputedStyle(node);
    if (
      (overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") &&
      node.scrollHeight > node.clientHeight
    ) {
      return node;
    }
    node = node.parentElement;
  }
  return null;
}

function waitForScrollSettle(
  el: HTMLElement,
  reducedMotion: boolean,
  callback: () => void,
): () => void {
  if (reducedMotion) {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
  }

  let settled = false;
  const finish = () => {
    if (settled) return;
    settled = true;
    callback();
  };

  const scrollParent = getScrollableParent(el);
  const onScrollEnd = () => finish();

  window.addEventListener("scrollend", onScrollEnd, { once: true, capture: true });
  scrollParent?.addEventListener("scrollend", onScrollEnd, { once: true });

  const timer = window.setTimeout(finish, 400);

  return () => {
    settled = true;
    window.clearTimeout(timer);
    window.removeEventListener("scrollend", onScrollEnd, { capture: true });
    scrollParent?.removeEventListener("scrollend", onScrollEnd);
  };
}

function fitsBottom(rect: DOMRect): boolean {
  return rect.bottom + GAP + POPOVER_H <= window.innerHeight - PAD;
}

function fitsTop(rect: DOMRect): boolean {
  return rect.top - GAP - POPOVER_H >= PAD;
}

function fitsLeft(rect: DOMRect): boolean {
  return rect.left - GAP - POPOVER_W >= PAD;
}

function fitsRight(rect: DOMRect): boolean {
  return rect.right + GAP + POPOVER_W <= window.innerWidth - PAD;
}

function resolveSide(rect: DOMRect, preferred: TourStepSide): TourStepSide {
  if (preferred === "bottom" && !fitsBottom(rect) && fitsTop(rect)) return "top";
  if (preferred === "top" && !fitsTop(rect) && fitsBottom(rect)) return "bottom";
  if (preferred === "left" && !fitsLeft(rect) && fitsRight(rect)) return "right";
  if (preferred === "right" && !fitsRight(rect) && fitsLeft(rect)) return "left";
  return preferred;
}

function clampHorizontal(centerX: number): number {
  return Math.min(
    Math.max(PAD, centerX - POPOVER_W / 2),
    window.innerWidth - POPOVER_W - PAD,
  );
}

function clampVertical(top: number): number {
  return Math.min(
    Math.max(PAD, top),
    window.innerHeight - POPOVER_H - PAD,
  );
}

function computePopoverStyle(
  rect: DOMRect | null,
  preferred: TourStepSide = "bottom",
): React.CSSProperties {
  const base: React.CSSProperties = {
    position: "fixed",
    width: POPOVER_W,
    maxWidth: `min(${POPOVER_W}px, calc(100vw - ${PAD * 2}px))`,
    zIndex: 10001,
  };

  if (!rect || (rect.width === 0 && rect.height === 0)) {
    return {
      ...base,
      top: "50%",
      left: "50%",
      transform: "translate(-50%, -50%)",
    };
  }

  const side = resolveSide(rect, preferred);

  switch (side) {
    case "top":
      return {
        ...base,
        left: clampHorizontal(rect.left + rect.width / 2),
        top: clampVertical(rect.top - GAP - POPOVER_H),
      };
    case "left":
      return {
        ...base,
        left: clampHorizontal(rect.left - GAP - POPOVER_W / 2),
        top: clampVertical(rect.top),
      };
    case "right":
      return {
        ...base,
        left: clampHorizontal(rect.right + GAP + POPOVER_W / 2),
        top: clampVertical(rect.top),
      };
    case "bottom":
    default:
      return {
        ...base,
        left: clampHorizontal(rect.left + rect.width / 2),
        top: clampVertical(rect.bottom + GAP),
      };
  }
}

export function PageTour({
  pageId,
  active,
  stepIndex,
  onStepChange,
  onClose,
  onChainNext,
  onNavigateTour,
  showChainPrompt,
  firstName,
}: PageTourProps) {
  const router = useRouter();
  const tour = TOUR_REGISTRY[pageId];
  const step = tour?.steps[stepIndex];
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [mounted, setMounted] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    setMounted(true);
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!active || !step) return;
    track("tour_step_viewed", { page: pageId, step: stepIndex + 1 });
  }, [active, pageId, step, stepIndex]);

  const refreshRect = useCallback(() => {
    if (!step) return;
    setRect(getAnchorRect(step.anchor));
  }, [step]);

  useEffect(() => {
    if (!active || !step) return;

    let scrollCleanup = () => {};
    let anchorCleanup = () => {};

    const bindAnchor = () => {
      const el = getAnchorElement(step.anchor);
      if (el) {
        scrollAnchorIntoView(el, reducedMotion);
        scrollCleanup = waitForScrollSettle(el, reducedMotion, refreshRect);
      } else {
        refreshRect();
      }
    };

    anchorCleanup = waitForAnchorVisible(step.anchor, bindAnchor);

    const onLayout = () => refreshRect();
    window.addEventListener("resize", onLayout);
    window.addEventListener("scroll", onLayout, true);

    const el = getAnchorElement(step.anchor);
    const observer = el ? new ResizeObserver(onLayout) : null;
    if (el && observer) observer.observe(el);

    return () => {
      anchorCleanup();
      scrollCleanup();
      window.removeEventListener("resize", onLayout);
      window.removeEventListener("scroll", onLayout, true);
      observer?.disconnect();
    };
  }, [active, step, stepIndex, refreshRect, reducedMotion]);

  // Ensure Today tour stays on the chat tab once when tour opens.
  useEffect(() => {
    if (!active || pageId !== "today") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tab") === "chat") return;
    router.replace("/today?tab=chat", { scroll: false });
  }, [active, pageId, router]);

  if (!mounted || !active || !step || !tour) return null;

  const isLast = stepIndex >= tour.steps.length - 1;
  const chainNext = getChainNext(pageId);
  const inChain = showChainPrompt || (isLast && chainNext && isChainActive());
  const preferredSide = step.side ?? "bottom";
  const resolvedSide = rect ? resolveSide(rect, preferredSide) : preferredSide;

  function finishTour() {
    markTourCompleted(pageId);
    track("tour_completed", { page: pageId, step: stepIndex + 1 });
    onClose();
  }

  function handleNext() {
    if (!isLast) {
      onStepChange(stepIndex + 1);
      return;
    }
    finishTour();
  }

  function handleSkip() {
    markTourCompleted(pageId);
    dismissChain();
    track("tour_dismissed", { page: pageId, step: stepIndex + 1 });
    onClose();
  }

  function goToTourPage(nextPageId: TourPageId) {
    onNavigateTour?.(nextPageId);
    router.push(tourRouteForPage(nextPageId));
  }

  function handleShowMeAround() {
    finishTour();
    startChain();
    onChainNext?.();
    if (chainNext) goToTourPage(chainNext);
  }

  function handleExploreAlone() {
    finishTour();
    dismissChain();
    onClose();
  }

  function handleChainContinue() {
    finishTour();
    if (chainNext) goToTourPage(chainNext);
    else onClose();
  }

  const title =
    pageId === "today" && stepIndex === 0 && firstName
      ? `Hey ${firstName}, talk to Kyro`
      : step.title;

  const body =
    pageId === "today" && stepIndex === 0 && firstName
      ? "This is your home base. Unload what's on your mind — Kyro will sort it and ask you to confirm."
      : step.body;

  const content = (
    <>
      {rect ? (
        <button
          type="button"
          aria-label="Skip tour"
          className={cn(
            "page-tour-backdrop fixed inset-0 z-[10000] cursor-default border-0 bg-transparent p-0",
            !reducedMotion && "animate-in fade-in-0 duration-200",
          )}
          onClick={handleSkip}
        >
          <span
            className={cn(
              "page-tour-spotlight pointer-events-none absolute rounded-lg ring-2 ring-primary ring-offset-2 ring-offset-transparent",
              reducedMotion && "page-tour-spotlight--instant",
            )}
            style={{
              top: rect.top - 4,
              left: rect.left - 4,
              width: rect.width + 8,
              height: rect.height + 8,
              boxShadow: "0 0 0 9999px rgba(0,0,0,0.5)",
            }}
          />
        </button>
      ) : (
        <button
          type="button"
          aria-label="Skip tour"
          className={cn(
            "page-tour-backdrop fixed inset-0 z-[10000] cursor-default border-0 bg-black/50 p-0",
            !reducedMotion && "animate-in fade-in-0 duration-200",
          )}
          onClick={handleSkip}
        />
      )}

      <div
        key={`${pageId}-${stepIndex}`}
        className={cn(
          "page-tour-popover rounded-[var(--radius-card)] border border-border bg-surface p-5",
          !reducedMotion && [
            "animate-in fade-in-0 zoom-in-95 duration-200",
            resolvedSide === "top" && "slide-in-from-bottom-2",
            resolvedSide === "bottom" && "slide-in-from-top-2",
            resolvedSide === "left" && "slide-in-from-right-2",
            resolvedSide === "right" && "slide-in-from-left-2",
          ],
        )}
        style={{
          ...computePopoverStyle(rect, preferredSide),
          boxShadow: "var(--shadow-lg)",
        }}
        role="dialog"
        aria-modal="true"
      >
        <div className="mb-3 flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-full bg-text-primary">
            <KyroStar className="size-4 text-surface" variant="simplifiedDark" />
          </div>
          <span className="text-xs font-medium text-text-muted">
            {stepIndex + 1} of {tour.steps.length}
          </span>
        </div>

        <h3 className="text-base font-semibold text-text-primary">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
          {body}
        </p>

        {showChainPrompt && isLast ? (
          <div className="mt-4 flex flex-col gap-2">
            {chainNext && (
              <button
                type="button"
                onClick={handleShowMeAround}
                className="w-full rounded-[var(--radius-button)] bg-text-primary py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                Show me around → {TOUR_REGISTRY[chainNext].label}
              </button>
            )}
            <button
              type="button"
              onClick={handleExploreAlone}
              className="w-full rounded-[var(--radius-button)] border border-border py-2.5 text-sm font-medium text-text-secondary hover:text-text-primary"
            >
              Explore on my own
            </button>
          </div>
        ) : inChain && isLast && chainNext ? (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={handleSkip}
              className="text-sm font-medium text-text-muted hover:text-text-secondary"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleChainContinue}
              className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              Next: {TOUR_REGISTRY[chainNext].label}
            </button>
          </div>
        ) : (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={handleSkip}
              className="text-sm font-medium text-text-muted hover:text-text-secondary"
            >
              Skip
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="rounded-[var(--radius-button)] bg-text-primary px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              {isLast ? "Done" : "Next"}
            </button>
          </div>
        )}
      </div>
    </>
  );

  return createPortal(content, document.body);
}
