import React from "react";

// Generic card wrapper for all auth pages
const AuthCard = React.memo(function AuthCard({ title, subtitle, className = "", children }) {
  return (
    <section className={`w-full max-w-md mx-auto bg-surface shadow-lg rounded-2xl border border-border-subtle px-6 py-8 ${className}`}>
      {title && (
        <header className="mb-6 text-right">
          <h1 className="text-2xl font-semibold text-foreground mb-1">{title}</h1>
          {subtitle ? (
            <p className="text-sm text-foreground-muted">{subtitle}</p>
          ) : null}
        </header>
      )}
      <div>{children}</div>
    </section>
  );
});

export default AuthCard;
