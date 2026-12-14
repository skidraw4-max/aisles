'use client';

export function ConfirmSubmit({
  name,
  value,
  message,
  className,
  children,
}: {
  name: string;
  value: string;
  message: string;
  className: string;
  children: React.ReactNode;
}) {
  return (
    <button
      className={className}
      type="submit"
      name={name}
      value={value}
      onClick={(event) => {
        if (!window.confirm(message)) event.preventDefault();
      }}
    >{children}</button>
  );
}
