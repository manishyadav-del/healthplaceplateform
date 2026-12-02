import React from 'react';
import { cn } from '@/lib/utils';

const fieldBase =
  'w-full px-3.5 py-2.5 text-sm text-[#17251E] bg-white border border-[#E5ECE7] rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#124B35]/20 focus:border-[#124B35] disabled:bg-[#F7F9F7] disabled:text-[#718078]';

export function FieldWrapper({ label, description, error, required, htmlFor, children, className }) {
  return (
    <div className={cn('space-y-1.5', className)}>
      {label && (
        <label htmlFor={htmlFor} className="block text-xs font-semibold text-[#17251E]">
          {label}
          {required && <span className="text-[#D9534F] ml-0.5">*</span>}
        </label>
      )}
      {children}
      {description && !error && <p className="text-[11px] text-[#718078]">{description}</p>}
      {error && <p className="text-xs text-[#D9534F]">{error}</p>}
    </div>
  );
}

export function InputField({ label, description, error, required, id, className, ...props }) {
  return (
    <FieldWrapper label={label} description={description} error={error} required={required} htmlFor={id}>
      <input
        id={id}
        required={required}
        className={cn(fieldBase, error && 'border-[#D9534F] focus:border-[#D9534F]', className)}
        {...props}
      />
    </FieldWrapper>
  );
}

export function SelectField({ label, description, error, required, id, children, className, ...props }) {
  return (
    <FieldWrapper label={label} description={description} error={error} required={required} htmlFor={id}>
      <select
        id={id}
        required={required}
        className={cn(fieldBase, error && 'border-[#D9534F]', className)}
        {...props}
      >
        {children}
      </select>
    </FieldWrapper>
  );
}

export function TextareaField({ label, description, error, required, id, className, rows = 4, ...props }) {
  return (
    <FieldWrapper label={label} description={description} error={error} required={required} htmlFor={id}>
      <textarea
        id={id}
        rows={rows}
        required={required}
        className={cn(fieldBase, error && 'border-[#D9534F]', className)}
        {...props}
      />
    </FieldWrapper>
  );
}

export function DateField({ label, description, error, required, id, type = 'date', className, ...props }) {
  return (
    <FieldWrapper label={label} description={description} error={error} required={required} htmlFor={id}>
      <input
        id={id}
        type={type}
        required={required}
        className={cn(fieldBase, error && 'border-[#D9534F]', className)}
        {...props}
      />
    </FieldWrapper>
  );
}
