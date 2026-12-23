'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { staffMeQuery } from '@/features/auth/api';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import { fetchRoles, ROLES_KEY, type Role } from './api';
import { PermissionPicker } from './permission-picker';

/** The signed-in member may belong to the edited role: their own rights are read again too. */
const INVALIDATE = [ROLES_KEY, staffMeQuery.queryKey];

function CreateRoleButton() {
  const t = useTranslations('roles');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [permissions, setPermissions] = useState<string[]>([]);
  return (
    <ActionDialog
      label={t('create')}
      title={t('create')}
      ready={Boolean(name.trim() && permissions.length)}
      invalidate={INVALIDATE}
      onOpen={() => {
        setName('');
        setDescription('');
        setPermissions([]);
      }}
      onConfirm={async () =>
        unwrap(
          await api.POST('/api/v1/admin/roles/', {
            body: { name: name.trim(), description: description.trim(), permissions }
          })
        )
      }
    >
      <div className='grid gap-3 sm:grid-cols-2'>
        <div className='grid gap-2'>
          <Label htmlFor='role-name'>{t('name')}</Label>
          <Input
            id='role-name'
            required
            maxLength={80}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        <div className='grid gap-2'>
          <Label htmlFor='role-description'>{t('roleDescription')}</Label>
          <Input
            id='role-description'
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
      </div>
      <PermissionPicker value={permissions} onChange={setPermissions} />
    </ActionDialog>
  );
}

function EditRoleButton({ role }: { role: Role }) {
  const t = useTranslations('roles');
  const [permissions, setPermissions] = useState(role.permissions);
  return (
    <ActionDialog
      label={t('edit')}
      title={`${t('edit')} · ${role.name}`}
      description={t('editHelp', { count: role.members })}
      ready={permissions.length > 0}
      invalidate={INVALIDATE}
      onOpen={() => setPermissions(role.permissions)}
      onConfirm={async () =>
        unwrap(
          await api.PUT('/api/v1/admin/roles/{id}/', {
            params: { path: { id: role.id } },
            body: { permissions }
          })
        )
      }
    >
      <PermissionPicker value={permissions} onChange={setPermissions} />
    </ActionDialog>
  );
}

function DeleteRoleButton({ role }: { role: Role }) {
  const t = useTranslations('roles');
  return (
    <ActionDialog
      label={t('delete')}
      title={`${t('delete')} · ${role.name}`}
      description={t('deleteHelp')}
      destructive
      invalidate={INVALIDATE}
      onConfirm={async () => {
        const params = { path: { id: role.id } };
        const { error, response } = await api.DELETE('/api/v1/admin/roles/{id}/', { params });
        if (error || !response.ok) unwrap({ error, response });
      }}
    />
  );
}

/** System roles cannot be changed: their rights are only shown. */
function ViewRoleButton({ role }: { role: Role }) {
  const t = useTranslations('roles');
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size='sm' variant='outline' onClick={() => setOpen(true)}>
        {t('view')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{role.name}</DialogTitle>
            <DialogDescription>{t('systemHelp')}</DialogDescription>
          </DialogHeader>
          <PermissionPicker value={role.permissions} readOnly />
        </DialogContent>
      </Dialog>
    </>
  );
}

export function RolesScreen() {
  const t = useTranslations('roles');
  const columns: Column<Role>[] = [
    { header: t('name'), cell: (r) => r.name },
    { header: t('roleDescription'), cell: (r) => r.description || '—' },
    { header: t('permissions'), cell: (r) => r.permissions.length },
    { header: t('members'), cell: (r) => r.members },
    {
      header: t('type'),
      cell: (r) => <Badge variant='outline'>{r.is_system ? t('system') : t('custom')}</Badge>
    },
    {
      header: '',
      cell: (r) =>
        r.is_system ? (
          <ViewRoleButton role={r} />
        ) : (
          <div className='flex flex-wrap gap-2'>
            <EditRoleButton role={r} />
            {r.members === 0 && <DeleteRoleButton role={r} />}
          </div>
        )
    }
  ];
  return (
    <div className='grid gap-4'>
      <div>
        <CreateRoleButton />
      </div>
      <ResourceTable
        queryKey={ROLES_KEY}
        rowKey={(r) => r.id}
        columns={columns}
        fetchPage={fetchRoles}
      />
    </div>
  );
}
