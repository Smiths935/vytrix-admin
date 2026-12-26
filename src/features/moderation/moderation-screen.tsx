'use client';
import { useFormatter, useTranslations } from 'next-intl';
import { ActionDialog } from '@/components/data/action-dialog';
import { ResourceTable, type Column } from '@/components/data/resource-table';
import { Section } from '@/components/data/section';
import { StatusBadge } from '@/components/data/status-badge';
import { useFeatures } from '@/hooks/use-features';
import { api } from '@/lib/api/client';
import { unwrap } from '@/lib/api/page';
import type { components } from '@/lib/api/schema';

type S = components['schemas'];
type Report = S['StaffReport'];
// `live` comes with the routes of `lib/api/upcoming.ts`.
type Target = Report['target'] | 'live';
type ReviewReport = S['ReviewReport'];
type Video = S['Video'];

const REPORTS_KEY = ['admin', 'reports'] as const;
const REVIEW_REPORTS_KEY = ['admin', 'review-reports'] as const;
const VIDEOS_KEY = ['admin', 'videos'] as const;
const DASHBOARD_KEY = ['admin', 'dashboard'] as const;

function useDay() {
  const format = useFormatter();
  return (iso: string) => format.dateTime(new Date(iso), { dateStyle: 'short' });
}

function useStatusFilter(statuses: string[], initial?: string) {
  const t = useTranslations('moderation');
  const ts = useTranslations('status');
  return {
    name: 'status',
    label: t('status'),
    initial,
    options: statuses.map((value) => ({ value, label: ts(value) }))
  };
}

function ReportTarget({ report }: { report: Report }) {
  const t = useTranslations('moderation');
  return (
    <div className='grid max-w-xs whitespace-normal'>
      <span className='text-muted-foreground text-xs'>{t(`targets.${report.target}`)}</span>
      {report.target_name ? (
        <span className='break-words'>{report.target_name}</span>
      ) : (
        <>
          <span className='text-muted-foreground italic'>{t('targetGone')}</span>
          <code className='text-muted-foreground text-xs break-all select-all'>
            {report.target_id}
          </code>
        </>
      )}
    </div>
  );
}

function CloseReportButton({ report, acted }: { report: Report; acted: boolean }) {
  const t = useTranslations('moderation');
  const label = acted ? t('acted') : t('dismiss');
  return (
    <ActionDialog
      label={label}
      title={label}
      description={acted ? t('actedHelp') : t('dismissHelp')}
      withReason
      invalidate={[REPORTS_KEY, DASHBOARD_KEY]}
      onConfirm={async (comment) =>
        unwrap(
          await api.POST('/api/v1/admin/reports/{id}/close/', {
            params: { path: { id: report.id } },
            body: { acted, comment }
          })
        )
      }
    />
  );
}

function Reports() {
  const t = useTranslations('moderation');
  const day = useDay();
  const statusFilter = useStatusFilter(['open', 'acted', 'dismissed'], 'open');
  const on = useFeatures();
  const targets: Target[] = ['product', 'shop', 'video', 'user'];
  if (on('lives')) targets.push('live');
  const columns: Column<Report>[] = [
    { header: t('date'), cell: (r) => day(r.created_at) },
    { header: t('target'), cell: (r) => <ReportTarget report={r} /> },
    { header: t('reason'), cell: (r) => <p className='max-w-md whitespace-normal'>{r.reason}</p> },
    { header: t('reporter'), cell: (r) => r.reporter_email },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.current_status} resource='report' />
    },
    {
      header: t('actions'),
      cell: (r) =>
        r.current_status === 'open' && (
          <div className='flex flex-wrap gap-2'>
            <CloseReportButton report={r} acted />
            <CloseReportButton report={r} acted={false} />
          </div>
        )
    }
  ];
  return (
    <Section title={t('reports')}>
      <ResourceTable
        queryKey={REPORTS_KEY}
        rowKey={(r) => r.id}
        columns={columns}
        filters={[
          statusFilter,
          {
            name: 'target',
            label: t('target'),
            options: targets.map((value) => ({
              value,
              label: t(`targets.${value}`)
            }))
          }
        ]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/reports/', { params: { query } }))
        }
      />
    </Section>
  );
}

