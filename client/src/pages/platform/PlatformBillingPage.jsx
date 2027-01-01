import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  PLATFORM_POLL,
  useGetPlatformBillingQuery,
  useSendBillingInvoiceMutation,
  useSendBillingWarningMutation,
  useUpdatePlatformBillingMutation,
} from '../../api/analyticsApi.js';
import ArchiveExportButton from '../../components/ArchiveExportButton.jsx';
import FilterTabBar from '../../components/FilterTabBar.jsx';
import { archiveAuthor } from '../../lib/archivePdf.js';
import { formatDate, formatCount } from '../../lib/formatters.js';
import './platform-shell.scss';
import './PlatformBillingPage.scss';

const planLabel = {
  pilot: 'Pilot',
  standard: 'Standard',
};

function daysLabel(daysLeft) {
  if (daysLeft == null) return '—';
  if (daysLeft < 0) return `${Math.abs(daysLeft)} d. kasni`;
  if (daysLeft === 0) return 'Danas';
  return `${daysLeft} d.`;
}

function pillClass(bucket) {
  if (bucket === 'paid') return 'is-ok';
  if (bucket === 'trial') return 'is-trial';
  if (bucket === 'expiring') return 'is-warn';
  if (bucket === 'unpaid' || bucket === 'expired') return 'is-off';
  return '';
}

