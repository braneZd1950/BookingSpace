import { useMemo, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { PLATFORM_POLL, useGetPlatformStudiosQuery } from '../../api/analyticsApi.js';
import ArchiveExportButton from '../../components/ArchiveExportButton.jsx';
import FilterTabBar from '../../components/FilterTabBar.jsx';
import { archiveAuthor } from '../../lib/archivePdf.js';
import { formatDate, formatCount } from '../../lib/formatters.js';
import './platform-shell.scss';
import './PlatformStudiosPage.scss';

const nicheLabel = {
  fitness: 'Treninzi i grupne aktivnosti',
  courts: 'Sportski tereni',
  powerplate: 'Treninzi i grupne aktivnosti',
  pilates: 'Treninzi i grupne aktivnosti',
  yoga: 'Treninzi i grupne aktivnosti',
  services: 'Pojedinačne usluge',
  playroom: 'Igraonice i događanja',
  generic: 'Druga djelatnost',
};

export default function PlatformStudiosPage() {
  const { me } = useOutletContext() || {};
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data, isLoading, isError, isFetching } = useGetPlatformStudiosQuery(
    { days: 30, page, limit: 50, q: query },
    PLATFORM_POLL.studios,
  );

  const studios = data?.studios || [];
  const summary = data?.summary || { total: 0, active: 0, inactive: 0, withMembers: 0 };

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return studios.filter((item) => {
      if (filter === 'active' && !item.active) return false;
      if (filter === 'inactive' && item.active) return false;
      if (filter === 'members' && item.activeMembers < 1) return false;
      if (!needle) return true;
      const hay = [item.name, item.slug, item.niche, item.nicheCustom, item.email, item.phone]
        .join(' ')
        .toLowerCase();
      return hay.includes(needle);
    });
  }, [studios, query, filter]);

  const maxViews = useMemo(
    () => Math.max(1, ...visible.map((item) => Number(item.pageViews) || 0)),
    [visible],
  );

  if (isLoading) {
    return (
      <main className="platform-shell platform-studios">
        <div className="platform-shell__stage">
          <p className="platform-shell__lede">Učitavamo pružatelje usluga…</p>
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="platform-shell platform-studios">
        <div className="platform-shell__stage">
          <header className="platform-shell__head">
            <div>
              <p className="platform-shell__eyebrow">Platforma</p>
              <h1>Pružatelji usluga</h1>
              <p className="platform-shell__lede">Podaci trenutno nisu dostupni.</p>
            </div>
          </header>
        </div>
      </main>
    );
  }

  return (
    <main className="platform-shell platform-studios">
      <div className="platform-shell__atmosphere" aria-hidden="true">
        <span className="platform-shell__wash" />
        <span className="platform-shell__grain" />
      </div>

      <div className="platform-shell__stage">
        <header className="platform-shell__head">
          <div>
            <p className="platform-shell__eyebrow">Platforma</p>
            <h1>Pružatelji usluga</h1>
            <p className="platform-shell__lede">
              Svi pružatelji usluga na platformi · aktivnost zadnjih
              {' '}
              {data.days}
              {' '}
              dana. Bez podataka članova.
            </p>
          </div>
          <div className="platform-shell__head-actions">
            <p className={`platform-shell__live${isFetching ? ' is-busy' : ''}`}>
              uživo
            </p>
            <ArchiveExportButton
              build={() => ({
                title: 'Popis pružatelja usluga',
                subtitle: `Svi pružatelji usluga na platformi · aktivnost zadnjih ${data.days} dana.`,
                fileStem: 'studiji',
                generatedBy: archiveAuthor(me),
                summary: [
                  { label: 'Ukupno', value: formatCount(summary.total) },
                  { label: 'Aktivni', value: formatCount(summary.active) },
                  { label: 'Neaktivni', value: formatCount(summary.inactive) },
                  { label: 'Sa članovima', value: formatCount(summary.withMembers) },
                ],
                sections: [{
                  title: 'Pružatelji usluga',
                  lead: `Ispisano ${studios.length} zapisa.`,
                  columns: ['Naziv', 'Slug', 'Kontakt', 'Telefon', 'Niša', 'Status', 'Članovi', 'Posjeti', 'Rezervacije', 'Otkazi', 'Upisan'],
                  rows: studios.map((item) => {
                    const niche = item.niche === 'generic' && item.nicheCustom
                      ? item.nicheCustom
                      : (nicheLabel[item.niche] || item.niche || '—');
                    return [
                      item.name || '—',
                      item.slug ? `/s/${item.slug}` : '—',
                      item.email || '—',
                      item.phone || '—',
                      niche,
                      item.active ? 'Aktivan' : 'Neaktivan',
                      formatCount(item.activeMembers),
                      formatCount(item.pageViews),
                      formatCount(item.bookings),
                      formatCount(item.cancellations),
                      formatDate(item.createdAt),
                    ];
                  }),
                }],
                notes: [
                  'Poslovni podaci pružatelja usluga — čuvajte kao ugovornu / operativnu arhivu.',
                ],
              })}
            />
          </div>
        </header>

        <section className="platform-studios__metrics" aria-label="Sažetak pružatelja usluga">
          <article>
            <span>Ukupno</span>
            <strong>{formatCount(summary.total)}</strong>
          </article>
          <article>
            <span>Aktivni</span>
            <strong>{formatCount(summary.active)}</strong>
          </article>
          <article>
            <span>Neaktivni</span>
            <strong>{formatCount(summary.inactive)}</strong>
          </article>
          <article>
            <span>Sa članovima</span>
            <strong>{formatCount(summary.withMembers)}</strong>
          </article>
        </section>

        <section className="platform-studios__block" aria-labelledby="studios-list-title">
          <header className="platform-studios__block-head">
            <span className="platform-studios__index" aria-hidden="true">01</span>
            <div>
              <p className="platform-shell__kicker">Pružatelji usluga</p>
              <h2 id="studios-list-title">Popis pružatelja usluga</h2>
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

          <div className="platform-studios__toolbar">
            <label className="platform-studios__search">
              <span className="visually-hidden">Pretraži pružatelje usluga</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Traži naziv, slug ili kontakt…"
              />
            </label>
            <FilterTabBar
              className="platform-studios__filters"
              aria-label="Filter pružatelja usluga"
              value={filter}
              onChange={setFilter}
              options={[
                ['all', `Svi (${summary.total})`],
                ['active', `Aktivni (${summary.active})`],
                ['inactive', `Neaktivni (${summary.inactive})`],
                ['members', `Sa članovima (${summary.withMembers})`],
              ]}
            />
          </div>

          {visible.length === 0 ? (
            <p className="platform-studios__empty">Nema pružatelja usluga za ovaj filter.</p>
          ) : (
            <ul className="platform-studios__list">
              {visible.map((item, index) => {
                const niche = item.niche === 'generic' && item.nicheCustom
                  ? item.nicheCustom
                  : (nicheLabel[item.niche] || item.niche);
                const viewsPct = Math.round(((Number(item.pageViews) || 0) / maxViews) * 100);
                return (
                  <li key={item.id}>
                    <div className="platform-studios__row-top">
                      <span className="platform-studios__n" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="platform-studios__identity">
                        <div className="platform-studios__title">
                          <strong>{item.name}</strong>
                          <span className={`platform-studios__pill${item.active ? ' is-ok' : ' is-off'}`}>
                            {item.active ? 'Aktivan' : 'Neaktivan'}
                          </span>
                        </div>
                        <p className="platform-studios__sub">
                          <Link to={`/s/${item.slug}`}>
                            /s/
                            {item.slug}
                          </Link>
                          {item.email ? ` · ${item.email}` : ''}
                        </p>
                        <p className="platform-studios__niche">{niche}</p>
                      </div>
                      <p className="platform-studios__joined">
                        <span>Upisan</span>
                        <strong>{formatDate(item.createdAt)}</strong>
                      </p>
                    </div>

                    <div className="platform-studios__traffic" aria-hidden="true">
                      <span style={{ width: `${viewsPct}%` }} />
                    </div>

                    <dl className="platform-studios__meta">
                      <div>
                        <dt>Članovi</dt>
                        <dd>{formatCount(item.activeMembers)}</dd>
                      </div>
                      <div>
                        <dt>Posjeti</dt>
                        <dd>{formatCount(item.pageViews)}</dd>
                      </div>
                      <div>
                        <dt>Rezervacije</dt>
                        <dd>{formatCount(item.bookings)}</dd>
                      </div>
                      <div>
                        <dt>Otkazi</dt>
                        <dd>{formatCount(item.cancellations)}</dd>
                      </div>
                    </dl>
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
