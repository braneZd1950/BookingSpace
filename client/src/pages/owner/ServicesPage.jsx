import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  useCreateServiceMutation,
  useListServicesQuery,
  useUpdateServiceMutation,
} from '../../api/serviceApi.js';
import FilterTabBar from '../../components/FilterTabBar.jsx';
import { formatCancellationWindow } from './studioTime.js';
import './ServicesPage.scss';

const REAL_ID = /^[a-f\d]{24}$/i;
const DURATION_PRESETS = [30, 45, 60, 90];
const CAPACITY_PRESETS = [1, 6, 8, 12];
const CANCEL_PRESETS = [0, 30, 60, 120];

const emptyForm = {
  name: 'Termin',
  description: '',
  duration: '60',
  capacity: '12',
  price: '',
  cancelWindow: '60',
  membershipRequired: true,
};

const emptyCourt = { ...emptyForm, name: '', capacity: '1', membershipRequired: false };

const courtCopy = {
  title: 'Sportski tereni',
  intro: 'Svaki teren dodajte samo jednom. Odredite trajanje i cijenu najma cijelog terena po terminu.',
  add: 'Dodajte teren',
  create: 'Novi teren',
  edit: 'Uredi teren',
  name: 'Naziv terena',
  nameExample: 'npr. Teniski teren 1',
  descriptionExample: 'npr. Zemljana podloga, rasvjeta uključena u cijenu',
  pricing: 'Cijena i trajanje najma',
  price: 'Cijena po terminu (EUR)',
  submit: 'Dodaj teren',
  active: 'Aktivni',
  all: 'Svi',
  empty: 'Još nema terena',
  hint: 'Dodajte prvi teren kako bi klijenti mogli rezervirati slobodne termine.',
};

const serviceCopy = {
  title: 'Usluge',
  intro: 'Naziv, cijena, trajanje i kapacitet — aktivne usluge i cijenik vide se na početnoj stranici.',
  add: 'Dodajte uslugu',
  create: 'Nova usluga',
  edit: 'Uredi uslugu',
  name: 'Naziv usluge',
  nameExample: 'npr. Personalni trening',
  descriptionExample: 'npr. Trening jedan na jedan',
  pricing: 'Cijena, trajanje i kapacitet',
  price: 'Cijena (EUR)',
  submit: 'Dodaj uslugu',
  active: 'Aktivne',
  all: 'Sve',
  empty: 'Još nema usluga',
  hint: 'Dodajte prvu uslugu da članovi mogu rezervirati termine.',
};

function formatListPrice(price) {
  const value = Number(price);
  if (!Number.isFinite(value) || value <= 0) return '';
  return new Intl.NumberFormat('hr-HR', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 2,
  }).format(value);
}

function Shell({ children }) {
  return (
    <section className="studio-panel services">
      <div className="services__atmosphere" aria-hidden="true">
        <span className="services__wash" />
        <span className="services__grain" />
      </div>
      <div className="services__stage">{children}</div>
    </section>
  );
}

