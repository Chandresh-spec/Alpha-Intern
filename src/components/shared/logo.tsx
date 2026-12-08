import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
  showText?: boolean;
  href?: string;
}

export function Logo({ className, showText = true, href = "/" }: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center gap-2.5 font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-md",
        className
      )}
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" className="fill-primary" />
        <path
          d="M9.5 22L15.2 10H17.3L23 22H20.3L19.1 19.2H13.4L12.2 22H9.5ZM14.3 17H18.2L16.25 12.4L14.3 17Z"
          fill="white"
        />
        <circle cx="24" cy="9" r="2" fill="#93C5FD" />
      </svg>
      {showText && (
        <span className="text-lg font-bold tracking-tight">
          Alpha<span className="text-primary">Intern</span>
        </span>
      )}
    </Link>
  );
}
