'use client';
import { useTranslations } from 'next-intl';
import { ActionDialog } from './action-dialog';

/** Deletes a record after confirmation. The API refuses it, and says why, when it is in use. */
export function DeleteButton({
  name,
  invalidate,
  onDelete
}: {
  name: string;
  invalidate: readonly (readonly unknown[])[];
  onDelete: () => Promise<unknown>;
}) {
  const t = useTranslations('action');
  return (
    <ActionDialog
      label={t('delete')}
      title={t('deleteTitle', { name })}
      description={t('deleteHelp')}
      destructive
      invalidate={invalidate}
      onConfirm={onDelete}
    />
  );
}
