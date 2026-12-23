import type { ReactNode } from 'react';

/** Titled block of a page that shows several tables. */
export function Section({
  title,
  action,
  children
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className='grid gap-3'>
      <div className='flex items-center justify-between gap-2'>
        <h2 className='text-lg font-semibold'>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
