'use client';
import { useEffect, useRef, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocale, useTranslations } from 'next-intl';
import { ActionDialog, useStaffAction } from '@/components/data/action-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { staffMeQuery } from '@/features/auth/api';
import { ApiError } from '@/lib/api/page';
import {
  EMAILS_KEY,
  previewQuery,
  resetEmail,
  saveEmail,
  sendTest,
  type Email,
  type Lang,
  type Texts
} from './api';

const FIELDS = ['title_fr', 'body_fr', 'title_en', 'body_en'] as const;
const PREVIEW_DELAY_MS = 500;

const textsOf = (mail: Texts): Texts => ({
  title_fr: mail.title_fr,
  body_fr: mail.body_fr,
  title_en: mail.title_en,
  body_en: mail.body_en
});

function useDebounced<T>(value: T, delay: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

function Preview({ code, lang, texts }: { code: string; lang: Lang; texts: Texts }) {
  const t = useTranslations('emails');
  const { data, error } = useQuery(previewQuery(code, lang, useDebounced(texts, PREVIEW_DELAY_MS)));
  return (
    <section className='grid content-start gap-2'>
      <h2 className='font-medium'>{t('preview')}</h2>
      {error ? (
        <p role='alert' className='text-destructive text-sm'>
          {(error instanceof ApiError && error.detail) || t('previewError')}
        </p>
      ) : (
        <p className='text-muted-foreground text-sm'>
          {t('subject')} : <span className='text-foreground'>{data?.subject ?? '…'}</span>
        </p>
      )}
      {/* Sandboxed: the e-mail is only shown, nothing in it can run or open a page.
          A new frame for each rendering: changing `srcDoc` would add steps to the Back button. */}
      <iframe
        key={data?.html}
        title={t('preview')}
        sandbox=''
        srcDoc={data?.html ?? ''}
        className='h-[70dvh] w-full rounded-md border bg-white'
      />
      <p className='text-muted-foreground text-xs'>{t('previewHelp')}</p>
    </section>
  );
}

/** Texts of one e-mail in both languages, with its exact rendering next to them. */
export function EmailEditor({ mail, onClose }: { mail: Email; onClose: () => void }) {
  const t = useTranslations('emails');
  const locale = useLocale();
  const { data: me } = useQuery(staffMeQuery);
  const [lang, setLang] = useState<Lang>(locale === 'en' ? 'en' : 'fr');
  const [texts, setTexts] = useState(() => textsOf(mail));
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const { run, busy } = useStaffAction([EMAILS_KEY]);
  const title = `title_${lang}` as const;
  const body = `body_${lang}` as const;
  const dirty = FIELDS.some((field) => texts[field] !== mail[field]);
  const complete = FIELDS.every((field) => texts[field].trim());

  function insert(variable: string) {
    const field = bodyRef.current;
    const start = field?.selectionStart ?? texts[body].length;
    const end = field?.selectionEnd ?? start;
    const value = `${texts[body].slice(0, start)}{${variable}}${texts[body].slice(end)}`;
    setTexts({ ...texts, [body]: value });
    field?.focus();
  }

  async function save(e: React.SubmitEvent) {
    e.preventDefault();
    await run(async () => setTexts(textsOf(await saveEmail(mail, texts))));
  }

  return (
    <div className='grid gap-4'>
      <div className='flex flex-wrap items-center gap-3'>
        <Button size='sm' variant='outline' onClick={onClose}>
          {t('back')}
        </Button>
        <h2 className='text-lg font-semibold'>{mail.label}</h2>
        {/* Outside the form: confirming this dialog would also submit it. */}
        {mail.customized && (
          <ActionDialog
            label={t('reset')}
            title={`${t('reset')} · ${mail.label}`}
            description={t('resetHelp')}
            destructive
            invalidate={[EMAILS_KEY]}
            onConfirm={async () => {
              await resetEmail(mail.code);
              setTexts(textsOf(mail.default as unknown as Texts));
            }}
          />
        )}
      </div>
      <div className='grid gap-6 lg:grid-cols-2'>
        <form onSubmit={save} className='grid content-start gap-4'>
          <Tabs value={lang} onValueChange={(value) => setLang(value as Lang)}>
            <TabsList>
              <TabsTrigger value='fr'>{t('french')}</TabsTrigger>
              <TabsTrigger value='en'>{t('english')}</TabsTrigger>
            </TabsList>
          </Tabs>
          <div className='grid gap-2'>
            <Label htmlFor='mail-title'>{t('mailTitle')}</Label>
            <Input
              id='mail-title'
              lang={lang}
              maxLength={120}
              value={texts[title]}
              onChange={(e) => setTexts({ ...texts, [title]: e.target.value })}
            />
          </div>
          <div className='grid gap-2'>
            <Label htmlFor='mail-body'>{t('mailBody')}</Label>
            <Textarea
              id='mail-body'
              ref={bodyRef}
              lang={lang}
              rows={6}
              maxLength={1000}
              value={texts[body]}
              onChange={(e) => setTexts({ ...texts, [body]: e.target.value })}
            />
          </div>
          <div className='grid gap-2'>
            <p className='text-muted-foreground text-sm'>{t('variablesHelp')}</p>
            <div className='flex flex-wrap gap-2'>
              {mail.variables.map((variable) => (
                <Button
                  key={variable}
                  type='button'
                  size='sm'
                  variant='secondary'
                  onClick={() => insert(variable)}
                >
                  {t.has(`variables.${variable}`) ? t(`variables.${variable}`) : variable}
                </Button>
              ))}
            </div>
          </div>
          {!complete && <p className='text-destructive text-sm'>{t('incomplete')}</p>}
          <div className='flex flex-wrap gap-2'>
            <Button type='submit' size='sm' disabled={busy || !dirty || !complete}>
              {t('save')}
            </Button>
            <Button
              type='button'
              size='sm'
              variant='outline'
              disabled={busy || dirty}
              onClick={() => run(() => sendTest(mail.code, lang))}
            >
              {t('sendTest')}
            </Button>
          </div>
          <p className='text-muted-foreground text-xs'>
            {dirty ? t('testAfterSave') : t('testHelp', { email: me?.email ?? '…' })}
          </p>
        </form>
        <Preview code={mail.code} lang={lang} texts={texts} />
      </div>
    </div>
  );
}
