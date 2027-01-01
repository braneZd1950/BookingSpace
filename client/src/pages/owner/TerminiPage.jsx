import { useEffect, useMemo, useState } from 'react';
import { Link, useOutletContext, useSearchParams } from 'react-router-dom';
import {
  useCancelBookingMutation,
  useCreateBookingMutation,
  useGetAvailabilityQuery,
  useListTenantBookingsQuery,
} from '../../api/bookingApi.js';
import { useListMembershipsQuery } from '../../api/membershipApi.js';
import { useCreateServiceMutation, useListServicesQuery } from '../../api/serviceApi.js';
import { useListStaffQuery } from '../../api/staffApi.js';
import { useUpdateTenantMutation } from '../../api/tenantApi.js';
import { ConsentGate } from '../../components/ConsentBanner.jsx';
import { useDefaultStaffId } from '../../hooks/useDefaultStaffId.js';
import { usePrivacyConsent } from '../../hooks/usePrivacyConsent.js';
import {
  messageForCancelBookingError,
  messageForCreateBookingError,
} from '../../lib/bookingErrors.js';
import { dateKeyToLocalDate } from '../../lib/dateRange.js';
import MemberSelect from './MemberSelect.jsx';
import {
  dayHours,
  formatDay,
  hoursPayload,
  studioHours,
  toDateKey,
  upcomingDays,
} from './studioTime.js';
import './TerminiPage.scss';

const REAL_ID = /^[a-f\d]{24}$/i;

const defaultService = {
  name: 'Termin',
  durationMinutes: 60,
  slotIntervalMinutes: 60,
  capacity: 12,
  cancellationWindowMinutes: 60,
  price: 0,
  membershipRequired: true,
};

function memberLabel(item) {
  return item.user?.name || item.user?.email || 'Član';
}

function sessionsLeft(item) {
  if (item.sessionsIncluded == null) return 'Neograničeno';
  const left = Math.max(0, (item.sessionsIncluded || 0) - (item.sessionsUsed || 0));
  return `${left} preostalo`;
}

