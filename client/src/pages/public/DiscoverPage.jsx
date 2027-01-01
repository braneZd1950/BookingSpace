import { useDeferredValue, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDiscoverTenantsQuery } from '../../api/tenantApi.js';
import SeoHead from '../../components/SeoHead.jsx';
import {
  countsFromPlaces,
  discoverCategories,
  placesForCategory,
} from '../../lib/discoverCategories.js';
import { normalizeDiscoverPlace } from '../../lib/discoverNormalize.js';
import { DISCOVER_VISIBILITY } from '../../lib/discoverVisibility.js';
import { mediaUrl } from '../../lib/studio.js';
import './DiscoverPage.scss';

function PlaceMark({ name, logoUrl }) {
  const [failedSrc, setFailedSrc] = useState('');
  const src = mediaUrl(logoUrl);
  const letter = String(name || '').trim().charAt(0);

  return (
    <span className="discover__mark" aria-hidden="true">
      {src && src !== failedSrc ? (
        <img src={src} alt="" loading="lazy" onError={() => setFailedSrc(src)} />
      ) : (
        letter.toLocaleUpperCase('hr') || 'B'
      )}
    </span>
  );
}

function placeMeta(place, categoryLabel) {
  return [categoryLabel, place.city, place.area].filter(Boolean).join(' · ');
}

export default function DiscoverPage() {
  const [query, setQuery] = useState('');
  const [nicheFilter, setNicheFilter] = useState('all');
  const deferredQuery = useDeferredValue(query.trim());

  const {
    data: discoverData,
    isLoading,
    isError,
    isFetching,
  } = useDiscoverTenantsQuery({
    q: deferredQuery,
    category: 'all',
    limit: 100,
  });

  const allPlaces = useMemo(() => {
    const livePlaces = discoverData?.places || [];
    return livePlaces
      .map((place) => normalizeDiscoverPlace({
        ...place,
        categoryId: place.categoryId || place.niche,
        live: true,
        discoverVisibility: place.discoverVisibility || DISCOVER_VISIBILITY.PUBLIC,
      }))
      .filter(Boolean)
      .sort((a, b) => a.name.localeCompare(b.name, 'hr'));
  }, [discoverData]);

  const nicheCounts = useMemo(() => countsFromPlaces(allPlaces), [allPlaces]);

  const filteredPlaces = useMemo(
    () => (nicheFilter === 'all'
      ? allPlaces
      : allPlaces.filter((place) => place.categoryId === nicheFilter)),
    [allPlaces, nicheFilter],
  );

  const shownSections = useMemo(
    () => discoverCategories
      .filter((category) => nicheFilter === 'all' || category.id === nicheFilter)
      .map((category) => ({
        ...category,
        places: placesForCategory(category.id, filteredPlaces),
      }))
      .filter((category) => category.places.length > 0),
    [filteredPlaces, nicheFilter],
  );

  const visibleCategories = useMemo(
    () => discoverCategories.filter((category) => (
      category.id === nicheFilter || (nicheCounts[category.id] || 0) > 0
    )),
    [nicheCounts, nicheFilter],
  );

  const categoryLabels = useMemo(() => {
    const labels = new Map();
    for (const category of discoverCategories) labels.set(category.id, category.label);
    return labels;
  }, []);

  const searching = isLoading || (isFetching && !discoverData);

  return (
    <main className="discover">
      <SeoHead
        title="Otkrij usluge i pružatelje usluga — Blizari"
        description="Pregledajte poslovanja i bez članstva. Rezervacija ovisi o pravilima usluge, uključujući obaveznu članarinu."
        path="/otkrij"
      />

      <div className="discover__shell">
        <header className="discover__hero">
          <p className="discover__eyebrow">Otkrij</p>
          <h1>Pronađite poslovanje</h1>
          <p className="discover__lead">
            Pregledajte ponudu i otvorite stranicu poslovanja. Pregled ne traži članstvo.
            Ako usluga traži članarinu, rezervacija čeka aktivaciju.
          </p>
        </header>

        <div className="discover__toolbar">
          <form
            className="discover__search"
            role="search"
            onSubmit={(event) => event.preventDefault()}
          >
            <label>
              <span className="discover__sr">Pretraživanje</span>
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Ime, usluga ili grad"
                autoComplete="off"
              />
            </label>
          </form>

          <div className="discover__filters" role="tablist" aria-label="Kategorije">
            <button
              type="button"
              role="tab"
              aria-selected={nicheFilter === 'all'}
              className={nicheFilter === 'all' ? 'is-on' : undefined}
              onClick={() => setNicheFilter('all')}
            >
              Sve
              <span>{nicheCounts.all || 0}</span>
            </button>
            {visibleCategories.map((category) => (
              <button
                key={category.id}
                type="button"
                role="tab"
                aria-selected={nicheFilter === category.id}
                className={nicheFilter === category.id ? 'is-on' : undefined}
                onClick={() => setNicheFilter(category.id)}
              >
                {category.label}
                <span>{nicheCounts[category.id] || 0}</span>
              </button>
            ))}
          </div>
        </div>

        {searching ? (
          <p className="discover__status">Tražimo dostupna mjesta…</p>
        ) : null}
        {!searching && isError ? (
          <p className="discover__status">Trenutačno ne možemo učitati popis. Pokušajte ponovno uskoro.</p>
        ) : null}

        {!searching && !isError && shownSections.length === 0 ? (
          <p className="discover__empty">
            {deferredQuery
              ? `Nema rezultata za „${deferredQuery}”. Pokušajte drugi pojam.`
              : 'Još nema poslovanja za pregled.'}
          </p>
        ) : null}

        {shownSections.map((category) => (
          <section key={category.id} className="discover__group" aria-labelledby={`discover-${category.id}`}>
            <header className="discover__group-head">
              <h2 id={`discover-${category.id}`}>{category.name}</h2>
              <span>{category.places.length}</span>
            </header>
            <ul className="discover__grid">
              {category.places.map((place) => (
                <li key={place.id || place.slug}>
                  <Link className="discover__card" to={`/s/${place.slug}`}>
                    <PlaceMark name={place.name} logoUrl={place.logoUrl} />
                    <span className="discover__card-copy">
                      <strong>{place.name}</strong>
                      <span>{placeMeta(place, categoryLabels.get(place.categoryId))}</span>
                      {place.note ? <em>{place.note}</em> : null}
                    </span>
                    <span className="discover__open">{place.onlineBooking ? 'Otvori' : 'Pogledaj'}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <p className="discover__owner">
          Vodite poslovanje?
          {' '}
          <Link to="/register">Napravite svoju stranicu</Link>
        </p>
      </div>
    </main>
  );
}
