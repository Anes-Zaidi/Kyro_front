type MarkVariant = "light" | "dark" | "simplified";

const PATHS = {
  light: {
    arcs: [
      { d: "M8 10 Q24 28 52 32", stroke: "#D8D3C6" },
      { d: "M8 24 Q26 30 52 32", stroke: "#B9B4A6" },
      { d: "M8 42 Q26 34 52 32", stroke: "#9C9A8E" },
      { d: "M8 56 Q24 36 52 32", stroke: "#77876B" },
    ],
    stem: "#C68A3E",
    dot: "#C68A3E",
    strokeWidth: 2.4,
    stemWidth: 3.4,
    dotR: 3.6,
  },
  dark: {
    arcs: [
      { d: "M8 10 Q24 28 52 32", stroke: "#5B5A52" },
      { d: "M8 24 Q26 30 52 32", stroke: "#7A796F" },
      { d: "M8 42 Q26 34 52 32", stroke: "#9C9A8E" },
      { d: "M8 56 Q24 36 52 32", stroke: "#8A9A7E" },
    ],
    stem: "#C68A3E",
    dot: "#C68A3E",
    strokeWidth: 2.4,
    stemWidth: 3.4,
    dotR: 3.6,
  },
  simplified: {
    arcs: [
      { d: "M8 10 Q24 28 52 32", stroke: "#D8D3C6" },
      { d: "M8 42 Q26 34 52 32", stroke: "#9C9A8E" },
    ],
    stem: "#C68A3E",
    dot: "#C68A3E",
    strokeWidth: 4,
    stemWidth: 5.5,
    dotR: 5.5,
  },
  simplifiedDark: {
    arcs: [
      { d: "M8 10 Q24 28 52 32", stroke: "#7A796F" },
      { d: "M8 42 Q26 34 52 32", stroke: "#9C9A8E" },
    ],
    stem: "#C68A3E",
    dot: "#C68A3E",
    strokeWidth: 4,
    stemWidth: 5.5,
    dotR: 5.5,
  },
} as const;

export function KyroMark({
  className,
  variant = "light",
}: {
  className?: string;
  variant?: MarkVariant | "simplifiedDark";
}) {
  const palette =
    variant === "simplifiedDark"
      ? PATHS.simplifiedDark
      : variant === "simplified"
        ? PATHS.simplified
        : variant === "dark"
          ? PATHS.dark
          : PATHS.light;

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      {palette.arcs.map((arc) => (
        <path
          key={arc.d}
          d={arc.d}
          stroke={arc.stroke}
          strokeWidth={palette.strokeWidth}
          strokeLinecap="round"
          fill="none"
        />
      ))}
      <path
        d="M52 32 L58 32"
        stroke={palette.stem}
        strokeWidth={palette.stemWidth}
        strokeLinecap="round"
      />
      <circle cx="58" cy="32" r={palette.dotR} fill={palette.dot} />
    </svg>
  );
}

/** @deprecated Use KyroMark — kept for existing imports. */
export function KyroStar({
  className,
  variant = "light",
}: {
  className?: string;
  variant?: MarkVariant | "simplifiedDark";
}) {
  const simplified =
    variant === "simplified" ||
    variant === "simplifiedDark" ||
    className?.includes("size-3") ||
    className?.includes("size-4") ||
    className?.includes("size-5");

  const resolvedVariant = simplified
    ? variant === "dark"
      ? "simplifiedDark"
      : "simplified"
    : variant;

  return <KyroMark className={className} variant={resolvedVariant} />;
}

function KyroWordmark({ className }: { className?: string }) {
  return (
    <span
      className={`font-display font-normal tracking-tight text-text-primary ${className ?? ""}`}
    >
      Kyr<em className="font-medium italic text-primary">o</em>
    </span>
  );
}

export function KyroLogo({ size = "md" }: { size?: "sm" | "md" }) {
  const iconSize = size === "sm" ? "size-5" : "size-6";
  const textSize = size === "sm" ? "text-lg" : "text-xl";

  return (
    <div className="flex items-center gap-2">
      <KyroMark className={iconSize} variant="light" />
      <KyroWordmark className={textSize} />
    </div>
  );
}
