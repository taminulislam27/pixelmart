import { forwardRef } from "react";

type Props = React.InputHTMLAttributes<HTMLInputElement> & { label: string; error?: string };

const Field = forwardRef<HTMLInputElement, Props>(function Field({ label, error, id, ...rest }, ref) {
  const fid = id ?? rest.name;
  return (
    <div>
      <label htmlFor={fid} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={fid}
        aria-invalid={!!error}
        className="w-full rounded-[var(--radius-btn)] border border-line bg-paper px-3 py-2.5 text-sm outline-none transition focus:border-ink focus:ring-2 focus:ring-accent/40"
        {...rest}
      />
      {error && <p className="mt-1 text-xs text-danger">{error}</p>}
    </div>
  );
});
export default Field;
