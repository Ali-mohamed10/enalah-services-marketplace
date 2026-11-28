import React from "react";
import { Controller } from "react-hook-form";
import { PhoneInput } from "react-international-phone";
import "react-international-phone/style.css";

/**
 * PhoneInputField Component
 * International phone number input with flag selection and Saudi Arabia (+966) as default.
 */
const PhoneInputField = React.memo(function PhoneInputField({
  id = "phoneNumber",
  name = "phoneNumber",
  label = "رقم الهاتف",
  control,
  error,
  required = true,
}) {
  return (
    <div className="mb-4">
      {label && (
        <label
          htmlFor={id}
          className="block mb-1 text-sm font-medium text-foreground text-right"
        >
          {label}
        </label>
      )}

      <div className="relative" dir="ltr">
        <Controller
          name={name}
          control={control}
          rules={{
            required: required ? "رقم الهاتف مطلوب" : false,
            validate: (val) => {
              if (!val || val.trim() === "") {
                return required ? "رقم الهاتف مطلوب" : true;
              }
              const digits = val.replace(/\D/g, "");
              if (digits.length < 8 || digits.length > 15) {
                return "رقم الهاتف غير صحيح";
              }
              return true;
            },
          }}
          render={({ field: { onChange, value } }) => (
            <div
              className={`flex items-center w-full rounded-lg border bg-surface transition-all ${
                error
                  ? "border-danger ring-1 ring-danger"
                  : "border-border-subtle focus-within:ring-2 focus-within:ring-primary focus-within:border-primary"
              }`}
            >
              <PhoneInput
                defaultCountry="sa"
                value={value || ""}
                onChange={onChange}
                inputProps={{
                  id,
                  autoComplete: "tel",
                  placeholder: "5xxxxxxxx",
                }}
                className="w-full !flex !border-0 !bg-transparent !shadow-none"
                inputClassName="!w-full !h-10 !text-sm !bg-transparent !text-foreground !border-0 !outline-none !shadow-none !px-3 focus:!outline-none focus:!ring-0 focus:!border-0"
                countrySelectorStyleProps={{
                  buttonClassName:
                    "!h-10 !px-3 !bg-transparent hover:!bg-black/5 !border-0 !border-r !border-border-subtle !rounded-l-lg !rounded-r-none flex items-center !outline-none focus:!outline-none !shadow-none",
                  dropdownStyleProps: {
                    className:
                      "!z-[9999] shadow-2xl rounded-xl border border-gray-200 bg-white max-h-60 overflow-y-auto",
                    style: { zIndex: 9999 },
                  },
                }}
              />
            </div>
          )}
        />
      </div>

      {error ? (
        <p className="mt-1 text-xs text-danger text-right">{error}</p>
      ) : null}
    </div>
  );
});

export default PhoneInputField;