export default function PlatformBillingPage() {
  const { me } = useOutletContext() || {};
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState('');
  const [flash, setFlash] = useState('');
  const { data, isLoading, isError, isFetching, refetch } = useGetPlatformBillingQuery(
    { page, limit: 50 },
    PLATFORM_POLL.billing,
  );
  const [updateBilling] = useUpdatePlatformBillingMutation();
  const [sendWarning] = useSendBillingWarningMutation();
  const [sendInvoice] = useSendBillingInvoiceMutation();

  const studios = data?.studios || [];
  const summary = data?.summary || {
    total: 0,
    paid: 0,
    trial: 0,
    expiring: 0,
    unpaid: 0,
    expired: 0,
  };

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return studios.filter((item) => {
      if (filter !== 'all' && item.bucket !== filter) return false;
      if (!needle) return true;
      const hay = [item.name, item.slug, item.email, item.ownerEmail, item.ownerName]
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [studios, query, filter]);

  async function runAction(id, label, action) {
    setBusyId(id);
    setFlash('');
    try {
      const result = await action();
      const to = result?.to ? ` → ${result.to}` : '';
      setFlash(`${label}${to}`);
      await refetch();
    } catch (error) {
      const message = error?.data?.message || error?.error || 'Akcija nije uspjela.';
      setFlash(message);
    } finally {
      setBusyId('');
    }
  }

  if (isLoading) {
    return (
      <main className="platform-shell platform-billing">
        <div className="platform-shell__stage">
          <p className="platform-shell__lede">Učitavamo pretplate…</p>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="platform-shell platform-billing">
        <div className="platform-shell__stage">
          <header className="platform-shell__head">
            <div>
              <p className="platform-shell__eyebrow">Platforma</p>
              <h1>Plaćanja</h1>
              <p className="platform-shell__lede">Podaci trenutno nisu dostupni.</p>
            </div>
          </header>
        </div>
      </main>
    );
  }

  return (
    <main className="platform-shell platform-billing">
      <div className="platform-shell__atmosphere" aria-hidden="true">
        <span className="platform-shell__wash" />
        <span className="platform-shell__grain" />
      </div>

      <div className="platform-shell__stage">
        <header className="platform-shell__head">
          <div>
            <p className="platform-shell__eyebrow">Platforma</p>
            <h1>Plaćanja</h1>
            <p className="platform-shell__lede">
              Pretplate pružatelja usluga · stanje na
              {' '}
              {formatDate(data.today)}
              . Upozorenja i pripremni e-računi idu na e-poštu pružatelja usluga.
            </p>
          </div>
          <div className="platform-shell__head-actions">
            <p className={`platform-shell__live${isFetching ? ' is-busy' : ''}`}>
              uživo
            </p>
            <ArchiveExportButton
              build={() => ({
                title: 'Pretplate i plaćanja pružatelja usluga',
                subtitle: `Stanje na ${formatDate(data.today)}. Financijski pregled pretplata pružatelja usluga.`,
                fileStem: 'placanja',
                generatedBy: archiveAuthor(me),
                summary: [
                  { label: 'Ukupno', value: formatCount(summary.total) },
                  { label: 'Plaćeno', value: formatCount(summary.paid) },
                  { label: 'Probni', value: formatCount(summary.trial) },
                  { label: 'Pred istek', value: formatCount(summary.expiring) },
                  { label: 'Neplaćeno', value: formatCount(summary.unpaid) },
                  { label: 'Isteklo', value: formatCount(summary.expired) },
                ],
                sections: [{
                  title: 'Pretplate',
                  lead: `Ispisano ${studios.length} pružatelja usluga.`,
                  columns: ['Pružatelj usluga', 'Slug', 'Kontakt', 'Stanje', 'Plan', 'Vrijedi do', 'Preostalo', 'Iznos', 'Upozorenje', 'E-račun'],
                  rows: studios.map((item) => [
                    item.name || '—',
                    item.slug ? `/s/${item.slug}` : '—',
                    item.email || '—',
                    item.label || item.bucket || '—',
                    planLabel[item.plan] || item.plan || '—',
                    formatDate(item.validUntil),
                    daysLabel(item.daysLeft),
                    item.amount > 0 ? `${item.amount} ${item.currency || 'EUR'}` : '—',
                    formatDate(item.lastWarningSentAt),
                    formatDate(item.lastInvoiceSentAt),
                  ]),
                }],
                notes: [
                  'Dokument je namijenjen knjigovodstvenoj / ugovornoj arhivi izvan baze.',
                  'E-računi i upozorenja šalju se na e-poštu pružatelja usluga; ovdje je samo trag stanja.',
                ],
              })}
            />
          </div>
        </header>

        <section className="platform-billing__metrics" aria-label="Sažetak plaćanja">
          <article>
            <span>Ukupno</span>
            <strong>{formatCount(summary.total)}</strong>
          </article>
          <article>
            <span>Plaćeno</span>
            <strong>{formatCount(summary.paid)}</strong>
          </article>
          <article>
            <span>Probni</span>
            <strong>{formatCount(summary.trial)}</strong>
          </article>
          <article>
            <span>Pred istek</span>
            <strong>{formatCount(summary.expiring)}</strong>
          </article>
          <article>
            <span>Neplaćeno</span>
            <strong>{formatCount(summary.unpaid)}</strong>
          </article>
          <article>
            <span>Isteklo</span>
            <strong>{formatCount(summary.expired)}</strong>
          </article>
        </section>

        <section className="platform-billing__block" aria-labelledby="billing-list-title">
          <header className="platform-billing__block-head">
            <span className="platform-billing__index" aria-hidden="true">01</span>
            <div>
              <p className="platform-shell__kicker">Pretplate</p>
              <h2 id="billing-list-title">Popis pružatelja usluga</h2>
              <p>
                Prikazano
                {' '}
                {visible.length}
                {' '}
                od
                {' '}
                {summary.total}
                .
              </p>
            </div>
          </header>

          <div className="platform-billing__toolbar">
            <label className="platform-billing__search">
              <span className="visually-hidden">Pretraži pretplate</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Traži pružatelja usluga ili kontakt…"
              />
            </label>
            <FilterTabBar
              className="platform-billing__filters"
              aria-label="Filter plaćanja"
              value={filter}
              onChange={setFilter}
              options={[
                ['all', `Svi (${summary.total})`],
                ['paid', `Plaćeno (${summary.paid})`],
                ['trial', `Probni (${summary.trial})`],
                ['expiring', `Pred istek (${summary.expiring})`],
                ['unpaid', `Neplaćeno (${summary.unpaid})`],
                ['expired', `Isteklo (${summary.expired})`],
              ]}
            />
          </div>

          {flash ? (
            <p className="platform-billing__flash" role="status">{flash}</p>
          ) : null}

          {visible.length === 0 ? (
            <p className="platform-billing__empty">Nema pružatelja usluga za ovaj filter.</p>
          ) : (
            <ul className="platform-billing__list">
              {visible.map((item, index) => {
                const busy = busyId === item.id;
                const amount = item.amount > 0
                  ? `${item.amount} ${item.currency || 'EUR'}`
                  : '—';
                return (
                  <li key={item.id}>
                    <div className="platform-billing__row-top">
                      <span className="platform-billing__n" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="platform-billing__identity">
                        <div className="platform-billing__title">
                          <strong>{item.name}</strong>
                          <span className={`platform-billing__pill ${pillClass(item.bucket)}`.trim()}>
                            {item.label}
                          </span>
                        </div>
                        <p className="platform-billing__sub">
                          <Link to={`/s/${item.slug}`}>
                            /s/
                            {item.slug}
                          </Link>
                          {item.email ? ` · ${item.email}` : ''}
                        </p>
                      </div>
                      <p className="platform-billing__until">
                        <span>Vrijedi do</span>
                        <strong>{formatDate(item.validUntil)}</strong>
                      </p>
                    </div>

                    <dl className="platform-billing__meta">
                      <div>
                        <dt>Plan</dt>
                        <dd>{planLabel[item.plan] || item.plan}</dd>
                      </div>
                      <div>
                        <dt>Preostalo</dt>
                        <dd>{daysLabel(item.daysLeft)}</dd>
                      </div>
                      <div>
                        <dt>Iznos</dt>
                        <dd>{amount}</dd>
                      </div>
                    </dl>

                    <div className="platform-billing__actions">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(
                          item.id,
                          'Označeno kao plaćeno',
                          () => updateBilling({
                            tenantId: item.id,
                            body: { markPaid: true },
                          }).unwrap(),
                        )}
                      >
                        Plaćeno
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(
                          item.id,
                          'Upozorenje poslano',
                          () => sendWarning(item.id).unwrap(),
                        )}
                      >
                        Upozorenje
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => runAction(
                          item.id,
                          'Pripremni e-račun poslan',
                          () => sendInvoice(item.id).unwrap(),
                        )}
                      >
                        E-račun
                      </button>
                      {(item.bucket === 'trial' || item.bucket === 'paid') ? null : (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => runAction(
                            item.id,
                            'Označeno kao neplaćeno',
                            () => updateBilling({
                              tenantId: item.id,
                              body: { status: 'UNPAID' },
                            }).unwrap(),
                          )}
                        >
                          Neplaćeno
                        </button>
                      )}
                    </div>

                    {(item.lastWarningSentAt || item.lastInvoiceSentAt) ? (
                      <p className="platform-billing__note">
                        {item.lastWarningSentAt
                          ? `Upozorenje: ${formatDate(item.lastWarningSentAt)}`
                          : ''}
                        {item.lastWarningSentAt && item.lastInvoiceSentAt ? ' · ' : ''}
                        {item.lastInvoiceSentAt
                          ? `E-račun: ${formatDate(item.lastInvoiceSentAt)}`
                          : ''}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="platform-shell__lede">
            Stranica {data.page || page} · ukupno {data.total || studios.length}
            {' '}
            <button type="button" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Prethodna</button>
            {' '}
            <button
              type="button"
              disabled={(data.page || page) * (data.limit || 50) >= (data.total || 0)}
              onClick={() => setPage((current) => current + 1)}
            >
              Sljedeća
            </button>
          </p>
        </section>
      </div>
    </main>
  );
}
