import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  ChevronRight,
  Minus,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface KpiCardProps {
  title: string;
  value: string;
  growth?: number | null;
  suffix?: string;
  note: string;
  href?: string;
}

export function KpiCard({
  title,
  value,
  growth,
  suffix = "%",
  note,
  href,
}: KpiCardProps) {
  const Direction =
    growth && growth < 0 ? ArrowDownRight : growth === 0 ? Minus : ArrowUpRight;

  const content = (
    <>
      <div className="kpi-label">
        <span>{title}</span>
        {href && (
          <ChevronRight
            className="size-4 shrink-0 text-[var(--ink-muted)]"
            aria-hidden="true"
          />
        )}
      </div>
      <p className="kpi-number tabular-nums">{value}</p>
      <div className="kpi-delta-row tabular-nums">
        {growth !== undefined &&
          (growth === null ? (
            <span className="delta-neutral">New baseline</span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                growth < 0
                  ? "delta-negative"
                  : growth > 0
                    ? "delta-positive"
                    : "delta-neutral",
              )}
            >
              <Direction className="size-3.5 shrink-0" aria-hidden="true" />
              {growth > 0 ? "+" : ""}
              {growth.toFixed(1)}
              {suffix === " pp" ? (
                <>
                  {" "}
                  <abbr title="Percentage points" className="no-underline">
                    pp
                  </abbr>
                </>
              ) : (
                suffix
              )}
            </span>
          ))}
        <span>{note}</span>
      </div>
    </>
  );

  if (href) {
    return (
      <Link href={href} className="kpi-cell">
        {content}
      </Link>
    );
  }

  return <article className="kpi-cell">{content}</article>;
}