export default function TerminiPage() {
  const { studio } = useOutletContext();
  const isCourt = studio.niche === 'courts';
  const [searchParams, setSearchParams] = useSearchParams();
  const courtId = isCourt ? searchParams.get('serviceId') : null;
  const hours = studioHours(studio);
  const tenantId = String(studio.id || '');
  const ready = REAL_ID.test(tenantId);
  const days = useMemo(() => upcomingDays(14), []);
  const [date, setDate] = useState(() => toDateKey(days[0]));
  const [memberId, setMemberId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [memberMenuOpen, setMemberMenuOpen] = useState(false);
  const [slotTime, setSlotTime] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState('');
  const [busyId, setBusyId] = useState('');
  const [hoursReady, setHoursReady] = useState(false);

  const { data: serviceData, isLoading: loadingServices } = useListServicesQuery(tenantId, {
    skip: !ready,
  });
  const { data: memberData } = useListMembershipsQuery(tenantId, { skip: !ready });
  const { data: staffData } = useListStaffQuery(tenantId, { skip: !ready || isCourt });
  const [createService, { isLoading: creatingService }] = useCreateServiceMutation();
  const [updateTenant] = useUpdateTenantMutation();
  const [createBooking, { isLoading: booking }] = useCreateBookingMutation();
  const [cancelBooking, { isLoading: cancelling }] = useCancelBookingMutation();
  const { accepted: consentOk } = usePrivacyConsent();

  const services = (serviceData?.services || []).filter((item) => item.active !== false);
  const service = services.find((item) => String(item.id) === courtId) || services[0] || null;
  const serviceId = service ? String(service.id) : '';

  const { currentData: availability, isFetching: loadingSlots } = useGetAvailabilityQuery(
    { tenantId, serviceId, date },
    { skip: !ready || !serviceId || !hoursReady },
  );
  const { data: bookingData, isLoading: loadingBookings } = useListTenantBookingsQuery(
    { tenantId, date, limit: 100 },
    { skip: !ready || !hoursReady },
  );

  const memberships = (memberData?.memberships || []).filter((item) => item.status === 'ACTIVE');
  const trainers = useMemo(
    () => (staffData?.staff || []).filter((item) => item.status === 'ACTIVE'),
    [staffData],
  );
  const memberOptions = useMemo(
    () => (memberData?.memberships || [])
      .filter((item) => item.status === 'ACTIVE')
      .map((item) => ({
        value: String(item.userId),
        label: memberLabel(item),
        hint: item.user?.email || '',
        note: sessionsLeft(item),
      })),
    [memberData],
  );

  useDefaultStaffId(trainers, setStaffId);
  const slots = availability?.slots || [];
  const openSlots = slots.filter((item) => item.status === 'AVAILABLE');
  const dayBookings = (bookingData?.bookings || [])
    .filter((item) => item.status === 'CONFIRMED')
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const selectedDate = useMemo(() => dateKeyToLocalDate(date), [date]);
  const dayOpen = dayHours(selectedDate, hours).works;

  const nameByUser = useMemo(() => {
    const map = new Map();
    for (const item of memberData?.memberships || []) {
      map.set(String(item.userId), memberLabel(item));
    }
    return map;
  }, [memberData]);

  useEffect(() => {
    if (!ready) return undefined;
    let cancelled = false;
    const payload = hoursPayload(studioHours(studio));

    async function prepare() {
      setError('');
      try {
        await updateTenant({
          id: tenantId,
          body: {
            bookingSettings: {
              workingHours: payload,
            },
          },
        }).unwrap();
      } catch {
        if (!cancelled) setError('Radno vrijeme nije sinkronizirano. Provjerite Postavke.');
      } finally {
        if (!cancelled) setHoursReady(true);
      }
    }

    void prepare();
    return () => {
      cancelled = true;
    };
  }, [ready, tenantId, studio.id, studio.hours, updateTenant]);

  useEffect(() => {
    if (isCourt || !ready || loadingServices || service || creatingService) return undefined;
    let cancelled = false;

    async function ensureService() {
      try {
        await createService({ tenantId, body: defaultService }).unwrap();
      } catch {
        if (!cancelled) setError('Usluga termina nije kreirana. Pokušajte ponovno.');
      }
    }

    void ensureService();
    return () => {
      cancelled = true;
    };
  }, [isCourt, ready, loadingServices, service, creatingService, tenantId, createService]);

  useEffect(() => {
    setSlotTime('');
    setOk('');
  }, [date, serviceId]);

  async function onBook(event) {
    event.preventDefault();
    setError('');
    setOk('');
    if (!consentOk) {
      setError('Potrebna je privola za rezervacije.');
      return;
    }
    if (!memberId) {
      setError('Odaberite člana.');
      return;
    }
    if (trainers.length > 0 && !staffId) {
      setError('Odaberite trenera.');
      return;
    }
    if (!slotTime) {
      setError('Odaberite sat.');
      return;
    }
    if (!serviceId) {
      setError('Usluga još nije spremna.');
      return;
    }

    try {
      await createBooking({
        serviceId,
        date,
        startTime: slotTime,
        userId: memberId,
        ...(staffId ? { staffId } : {}),
      }).unwrap();
      setOk('Rezervacija je spremljena u bazu.');
      setSlotTime('');
    } catch (failure) {
      setError(messageForCreateBookingError(failure, 'owner'));
    }
  }

  async function onCancel(bookingId) {
    setError('');
    setOk('');
    if (!consentOk) {
      setError('Potrebna je privola za otkaz. Prihvatite je u banneru ili u Postavke → Privatnost.');
      return;
    }
    setBusyId(bookingId);
    try {
      await cancelBooking(bookingId).unwrap();
      setOk('Rezervacija je otkazana.');
    } catch (failure) {
      setError(messageForCancelBookingError(failure, { audience: 'owner' }));
    } finally {
      setBusyId('');
    }
  }

  if (!ready) {
    return (
      <section className="studio-panel termini">
        <div className="termini__atmosphere" aria-hidden="true">
          <span className="termini__wash" />
          <span className="termini__grain" />
        </div>
        <div className="termini__stage">
          <p className="termini__eyebrow">Termini</p>
          <h1>Još nije spremno</h1>
          <p className="termini__lede">Poslovanje još nije u bazi. Dovršite registraciju pa dodajte rezervacije.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="studio-panel termini">
      <div className="termini__atmosphere" aria-hidden="true">
        <span className="termini__wash" />
        <span className="termini__grain" />
      </div>

      <div className="termini__stage">
        <header className="termini__head">
          <div>
            <p className="termini__eyebrow">Kalendar</p>
            <h1>Termini</h1>
            <p className="termini__lede">
              Dodajte rezervacije članovima — sve ide u bazu i vidi se u kalendaru.
            </p>
          </div>
          <Link className="termini__link" to="/stranica/clanovi">
            Upravljajte članovima
          </Link>
        </header>

        {!consentOk ? (
          <ConsentGate title="Privola je potrebna za rezervacije kod pružatelja usluga" />
        ) : null}

        <div className="termini__stats" aria-label="Pregled dana">
          <article>
            <span>Odabrani dan</span>
            <strong>{formatDay(selectedDate)}</strong>
          </article>
          <article>
            <span>{isCourt ? 'Slobodni termini' : 'Slobodni sati'}</span>
            <strong>{dayOpen ? openSlots.length : 0}</strong>
          </article>
          <article>
            <span>{isCourt ? 'Svi tereni · rezervacije' : 'Rezervacije'}</span>
            <strong>{dayBookings.length}</strong>
          </article>
          <article>
            <span>{isCourt ? 'Trajanje najma' : 'Kapacitet / sat'}</span>
            <strong>{isCourt && service ? `${service.durationMinutes} min` : service?.capacity || '—'}</strong>
          </article>
        </div>

        {error ? <p className="termini__error">{error}</p> : null}
        {ok ? <p className="termini__ok">{ok}</p> : null}

        <div className="termini__layout">
          <aside className="termini__days" aria-label="Odabir dana">
            <p className="termini__rail-label">Dan</p>
            {days.map((item) => {
              const key = toDateKey(item);
              const open = dayHours(item, hours).works;
              return (
                <button
                  key={key}
                  type="button"
                  className={[
                    key === date ? 'is-on' : '',
                    !open ? 'is-closed' : '',
                  ].filter(Boolean).join(' ') || undefined}
                  onClick={() => setDate(key)}
                >
                  <strong>{formatDay(item)}</strong>
                  <span>{open ? 'Otvoreno' : 'Zatvoreno'}</span>
                </button>
              );
            })}
          </aside>

          <div className="termini__main">
            <form className="termini__book" onSubmit={onBook}>
              <header className="termini__panel-head">
                <span className="termini__index" aria-hidden="true">01</span>
                <div>
                  <p className="termini__kicker">Upis</p>
                  <h2>Nova rezervacija</h2>
                  {!isCourt && <p>
                    {service
                      ? `${service.name} · ${service.durationMinutes} min · max ${service.capacity}`
                      : creatingService || loadingServices
                        ? 'Pripremamo uslugu…'
                        : 'Nema usluge'}
                  </p>}
                </div>
              </header>

              {isCourt && service && (
                <label className="termini__trainer">
                  Teren
                  <select
                    value={serviceId}
                    onChange={(event) => setSearchParams({ serviceId: event.target.value }, { replace: true })}
                  >
                    {services.map((court) => (
                      <option key={court.id} value={court.id}>
                        {court.name} · {court.durationMinutes} min
                      </option>
                    ))}
                  </select>
                </label>
              )}
              {isCourt && !service ? (
                <p className="termini__empty">
                  {loadingServices ? 'Učitavamo terene…' : <Link to="/stranica/usluge">Dodajte ili aktivirajte teren</Link>}
                </p>
              ) : !dayOpen ? (
                <p className="termini__empty">
                  Poslovanje je zatvoreno ovog dana. Odaberite drugi dan ili uredite sate u Postavkama.
                </p>
              ) : memberships.length === 0 ? (
                <p className="termini__empty">
                  Nema aktivnih članova.{' '}
                  <Link to="/stranica/clanovi">Dodajte člana</Link>
                  {' '}pa se vratite ovdje.
                </p>
              ) : (
                <>
                  <MemberSelect
                    label="Član"
                    value={memberId}
                    options={memberOptions}
                    open={memberMenuOpen}
                    onOpen={() => setMemberMenuOpen(true)}
                    onClose={() => setMemberMenuOpen(false)}
                    onChange={setMemberId}
                    placeholder="Odaberite člana"
                  />

                  {trainers.length > 0 ? (
                    <label className="termini__trainer">
                      Trener
                      <select
                        value={staffId}
                        onChange={(event) => setStaffId(event.target.value)}
                      >
                        {trainers.map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                            {item.title ? ` · ${item.title}` : ''}
                          </option>
                        ))}
                      </select>
                    </label>
                  ) : null}

                  <div className="termini__slots" role="group" aria-label="Slobodni termini">
                    {loadingSlots ? <p className="termini__hint">Učitavamo sate…</p> : null}
                    {!loadingSlots && openSlots.length === 0 ? (
                      <p className="termini__hint">Nema slobodnih sati za ovaj dan.</p>
                    ) : null}
                    {openSlots.map((slot) => (
                      <button
                        key={slot.startTime}
                        type="button"
                        className={slotTime === slot.startTime ? 'is-on' : undefined}
                        onClick={() => setSlotTime(slot.startTime)}
                      >
                        <strong>{slot.startTime}</strong>
                        <span>{isCourt ? `do ${slot.endTime}` : `${slot.available}/${slot.capacity}`}</span>
                      </button>
                    ))}
                  </div>

                  <button
                    className="termini__primary"
                    type="submit"
                    disabled={
                      booking
                      || !serviceId
                      || !memberId
                      || !slotTime
                      || (trainers.length > 0 && !staffId)
                    }
                  >
                    {booking ? 'Spremamo…' : 'Spremi rezervaciju'}
                  </button>
                </>
              )}
            </form>

            <section className="termini__list-wrap">
              <header className="termini__panel-head">
                <span className="termini__index" aria-hidden="true">02</span>
                <div>
                  <p className="termini__kicker">Dan</p>
                  <h2>Rezervacije</h2>
                  <p>
                    {formatDay(selectedDate)}
                    {' · '}
                    potvrđeni upisi
                  </p>
                </div>
                <p className="termini__meta">
                  <strong>{dayBookings.length}</strong>
                  <span>upisa</span>
                </p>
              </header>
              {loadingBookings ? <p className="termini__hint">Učitavamo rezervacije…</p> : null}
              {!loadingBookings && dayBookings.length === 0 ? (
                <p className="termini__empty">
                  Još nema rezervacija za
                  {' '}
                  {formatDay(selectedDate)}
                  .
                </p>
              ) : null}
              {dayBookings.length > 0 ? (
                <ul className="termini__list">
                  {dayBookings.map((item) => (
                    <li key={item.id}>
                      <div>
                        <strong>
                          {item.startTime}
                          –
                          {item.endTime}
                        </strong>
                        <span>
                          {isCourt && item.serviceName ? `${item.serviceName} · ` : ''}
                          {nameByUser.get(String(item.userId)) || item.user?.name || 'Član'}
                          {item.staff?.name ? ` · ${item.staff.name}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="termini__cancel"
                        disabled={!consentOk || (cancelling && busyId === item.id)}
                        onClick={() => onCancel(item.id)}
                      >
                        {busyId === item.id ? 'Otkazujemo…' : 'Otkaži'}
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