function DecideReviewButton({ report, uphold }: { report: ReviewReport; uphold: boolean }) {
  const t = useTranslations('moderation');
  const label = uphold ? t('hideReview') : t('keepReview');
  return (
    <ActionDialog
      label={label}
      title={label}
      description={uphold ? t('hideReviewHelp') : t('keepReviewHelp')}
      destructive={uphold}
      withReason
      invalidate={[REVIEW_REPORTS_KEY, DASHBOARD_KEY]}
      onConfirm={async (comment) =>
        unwrap(
          await api.POST('/api/v1/admin/review-reports/{id}/decide/', {
            params: { path: { id: report.id } },
            body: { uphold, comment }
          })
        )
      }
    />
  );
}

function ReviewReports() {
  const t = useTranslations('moderation');
  const day = useDay();
  const statusFilter = useStatusFilter(['open', 'upheld', 'dismissed'], 'open');
  const columns: Column<ReviewReport>[] = [
    { header: t('date'), cell: (r) => day(r.created_at) },
    {
      header: t('review'),
      cell: ({ review }) => (
        <div className='grid max-w-md gap-1 whitespace-normal'>
          <span>
            {review.product.title} · {review.shop.name}
          </span>
          <span className='text-muted-foreground text-xs'>
            {review.reviewer} · {t('rating', { rating: review.rating })}
          </span>
          <p>{review.body || t('noText')}</p>
          {review.photos.length > 0 && (
            <div className='flex gap-1'>
              {review.photos.map((url, index) => (
                // Cloudinary already serves resized photos.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={url}
                  src={url}
                  alt={t('photo', { number: index + 1 })}
                  className='size-12 rounded border object-cover'
                />
              ))}
            </div>
          )}
        </div>
      )
    },
    { header: t('reason'), cell: (r) => <p className='max-w-xs whitespace-normal'>{r.reason}</p> },
    { header: t('reporter'), cell: (r) => r.reporter_email },
    {
      header: t('status'),
      cell: (r) => <StatusBadge status={r.current_status} resource='reviewreport' />
    },
    {
      header: t('actions'),
      cell: (r) =>
        r.current_status === 'open' && (
          <div className='flex flex-wrap gap-2'>
            <DecideReviewButton report={r} uphold />
            <DecideReviewButton report={r} uphold={false} />
          </div>
        )
    }
  ];
  return (
    <Section title={t('reviewReports')}>
      <ResourceTable
        queryKey={REVIEW_REPORTS_KEY}
        rowKey={(r) => r.id}
        columns={columns}
        filters={[statusFilter]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/review-reports/', { params: { query } }))
        }
      />
    </Section>
  );
}

function ModerateVideoButton({ video }: { video: Video }) {
  const t = useTranslations('moderation');
  const remove = video.current_status !== 'removed';
  const label = remove ? t('removeVideo') : t('restoreVideo');
  return (
    <ActionDialog
      label={label}
      title={label}
      description={remove ? t('removeVideoHelp') : t('restoreVideoHelp')}
      destructive={remove}
      withReason
      invalidate={[VIDEOS_KEY]}
      onConfirm={async (reason) =>
        unwrap(
          await api.POST('/api/v1/admin/videos/{id}/moderation/', {
            params: { path: { id: video.id } },
            body: { remove, reason }
          })
        )
      }
    />
  );
}

function Videos() {
  const t = useTranslations('moderation');
  const day = useDay();
  const statusFilter = useStatusFilter(['published', 'hidden', 'removed']);
  const columns: Column<Video>[] = [
    { header: t('date'), cell: (v) => day(v.created_at) },
    { header: t('shop'), cell: (v) => v.shop_name },
    {
      header: t('caption'),
      cell: (v) => <p className='max-w-md whitespace-normal'>{v.caption || '—'}</p>
    },
    {
      header: t('status'),
      cell: (v) => <StatusBadge status={v.current_status} resource='video' />
    },
    {
      header: t('actions'),
      cell: (v) => (
        <div className='flex flex-wrap items-center gap-2'>
          {v.url?.startsWith('https://') && (
            <a
              href={v.url}
              target='_blank'
              rel='noreferrer'
              className='text-sm underline underline-offset-4'
            >
              {t('watch')}
            </a>
          )}
          <ModerateVideoButton video={v} />
        </div>
      )
    }
  ];
  return (
    <Section title={t('videos')}>
      <ResourceTable
        queryKey={VIDEOS_KEY}
        rowKey={(v) => v.id}
        columns={columns}
        filters={[statusFilter]}
        fetchPage={async (query) =>
          unwrap(await api.GET('/api/v1/admin/videos/', { params: { query } }))
        }
      />
    </Section>
  );
}

export function ModerationScreen() {
  return (
    <div className='grid gap-8'>
      <Reports />
      <ReviewReports />
      <Videos />
    </div>
  );
}
