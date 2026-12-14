import React from "react";

export function StarryBackground({
  className = "",
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={`relative starry-surface overflow-x-hidden ${className}`}>
      <div className="relative z-10 flex min-h-screen flex-col">{children}</div>
    </div>
  );
}
