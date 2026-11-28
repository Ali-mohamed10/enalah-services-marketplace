import React from "react";

const AuthButton = React.memo(function AuthButton({
  type = "button",
  loading = false,
  fullWidth = true,
  variant = "primary",
  children,
  ...rest
}) {
  const baseClasses =
    "inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-60 disabled:cursor-not-allowed";

  const variantClasses =
    variant === "outline"
      ? "border-2 border-border-strong text-foreground hover:bg-surface-alt bg-surface"
      : variant === "secondary"
      ? "bg-secondary text-secondary-foreground hover:bg-secondary-muted"
      : "bg-primary text-primary-foreground hover:bg-primary-muted";

  return (
    <button
      type={type}
      className={`${baseClasses} ${variantClasses} ${
        fullWidth ? "w-full" : ""
      }`}
      disabled={loading || rest.disabled}
      {...rest}
    >
      {loading ? (
        <span className="inline-flex items-center gap-2">
          <span className="h-4 w-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
          <span>جاري المعالجة...</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
});

export default AuthButton;
