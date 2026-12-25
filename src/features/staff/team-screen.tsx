'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { staffMeQuery } from '@/features/auth/api';
import { useCan } from '@/hooks/use-can';
import { api } from '@/lib/api/client';
import { ApiError, unwrap } from '@/lib/api/page';
import { allRolesQuery, ROLES_KEY, STAFF_KEY, type Member } from './api';

/** Changing the team also changes the member count of the roles. */
const INVALIDATE = [STAFF_KEY, ROLES_KEY];

/** Gives a role to an existing Vytrix account; with `member`, changes or restores that member. */
function AssignRoleButton({ member }: { member?: Member }) {
  const t = useTranslations('staff');
  const { data: roles } = useQuery(allRolesQuery);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('');
  const label = !member ? t('add') : member.is_active ? t('changeRole') : t('reactivate');

  return (
    <ActionDialog
      label={label}
      title={member ? `${label} · ${member.email}` : label}
      description={t('assignHelp')}
      ready={Boolean(email.trim() && role)}
      invalidate={INVALIDATE}
      onOpen={() => {
        setEmail(member?.email ?? '');
        setRole(member?.role.id ?? '');
      }}
      onConfirm={async () => {
        const result = await api.POST('/api/v1/admin/staff/', {
          body: { email: email.trim(), role }
        });
        if (result.response.status === 404) throw new ApiError(404, t('unknownAccount'));
        return unwrap(result);
      }}
    >
      {!member && (
        <div className='grid gap-2'>
          <Label htmlFor='staff-email'>{t('email')}</Label>
          <Input
            id='staff-email'
            type='email'
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
      )}
      <div className='grid gap-2'>
        <Label htmlFor='staff-role'>{t('role')}</Label>
        <NativeSelect id='staff-role' value={role} onChange={(e) => setRole(e.target.value)}>
          <NativeSelectOption value=''>—</NativeSelectOption>
          {roles?.map((r) => (
            <NativeSelectOption key={r.id} value={r.id}>
              {r.name}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
    </ActionDialog>
  );
}

function DeactivateButton({ member }: { member: Member }) {
  const t = useTranslations('staff');
  return (
    <ActionDialog
      label={t('deactivate')}
      title={`${t('deactivate')} · ${member.email}`}
      description={t('deactivateHelp')}
      destructive
      invalidate={INVALIDATE}
      onConfirm={async () => {
        const params = { path: { id: member.user.id } };
        const { error, response } = await api.DELETE('/api/v1/admin/staff/{id}/', { params });
        if (error || !response.ok) unwrap({ error, response });
      }}
    />
  );
}

export function TeamScreen() {
  const t = useTranslations('staff');
  const can = useCan();
  const { data: me } = useQuery(staffMeQuery);
  // The list of roles is only served to staff who manage roles.
  const canAssign = can('staff.manage') && can('role.manage');

  const columns: Column<Member>[] = [
    { header: t('email'), cell: (m) => m.email },
    { header: t('role'), cell: (m) => m.role_name },
    {
      header: t('twoFactor'),
      cell: (m) => (
        <Badge variant={m.totp_enrolled ? 'secondary' : 'outline'}>
          {m.totp_enrolled ? t('enrolled') : t('notEnrolled')}
        </Badge>
      )
    },
    {
      header: t('status'),
      cell: (m) => (
        <Badge variant={m.is_active ? 'secondary' : 'destructive'}>
          {m.is_active ? t('active') : t('inactive')}
        </Badge>
      )
    },
    {
      header: '',
      cell: (m) =>
        m.email === me?.email ? (
          <span className='text-muted-foreground text-xs'>{t('you')}</span>
        ) : (
          <div className='flex flex-wrap gap-2'>
            {canAssign && <AssignRoleButton member={m} />}
            {m.is_active && <DeactivateButton member={m} />}
          </div>
        )
    }
  ];

  return (
    <div className='grid gap-4'>
      {canAssign && (
        <div>
          <AssignRoleButton />
        </div>
      )}
      <ResourceTable
        queryKey={STAFF_KEY}
        rowKey={(m) => m.user.id}
        columns={columns}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/staff/', { params: { query } }))
        }
      />
    </div>
  );
}