export default function ServicesPage() {
  const { studio } = useOutletContext();
  const isCourt = studio?.niche === 'courts';
  const copy = isCourt ? courtCopy : serviceCopy;
  const tenantId = String(studio?.id || '');
  const ready = REAL_ID.test(tenantId);
  const { data, isLoading, isError } = useListServicesQuery(tenantId, { skip: !ready });
  const [createService, { isLoading: creating }] = useCreateServiceMutation();
  const [updateService] = useUpdateServiceMutation();

  const [filter, setFilter] = useState('active');
  const [open, setOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const services = data?.services || [];
  const activeServices = useMemo(
    () => services.filter((item) => item.active !== false),
    [services],
  );
  const visible = useMemo(
    () => (filter === 'active' ? activeServices : services),
    [filter, activeServices, services],
  );

  function closeModal() {
    setOpen(false);
    setEditingId(null);
    setForm(emptyForm);
    setFormError('');
  }

  function openCreate() {
    setEditingId(null);
    setForm(isCourt ? emptyCourt : emptyForm);
    setFormError('');
    setNotice('');
    setOpen(true);
  }

  function openEdit(item) {
    setEditingId(item.id);
    const priceValue = Number(item.price);
    setForm({
      name: item.name || 'Termin',
      description: item.description || '',
      duration: String(item.durationMinutes ?? 60),
      capacity: String(item.capacity ?? 12),
      price: Number.isFinite(priceValue) && priceValue > 0 ? String(priceValue) : '',
      cancelWindow: String(item.cancellationWindowMinutes ?? 60),
      membershipRequired: item.membershipRequired !== false,
    });
    setFormError('');
    setNotice('');
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return undefined;
    function onKey(event) {
      if (event.key === 'Escape') closeModal();
    }
    window.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [open]);

  async function onSave(event) {
    event.preventDefault();
    setFormError('');
    if (!ready) {
      setFormError('Poslovanje još nije u bazi.');
      return;
    }
    if (!form.name.trim()) {
      setFormError(isCourt ? 'Upišite naziv terena.' : 'Upišite naziv usluge.');
      return;
    }
    const durationMinutes = Number(form.duration);
    const capacity = isCourt ? 1 : Number(form.capacity);
    const cancellationWindowMinutes = Number(form.cancelWindow);
    const priceRaw = String(form.price || '').trim().replace(',', '.');
    const price = priceRaw === '' ? 0 : Number(priceRaw);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 1) {
      setFormError('Upišite trajanje u minutama.');
      return;
    }
    if (!Number.isFinite(capacity) || capacity < 1) {
      setFormError('Upišite kapacitet (najmanje 1).');
      return;
    }
    if (!Number.isFinite(cancellationWindowMinutes) || cancellationWindowMinutes < 0) {
      setFormError('Upišite rok otkaza u minutama.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Upišite cijenu u eurima (0 ili prazno = bez javne cijene).');
      return;
    }

    const body = {
      name: form.name.trim(),
      description: form.description.trim(),
      durationMinutes,
      slotIntervalMinutes: durationMinutes,
      capacity,
      cancellationWindowMinutes,
      price,
      membershipRequired: form.membershipRequired,
    };

    try {
      if (editingId) {
        await updateService({ serviceId: editingId, body }).unwrap();
        setNotice(isCourt ? 'Teren je spremljen.' : 'Usluga je spremljena.');
      } else {
        await createService({ tenantId, body }).unwrap();
        setNotice(isCourt ? 'Teren je dodan.' : 'Usluga je dodana.');
        setFilter('active');
      }
      closeModal();
    } catch (failure) {
      if (failure?.status === 'FETCH_ERROR') {
        setFormError('Poslužitelj nije dostupan.');
        return;
      }
      setFormError('Podaci nisu spremljeni. Provjerite unos i pokušajte ponovno.');
    }
  }

  async function onToggleActive(item) {
    setActionError('');
    setBusyId(item.id);
    try {
      const nextActive = item.active === false;
      await updateService({
        serviceId: item.id,
        body: { active: nextActive },
      }).unwrap();
      setNotice(`${item.name} — ${nextActive ? 'ponovno aktivirano' : 'deaktivirano'}.`);
    } catch (failure) {
      if (failure?.status === 'FETCH_ERROR') {
        setActionError('Poslužitelj nije dostupan.');
        return;
      }
      setActionError('Status nije promijenjen.');
    } finally {
      setBusyId('');
    }
  }

  if (!ready) {
    return (
      <Shell>
        <p className="services__eyebrow">Ponuda</p>
        <h1>{copy.title}</h1>
        <p className="services__lede">Poslovanje još nije u bazi.</p>
      </Shell>
    );
  }

  return (
    <Shell>
      <header className="services__head">
        <div>
          <p className="services__eyebrow">Ponuda</p>
          <h1>{copy.title}</h1>
          <p className="services__lede">{copy.intro}</p>
        </div>
        <button className="services__primary" type="button" onClick={openCreate}>
          {copy.add}
        </button>
      </header>

      <div className="services__stats" aria-label={copy.title}>
        <article>
          <span>{copy.active}</span>
          <strong>{activeServices.length}</strong>
        </article>
        <article>
          <span>{copy.all}</span>
          <strong>{services.length}</strong>
        </article>
      </div>

      {notice ? <p className="services__notice" role="status">{notice}</p> : null}
      {actionError ? <p className="services__error">{actionError}</p> : null}

      {open ? (
        <div
          className="services__modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="services-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeModal();
          }}
        >
          <form className="services__sheet" onSubmit={onSave}>
            <div className="services__sheet-glow" aria-hidden="true" />
            <header className="services__sheet-head">
              <div>
                <p className="services__sheet-eyebrow">
                  {editingId ? 'Izmjena' : 'Nova stavka'}
                </p>
                <h2 id="services-modal-title">
                  {editingId ? copy.edit : copy.create}
                </h2>
              </div>
              <button
                className="services__modal-close"
                type="button"
                aria-label="Zatvori"
                onClick={closeModal}
              >
                <span aria-hidden="true" />
              </button>
            </header>

            <div className="services__sheet-body">
              <label className="services__field">
                <span>{copy.name}</span>
                <input
                  value={form.name}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    name: event.target.value,
                  }))}
                  placeholder={copy.nameExample}
                  autoFocus
                />
              </label>
              <label className="services__field">
                <span>Kratki opis</span>
                <textarea
                  value={form.description}
                  onChange={(event) => setForm((current) => ({
                    ...current,
                    description: event.target.value,
                  }))}
                  placeholder={copy.descriptionExample}
                  rows={3}
                />
              </label>

              <fieldset className="services__block">
                <legend>{copy.pricing}</legend>
                <label className="services__field">
                  <span>{copy.price}</span>
                  <input
                    inputMode="decimal"
                    value={form.price}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      price: event.target.value,
                    }))}
                    placeholder="npr. 25 — prazno = bez javne cijene"
                  />
                </label>
                <div className={isCourt ? undefined : 'services__pair'}>
                  <label className="services__field">
                    <span>Trajanje (min)</span>
                    <input
                      inputMode="numeric"
                      value={form.duration}
                      onChange={(event) => setForm((current) => ({
                        ...current,
                        duration: event.target.value,
                      }))}
                    />
                  </label>
                  {!isCourt && (
                    <label className="services__field">
                      <span>Kapacitet</span>
                      <input
                        inputMode="numeric"
                        value={form.capacity}
                        onChange={(event) => setForm((current) => ({
                          ...current,
                          capacity: event.target.value,
                        }))}
                      />
                    </label>
                  )}
                </div>
                <div className="services__segment" role="group" aria-label="Brzo trajanje">
                  <p>Trajanje</p>
                  <div>
                    {DURATION_PRESETS.map((value) => (
                      <button
                        key={`d-${value}`}
                        type="button"
                        className={String(value) === form.duration ? 'is-on' : undefined}
                        onClick={() => setForm((current) => ({
                          ...current,
                          duration: String(value),
                        }))}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>
                {!isCourt && <div className="services__segment" role="group" aria-label="Brzi kapacitet">
                  <p>Mjesta</p>
                  <div>
                    {CAPACITY_PRESETS.map((value) => (
                      <button
                        key={`c-${value}`}
                        type="button"
                        className={String(value) === form.capacity ? 'is-on' : undefined}
                        onClick={() => setForm((current) => ({
                          ...current,
                          capacity: String(value),
                        }))}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>}
              </fieldset>

              <fieldset className="services__block">
                <legend>Otkaz i članarina</legend>
                <label className="services__field">
                  <span>Rok otkaza (min)</span>
                  <input
                    inputMode="numeric"
                    value={form.cancelWindow}
                    onChange={(event) => setForm((current) => ({
                      ...current,
                      cancelWindow: event.target.value,
                    }))}
                  />
                </label>
                <div className="services__segment services__segment--wide" role="group" aria-label="Brzi rok otkaza">
                  <p>Rok</p>
                  <div>
                    {CANCEL_PRESETS.map((value) => (
                      <button
                        key={`k-${value}`}
                        type="button"
                        className={String(value) === form.cancelWindow ? 'is-on' : undefined}
                        onClick={() => setForm((current) => ({
                          ...current,
                          cancelWindow: String(value),
                        }))}
                      >
                        {value === 0 ? 'Bez' : value}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  className={`services__toggle${form.membershipRequired ? ' is-on' : ''}`}
                  role="switch"
                  aria-checked={form.membershipRequired}
                  onClick={() => setForm((current) => ({
                    ...current,
                    membershipRequired: !current.membershipRequired,
                  }))}
                >
                  <span className="services__toggle-track" aria-hidden="true">
                    <span className="services__toggle-thumb" />
                  </span>
                  <span className="services__toggle-copy">
                    <strong>Zahtijeva aktivnu članarinu</strong>
                    <small>
                      {form.membershipRequired
                        ? 'Samo članovi s aktivnom članarinom mogu rezervirati.'
                        : 'Otvoreno i bez aktivne članarine.'}
                    </small>
                  </span>
                </button>
              </fieldset>

              {formError ? <p className="services__error">{formError}</p> : null}
            </div>

            <div className="services__sheet-actions">
              <button className="services__ghost" type="button" onClick={closeModal}>
                Odustani
              </button>
              <button className="services__primary" type="submit" disabled={creating}>
                {creating ? 'Spremamo…' : editingId ? 'Spremi izmjene' : copy.submit}
              </button>
            </div>
          </form>
        </div>
      ) : null}

      <div className="services__toolbar">
        <FilterTabBar
          className="services__filters"
          aria-label={isCourt ? 'Filter terena' : 'Filter usluga'}
          value={filter}
          onChange={setFilter}
          options={[
            ['active', `${copy.active} (${activeServices.length})`],
            ['all', `${copy.all} (${services.length})`],
          ]}
        />
      </div>

      {isLoading ? <p className="services__lede">Učitavamo ponudu…</p> : null}
      {isError ? <p className="services__error">Ponuda se nije učitala.</p> : null}

      {!isLoading && !isError && visible.length === 0 ? (
        <article className="services__empty">
          <p className="services__kicker">Popis</p>
          <h2>{copy.empty}</h2>
          <p>{copy.hint}</p>
          <button className="services__primary" type="button" onClick={openCreate}>
            {copy.add}
          </button>
        </article>
      ) : null}

      {!isLoading && visible.length > 0 ? (
        <ul className="services__list">
          {visible.map((item) => {
            const active = item.active !== false;
            const busy = busyId === item.id;
            const priceLabel = formatListPrice(item.price);
            return (
              <li key={item.id} className={active ? undefined : 'is-muted'}>
                <div className="services__row-copy">
                  <div className="services__row-title">
                    <h2>{item.name || 'Usluga'}</h2>
                    <span className={active ? 'is-ok' : 'is-off'}>
                      {active ? 'Aktivno' : 'Neaktivno'}
                    </span>
                  </div>
                  {item.description ? (
                    <p>{item.description}</p>
                  ) : null}
                  <p>
                    {priceLabel ? `${priceLabel} · ` : ''}
                    {item.durationMinutes || '—'}
                    {' '}
                    min
                    {!isCourt && ` · max ${item.capacity || '—'}`}
                    {item.membershipRequired ? ' · članarina' : ''}
                  </p>
                  <p className="services__meta">
                    Otkaz:
                    {' '}
                    {formatCancellationWindow(item.cancellationWindowMinutes)}
                  </p>
                </div>
                <div className="services__actions">
                  <button type="button" onClick={() => openEdit(item)}>
                    Uredi
                  </button>
                  <button
                    type="button"
                    className={active ? 'is-danger' : undefined}
                    disabled={Boolean(busyId)}
                    onClick={() => {
                      void onToggleActive(item);
                    }}
                  >
                    {busy ? '…' : active ? 'Deaktiviraj' : 'Aktiviraj'}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}
    </Shell>
  );
}
