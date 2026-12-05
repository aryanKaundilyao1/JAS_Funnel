"use client";

import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

function buildDescribedBy(
  existing: string | undefined,
  hintId: string | undefined,
  errorId: string | undefined,
): string | undefined {
  const parts = [existing, hintId, errorId].filter(Boolean);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "prefix"> {
  label: string;
  hint?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  (
    {
      label,
      hint,
      error,
      prefix,
      suffix,
      id,
      className = "",
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const inputId = id ?? generatedId;
    const hintId = hint ? `${inputId}-hint` : undefined;
    const errorId = error ? `${inputId}-error` : undefined;
    const describedBy = buildDescribedBy(ariaDescribedBy, hintId, errorId);

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={inputId}
          className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#1A1B21]"
        >
          {label}
          {props.required && (
            <span className="text-[#B91C1C] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <div
          className={`flex items-center rounded-[8px] border bg-[#FFFFFF] transition-colors duration-150 focus-within:ring-2 focus-within:ring-[#1F3B8F] focus-within:border-[#1F3B8F] ${
            error ? "border-[#B91C1C]" : "border-[#D5D6E0]"
          }`}
        >
          {prefix && (
            <span className="pl-3 pr-1 font-sans text-[14px] text-[#444651] select-none">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`w-full min-h-[44px] px-3 py-2 bg-transparent font-sans text-[15px] leading-[20px] text-[#1A1B21] placeholder:text-[#6E707D] focus:outline-none disabled:opacity-50 ${className}`}
            {...props}
          />
          {suffix && (
            <span className="pr-3 pl-1 font-sans text-[14px] text-[#444651] select-none">
              {suffix}
            </span>
          )}
        </div>

        {hint && (
          <p id={hintId} className="font-sans text-[13px] leading-[18px] text-[#444651]">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="font-sans text-[13px] font-bold leading-[18px] text-[#B91C1C]"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Input.displayName = "Input";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options?: readonly SelectOption[];
  hint?: string;
  error?: string;
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  (
    {
      label,
      options,
      hint,
      error,
      placeholder,
      id,
      className = "",
      children,
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const selectId = id ?? generatedId;
    const hintId = hint ? `${selectId}-hint` : undefined;
    const errorId = error ? `${selectId}-error` : undefined;
    const describedBy = buildDescribedBy(ariaDescribedBy, hintId, errorId);

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={selectId}
          className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#1A1B21]"
        >
          {label}
          {props.required && (
            <span className="text-[#B91C1C] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <select
          ref={ref}
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full min-h-[44px] px-3 py-2 rounded-[8px] border bg-[#FFFFFF] font-sans text-[15px] leading-[20px] text-[#1A1B21] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#1F3B8F] focus:border-[#1F3B8F] disabled:opacity-50 ${
            error ? "border-[#B91C1C]" : "border-[#D5D6E0]"
          } ${className}`}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={props.required}>
              {placeholder}
            </option>
          )}
          {options
            ? options.map((opt) => (
                <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))
            : children}
        </select>

        {hint && (
          <p id={hintId} className="font-sans text-[13px] leading-[18px] text-[#444651]">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="font-sans text-[13px] font-bold leading-[18px] text-[#B91C1C]"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Select.displayName = "Select";

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      label,
      hint,
      error,
      id,
      rows = 4,
      className = "",
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const textareaId = id ?? generatedId;
    const hintId = hint ? `${textareaId}-hint` : undefined;
    const errorId = error ? `${textareaId}-error` : undefined;
    const describedBy = buildDescribedBy(ariaDescribedBy, hintId, errorId);

    return (
      <div className="flex flex-col gap-1.5">
        <label
          htmlFor={textareaId}
          className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#1A1B21]"
        >
          {label}
          {props.required && (
            <span className="text-[#B91C1C] ml-0.5" aria-hidden="true">
              *
            </span>
          )}
        </label>

        <textarea
          ref={ref}
          id={textareaId}
          rows={rows}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`w-full px-3 py-2.5 rounded-[8px] border bg-[#FFFFFF] font-sans text-[15px] leading-[22px] text-[#1A1B21] placeholder:text-[#6E707D] transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-[#1F3B8F] focus:border-[#1F3B8F] disabled:opacity-50 ${
            error ? "border-[#B91C1C]" : "border-[#D5D6E0]"
          } ${className}`}
          {...props}
        />

        {hint && (
          <p id={hintId} className="font-sans text-[13px] leading-[18px] text-[#444651]">
            {hint}
          </p>
        )}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="font-sans text-[13px] font-bold leading-[18px] text-[#B91C1C]"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Textarea.displayName = "Textarea";

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  description?: string;
  error?: string;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(
  (
    {
      label,
      description,
      error,
      id,
      className = "",
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const checkboxId = id ?? generatedId;
    const descId = description ? `${checkboxId}-desc` : undefined;
    const errorId = error ? `${checkboxId}-error` : undefined;
    const describedBy = buildDescribedBy(ariaDescribedBy, descId, errorId);

    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-start gap-3 min-h-[44px] py-1">
          <input
            ref={ref}
            id={checkboxId}
            type="checkbox"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            className={`mt-0.5 w-5 h-5 shrink-0 rounded-[4px] border border-[#6E707D] text-[#1F3B8F] accent-[#1F3B8F] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2 ${className}`}
            {...props}
          />
          <div className="flex flex-col gap-0.5">
            <label
              htmlFor={checkboxId}
              className="font-sans text-[15px] font-bold leading-[20px] text-[#1A1B21] cursor-pointer"
            >
              {label}
              {props.required && (
                <span className="text-[#B91C1C] ml-0.5" aria-hidden="true">
                  *
                </span>
              )}
            </label>
            {description && (
              <p
                id={descId}
                className="font-sans text-[13px] leading-[18px] text-[#444651]"
              >
                {description}
              </p>
            )}
          </div>
        </div>
        {error && (
          <p
            id={errorId}
            role="alert"
            className="font-sans text-[13px] font-bold leading-[18px] text-[#B91C1C] pl-8"
          >
            {error}
          </p>
        )}
      </div>
    );
  },
);
Checkbox.displayName = "Checkbox";

export interface SliderProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "type" | "onChange"> {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  formatValue?: (value: number) => string;
  hint?: string;
}

export const Slider = forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      label,
      value,
      min,
      max,
      step = 1,
      onChange,
      formatValue,
      hint,
      id,
      className = "",
      "aria-describedby": ariaDescribedBy,
      ...props
    },
    ref,
  ) => {
    const generatedId = useId();
    const sliderId = id ?? generatedId;
    const hintId = hint ? `${sliderId}-hint` : undefined;
    const describedBy = buildDescribedBy(ariaDescribedBy, hintId, undefined);
    const displayValue = formatValue ? formatValue(value) : String(value);

    return (
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <label
            htmlFor={sliderId}
            className="font-sans text-[13px] font-bold leading-[18px] tracking-[0.2px] text-[#1A1B21]"
          >
            {label}
          </label>
          <span className="font-mono text-[14px] font-medium text-[#1F3B8F] tabular-nums">
            {displayValue}
          </span>
        </div>

        <input
          ref={ref}
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-describedby={describedBy}
          onChange={(e) => onChange(Number(e.target.value))}
          className={`w-full h-2 rounded-full bg-[#E5E4EC] accent-[#1F3B8F] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3B8F] focus-visible:ring-offset-2 ${className}`}
          {...props}
        />

        {hint && (
          <p id={hintId} className="font-sans text-[13px] leading-[18px] text-[#444651]">
            {hint}
          </p>
        )}
      </div>
    );
  },
);
Slider.displayName = "Slider";
