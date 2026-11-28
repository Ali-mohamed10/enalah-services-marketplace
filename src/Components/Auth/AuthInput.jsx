import React from "react";

// Reusable input with label, icon, and error text.
const AuthInput = React.memo(function AuthInput({
  id,
  label,
  type = "text",
  icon,
  error,
  register,
  autoComplete,
  ...rest
}) {
  return (
    <div className="mb-4">
      <label
        htmlFor={id}
        className="block mb-1 text-sm font-medium text-foreground text-right"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={id}
          type={type}
          dir="rtl"
          className={`w-full rounded-lg border px-10 py-2 text-sm bg-surface text-foreground placeholder:text-foreground-soft focus:outline-none focus:ring-2 focus:ring-primary focus:border-primary ${
            error ? "border-danger" : "border-border-subtle"
          }`}
          autoComplete={autoComplete}
          {...(register || {})}
          {...rest}
        />
        {icon ? (
          <span className="absolute right-3 text-gray-500 flex items-center pointer-events-none">
            {icon}
          </span>
        ) : null}
      </div>
      {error ? (
        <p className="mt-1 text-xs text-danger text-right">{error}</p>
      ) : null}
    </div>
  );
});

export default AuthInput;
