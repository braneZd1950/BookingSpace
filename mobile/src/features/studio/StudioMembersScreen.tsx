import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { listTenantBookings } from '../../api/bookings.js';
import {
  createMembership,
  createPlan,
  listMemberships,
  listPlans,
  suspendMembership,
} from '../../api/memberships.js';
import { createStaff, listStaff, suspendStaff } from '../../api/staff.js';
import {
  isFixtureId,
  isLocalDesignMode,
  localDesignMembers,
  localDesignStaff,
} from './localDesignFixtures.js';
import StudioContactFields from './StudioContactFields';
import StudioDangerAction from './StudioDangerAction';
import StudioEmptyState from './StudioEmptyState';
import StudioEntityRow, { entityRowStyles as rowStyles } from './StudioEntityRow';
import StudioFilterChips from './StudioFilterChips';
import StudioFormSubmit from './StudioFormSubmit';
import StudioListHead from './StudioListHead';
import StudioLoadingRow from './StudioLoadingRow';
import StudioPresetRow from './StudioPresetRow';
import StudioScreenShell from './StudioScreenShell';
import StudioTopCurtain from './StudioTopCurtain';
import { formatShortDate, memberCountLabel } from './studioFormat.js';
import {
  errorCode,
  errorStatus,
  expiryLabel,
  filterMemberships,
  inviteNotice,
  isEndingSoon,
  monthLabelHr,
  sessionsLabel,
  sessionsRatio,
  statusLabel,
  validateInviteContact,
} from './studioMembersHelpers.js';
import { studioUiStyles as ui } from './studioUiStyles.js';
import { daysLeftInMonth, monthRange } from '../../../../shared/dateRange.js';

type StudioMembersScreenProps = {
  tenantId?: string;
  studioName?: string;
  onBack: () => void;
};

type MemberRow = {
  id: string;
  userId?: string;
  membershipPlanId?: string;
  code?: string;
  status?: string;
  planName?: string;
  validFrom?: string;
  validUntil?: string;
  sessionsIncluded?: number | null;
  sessionsUsed?: number;
  user?: { name?: string; email?: string; phone?: string | null } | null;
};

type PlanRow = {
  id: string;
  sessionsIncluded?: number | null;
  name?: string;
};

type StaffRow = {
  id: string;
  name?: string;
  email?: string;
  phone?: string | null;
  title?: string;
  role?: string;
  status?: string;
};

type SectionId = 'members' | 'team';
type FilterId = 'active' | 'archive' | 'all';

const SESSION_PRESETS = [6, 12, 18] as const;

/**
 * Članovi + Tim — paritet s web MembersPage (lista, dodaj, obnovi, ukloni).
 */
export default function StudioMembersScreen({
  tenantId,
  studioName,
  onBack,
}: StudioMembersScreenProps) {
  const [section, setSection] = useState<SectionId>('members');
  const [filter, setFilter] = useState<FilterId>('active');
  const [query, setQuery] = useState('');
  const [memberships, setMemberships] = useState<MemberRow[]>([]);
  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [staff, setStaff] = useState<StaffRow[]>([]);
  const [visitsThisMonth, setVisitsThisMonth] = useState(0);
  const [usingLocalFixtures, setUsingLocalFixtures] = useState(false);
  const [loading, setLoading] = useState(Boolean(tenantId));
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [detailMember, setDetailMember] = useState<MemberRow | null>(null);
  const [detailStaff, setDetailStaff] = useState<StaffRow | null>(null);

  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [sessions, setSessions] = useState('12');
  const [title, setTitle] = useState('Trener');

  const activeMembers = useMemo(
    () => memberships.filter((item) => item.status === 'ACTIVE'),
    [memberships],
  );
  const archiveMembers = useMemo(
    () => memberships.filter((item) => item.status !== 'ACTIVE'),
    [memberships],
  );
  const activeStaff = useMemo(
    () => staff.filter((item) => item.status === 'ACTIVE'),
    [staff],
  );
  const endingSoon = useMemo(
    () => activeMembers.filter((item) => isEndingSoon(item.validUntil)).length,
    [activeMembers],
  );
  const sessionsUsed = useMemo(
    () =>
      activeMembers.reduce(
        (sum, item) => sum + (Number(item.sessionsUsed) || 0),
        0,
      ),
    [activeMembers],
  );
  const monthName = useMemo(() => monthLabelHr(), []);
  const visibleMembers = useMemo(
    () => filterMemberships(memberships, filter, query),
    [filter, memberships, query],
  );
  const trainerCount = useMemo(
    () => activeStaff.filter((item) => item.role === 'STAFF').length,
    [activeStaff],
  );
  const ownerCount = useMemo(
    () => activeStaff.filter((item) => item.role === 'BUSINESS_OWNER').length,
    [activeStaff],
  );

  const load = useCallback(async () => {
    if (isLocalDesignMode()) {
      setUsingLocalFixtures(true);
      setMemberships(localDesignMembers() as MemberRow[]);
      setStaff(localDesignStaff() as StaffRow[]);
      setVisitsThisMonth(3);
      setPlans([]);
      setLoading(false);
      setError('');
      return;
    }

    setUsingLocalFixtures(false);
    if (!tenantId) {
      setMemberships([]);
      setPlans([]);
      setStaff([]);
      setVisitsThisMonth(0);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    const range = monthRange();
    try {
      const [membersData, plansData, staffData, bookingData] = await Promise.all([
        listMemberships(tenantId),
        listPlans(tenantId),
        listStaff(tenantId),
        listTenantBookings(tenantId, {
          dateFrom: range.dateFrom,
          dateTo: range.dateTo,
          limit: 500,
        }),
      ]);
      setMemberships(
        Array.isArray(membersData?.memberships) ? membersData.memberships : [],
      );
      setPlans(Array.isArray(plansData?.plans) ? plansData.plans : []);
      setStaff(Array.isArray(staffData?.staff) ? staffData.staff : []);
      const bookings = Array.isArray(bookingData?.bookings) ? bookingData.bookings : [];
      setVisitsThisMonth(
        bookings.filter(
          (item: { status?: string }) =>
            item.status === 'CONFIRMED' || item.status === 'COMPLETED',
        ).length,
      );
    } catch (failure: unknown) {
      setMemberships([]);
      setPlans([]);
      setStaff([]);
      setVisitsThisMonth(0);
      const detail = errorCode(failure);
      setError(
        detail
          ? `Podaci se nisu učitali (${detail}). Pokušajte ponovno.`
          : 'Podaci se nisu učitali. Pokušajte ponovno.',
      );
    } finally {
      setLoading(false);
    }
  }, [tenantId]);

  useEffect(() => {
    void load();
  }, [load]);

  function resetMemberForm() {
    setName('');
    setEmail('');
    setPhone('');
    setSessions('12');
    setFormError('');
  }

  function resetStaffForm() {
    setName('');
    setEmail('');
    setPhone('');
    setTitle('Trener');
    setFormError('');
  }

  function closeDetails() {
    setDetailMember(null);
    setDetailStaff(null);
  }

  function openForm() {
    closeDetails();
    setFormError('');
    setNotice('');
    setActionError('');
    setFormOpen(true);
  }

  function closeForm(after?: () => void) {
    setFormOpen(false);
    if (section === 'team') resetStaffForm();
    else resetMemberForm();
    after?.();
  }

  function toggleForm() {
    if (formOpen) {
      closeForm();
      return;
    }
    openForm();
  }

  function switchSection(next: SectionId) {
    if (next === section) return;
    closeDetails();
    if (formOpen) {
      closeForm(() => {
        setSection(next);
        setActionError('');
        setNotice('');
      });
      return;
    }
    setSection(next);
    setActionError('');
    setNotice('');
  }

  async function ensurePlanForSessions(count: number) {
    const existing = plans.find(
      (plan) => Number(plan.sessionsIncluded) === count && plan.id,
    );
    if (existing?.id) return String(existing.id);
    if (!tenantId) throw new Error('no-tenant');
    const created = await createPlan(tenantId, {
      name: `${count} treninga`,
      price: 0,
      validityDays: daysLeftInMonth(),
      sessionsIncluded: count,
    });
    const plan = created?.plan;
    if (!plan?.id) throw new Error('plan-failed');
    setPlans((current) => [...current, plan]);
    return String(plan.id);
  }

  async function onAddMember() {
    const contact = validateInviteContact({
      tenantId,
      name,
      email,
      setFormError,
      nameMissing: 'Upišite ime člana.',
    });
    if (!contact || !tenantId) return;

    const sessionCount = Number(sessions);
    if (!Number.isFinite(sessionCount) || sessionCount < 1 || sessionCount > 200) {
      setFormError('Upišite broj treninga od 1 do 200.');
      return;
    }

    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      const planId = await ensurePlanForSessions(sessionCount);
      const result = await createMembership(tenantId, {
        customer: {
          name: contact.displayName,
          email: contact.cleanEmail,
          phone: phone.trim() || undefined,
        },
        membershipPlanId: planId,
        method: 'CASH',
      });
      setFilter('active');
      closeForm(() => setNotice(inviteNotice('member', contact.cleanEmail, result)));
      await load();
    } catch (failure: unknown) {
      const code = errorCode(failure);
      const status = errorStatus(failure);
      if (code === 'EMAIL_TAKEN' || status === 409) {
        setFormError('Ta e-pošta je već registrirana.');
      } else {
        setFormError('Član nije dodan. Provjerite podatke i pokušajte ponovno.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function onAddStaff() {
    const contact = validateInviteContact({
      tenantId,
      name,
      email,
      setFormError,
      nameMissing: 'Upišite ime trenera.',
    });
    if (!contact || !tenantId) return;

    setSaving(true);
    setFormError('');
    setNotice('');
    try {
      const result = await createStaff(tenantId, {
        name: contact.displayName,
        email: contact.cleanEmail,
        phone: phone.trim() || undefined,
        title: title.trim() || 'Trener',
      });
      closeForm(() => setNotice(inviteNotice('staff', contact.cleanEmail, result)));
      await load();
    } catch (failure: unknown) {
      const code = errorCode(failure);
      if (code === 'STAFF_EXISTS') {
        setFormError('Ta osoba je već u timu.');
      } else if (code === 'EMAIL_IS_MEMBER') {
        setFormError('Ta e-pošta pripada članu. Koristite drugi račun za trenera.');
      } else {
        setFormError('Trener nije dodan. Provjerite podatke i pokušajte ponovno.');
      }
    } finally {
      setSaving(false);
    }
  }

  async function onRenew(item: MemberRow) {
    if (isFixtureId(item.id)) {
      setNotice('Lokalni demo podatak — obnova je isključena.');
      return;
    }
    if (!tenantId) return;
    setActionError('');
    setBusyId(item.id);
    try {
      const planId = String(item.membershipPlanId || plans[0]?.id || '');
      if (!planId) {
        setActionError('Nema plana za obnovu.');
        return;
      }
      await createMembership(tenantId, {
        userId: String(item.userId),
        membershipPlanId: planId,
        method: 'CASH',
      });
      setNotice(`Članarina za ${item.user?.name || 'člana'} je obnovljena.`);
      closeDetails();
      await load();
    } catch (failure: unknown) {
      const code = errorCode(failure);
      setActionError(
        code ? `Članarina nije obnovljena (${code}).` : 'Članarina nije obnovljena.',
      );
    } finally {
      setBusyId('');
    }
  }

  async function onRemoveMember(item: MemberRow) {
    if (isFixtureId(item.id)) {
      setNotice('Lokalni demo podatak — uklanjanje je isključeno.');
      return;
    }
    setActionError('');
    setBusyId(item.id);
    try {
      await suspendMembership(item.id);
      setNotice(`${item.user?.name || 'Član'} je uklonjen/a.`);
      closeDetails();
      await load();
    } catch (failure: unknown) {
      const code = errorCode(failure);
      setActionError(code ? `Član nije uklonjen (${code}).` : 'Član nije uklonjen.');
    } finally {
      setBusyId('');
    }
  }

  async function onRemoveStaff(item: StaffRow) {
    if (isFixtureId(item.id)) {
      setNotice('Lokalni demo podatak — uklanjanje je isključeno.');
      return;
    }
    if (!tenantId) return;
    setActionError('');
    setBusyId(item.id);
    try {
      await suspendStaff(tenantId, item.id);
      setNotice(`${item.name || 'Trener'} je uklonjen/a iz tima.`);
      closeDetails();
      await load();
    } catch (failure: unknown) {
      if (errorCode(failure) === 'CANNOT_REMOVE_SELF') {
        setActionError('Ne možete ukloniti sami sebe.');
      } else {
        setActionError('Trener nije uklonjen.');
      }
    } finally {
      setBusyId('');
    }
  }

  const detailMemberFresh = detailMember
    ? memberships.find((item) => item.id === detailMember.id) || detailMember
    : null;
  const detailStaffFresh = detailStaff
    ? staff.find((item) => item.id === detailStaff.id) || detailStaff
    : null;

  const lead =
    section === 'team'
      ? 'Treneri i vlasnik — članovi ih biraju pri rezervaciji termina.'
      : 'Članarine, preostali termini i brza obnova.';

  const addLabel = section === 'team' ? 'Dodaj trenera' : 'Dodaj člana';

  const titleAccessory = (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={formOpen ? 'Zatvori formu' : addLabel}
      onPress={toggleForm}
      style={({ pressed }) => [ui.addBtnSolid, pressed && ui.pressed]}
    >
      <Ionicons
        name={formOpen ? 'close' : 'person-add-outline'}
        size={18}
        color="#042F2E"
      />
    </Pressable>
  );

  return (
    <StudioScreenShell
      studioName={studioName}
      onBack={onBack}
      title={section === 'team' ? 'Tim' : 'Članovi'}
      lead={lead}
      titleAccessory={titleAccessory}
      keyboardShouldPersistTaps="handled"
    >
      <View style={ui.segmentTabs} accessibilityRole="tablist">
        {(
          [
            { id: 'members' as const, label: `Članovi (${memberships.length})` },
            { id: 'team' as const, label: `Tim (${activeStaff.length})` },
          ]
        ).map((item) => {
          const on = section === item.id;
          return (
            <Pressable
              key={item.id}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              onPress={() => switchSection(item.id)}
              style={({ pressed }) => [
                ui.segmentTab,
                on && ui.segmentTabOn,
                pressed && ui.pressed,
              ]}
            >
              <Text style={[ui.segmentTabLabel, on && ui.segmentTabLabelOn]}>
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {section === 'members' ? (
        <View style={ui.statsWrap}>
          <View style={[ui.statsRow, ui.statsRowInWrap]}>
            <View style={ui.stat}>
              <Text style={ui.statLabel}>Aktivni</Text>
              <Text style={ui.statValue}>{activeMembers.length}</Text>
            </View>
            <View style={ui.stat}>
              <Text style={ui.statLabel}>Arhiva</Text>
              <Text style={ui.statValue}>{archiveMembers.length}</Text>
            </View>
            <View style={[ui.stat, endingSoon > 0 && ui.statWarn]}>
              <Text style={ui.statLabel}>Ističe uskoro</Text>
              <Text style={ui.statValue}>{endingSoon}</Text>
            </View>
          </View>
          <View style={[ui.statsRow, ui.statsRowInWrap]}>
            <View style={ui.stat}>
              <Text style={ui.statLabel}>Iskorišteni termini</Text>
              <Text style={ui.statValue}>{sessionsUsed}</Text>
            </View>
            <View style={ui.statWide}>
              <Text style={ui.statLabel}>Dolasci ({monthName})</Text>
              <Text style={ui.statValue}>{visitsThisMonth}</Text>
            </View>
          </View>
        </View>
      ) : (
        <View style={[ui.statsRow, ui.statsRowSolo]}>
          <View style={ui.stat}>
            <Text style={ui.statLabel}>Aktivni u timu</Text>
            <Text style={ui.statValue}>{activeStaff.length}</Text>
          </View>
          <View style={ui.stat}>
            <Text style={ui.statLabel}>Treneri</Text>
            <Text style={ui.statValue}>{trainerCount}</Text>
          </View>
          <View style={ui.stat}>
            <Text style={ui.statLabel}>Vlasnik</Text>
            <Text style={ui.statValue}>{ownerCount}</Text>
          </View>
        </View>
      )}

      {usingLocalFixtures ? (
        <Text style={ui.fixtureBanner} accessibilityRole="text">
          Lokalni demo podaci — samo za dizajn (__DEV__).
        </Text>
      ) : null}
      {notice ? <Text style={ui.notice}>{notice}</Text> : null}
      {error ? <Text style={ui.error}>{error}</Text> : null}
      {actionError ? <Text style={ui.error}>{actionError}</Text> : null}

      <Text style={ui.hint}>
        Dodirnite osobu za detalje. Dodavanje se otvara zastorom s vrha.
      </Text>

      {section === 'members' ? (
        <>
          <TextInput
            style={ui.search}
            value={query}
            onChangeText={setQuery}
            placeholder="Traži ime, e-poštu ili plan…"
            accessibilityLabel="Traži ime, e-poštu ili plan"
            placeholderTextColor="rgba(232, 242, 239, 0.28)"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <StudioFilterChips
            items={[
              { id: 'active' as const, label: `Aktivni (${activeMembers.length})` },
              { id: 'archive' as const, label: `Arhiva (${archiveMembers.length})` },
              { id: 'all' as const, label: `Svi (${memberships.length})` },
            ]}
            selected={filter}
            onSelect={setFilter}
          />

          <StudioListHead
            sectionLabel="Popis"
            dayLabel="Članarine"
            countLabel={memberCountLabel(visibleMembers.length)}
            countStrong={visibleMembers.length > 0}
          />

          {loading ? <StudioLoadingRow hint="Učitavamo članove…" /> : null}

          {!loading && visibleMembers.length === 0 ? (
            <StudioEmptyState
              icon="people-outline"
              title={query ? 'Nema rezultata' : 'Još nema članova'}
              body={
                query
                  ? 'Pokušajte drugi pojam ili promijenite filter.'
                  : 'Dodajte prvog člana da počnete pratiti članarine i termine.'
              }
              actionLabel={!query && !formOpen ? 'Dodajte člana' : undefined}
              onAction={!query && !formOpen ? openForm : undefined}
            />
          ) : null}

          {!loading && visibleMembers.length > 0 ? (
            <View style={ui.list}>
              {visibleMembers.map((item) => {
                const displayName = item.user?.name || 'Član';
                const active = item.status === 'ACTIVE';
                return (
                  <StudioEntityRow
                    key={item.id}
                    name={displayName}
                    initialFallback="Č"
                    badge={statusLabel(item.status)}
                    badgeOk={active}
                    muted={!active}
                    meta={`${item.planName || 'Plan'} · ${sessionsLabel(item)}`}
                    onPress={() => {
                      setFormOpen(false);
                      setDetailStaff(null);
                      setDetailMember(item);
                    }}
                  />
                );
              })}
            </View>
          ) : null}
        </>
      ) : (
        <>
          <StudioListHead
            sectionLabel="Tim"
            dayLabel="Osoblje"
            countLabel={`${activeStaff.length} aktivno`}
            countStrong={activeStaff.length > 0}
          />

          {loading ? <StudioLoadingRow hint="Učitavamo tim…" /> : null}

          {!loading && activeStaff.length === 0 ? (
            <StudioEmptyState
              icon="fitness-outline"
              title="Još nema tima"
              body="Dodajte trenera da članovi mogu birati kod koga rezerviraju termin."
              actionLabel={!formOpen ? 'Dodajte trenera' : undefined}
              onAction={!formOpen ? openForm : undefined}
            />
          ) : null}

          {!loading && activeStaff.length > 0 ? (
            <View style={ui.list}>
              {activeStaff.map((item) => {
                const displayName = item.name || 'Trener';
                const isOwner = item.role === 'BUSINESS_OWNER';
                return (
                  <StudioEntityRow
                    key={item.id}
                    name={displayName}
                    initialFallback="T"
                    badge={item.title || (isOwner ? 'Vlasnik' : 'Trener')}
                    meta={item.email || 'Bez e-pošte'}
                    onPress={() => {
                      setFormOpen(false);
                      setDetailMember(null);
                      setDetailStaff(item);
                    }}
                  />
                );
              })}
            </View>
          ) : null}
        </>
      )}

      <StudioTopCurtain
        open={formOpen}
        onClose={() => closeForm()}
        kicker={section === 'team' ? 'Tim' : 'Članovi'}
        title={section === 'team' ? 'Novi trener' : 'Novi član'}
        subtitle={
          section === 'team'
            ? 'Članovi ga biraju pri rezervaciji. Lozinka ide na e-poštu.'
            : 'Šaljemo e-poštu s privremenom lozinkom za prijavu.'
        }
      >
        <StudioContactFields
          name={name}
          email={email}
          phone={phone}
          onChangeName={setName}
          onChangeEmail={setEmail}
          onChangePhone={setPhone}
          editable={!saving}
        />
        {section === 'members' ? (
          <>
            <StudioPresetRow
              label="Treninga u paketu"
              values={SESSION_PRESETS}
              selected={sessions}
              onSelect={setSessions}
              disabled={saving}
            />
            <TextInput
              style={ui.input}
              value={sessions}
              onChangeText={setSessions}
              placeholder="Broj treninga"
              accessibilityLabel="Broj treninga"
              placeholderTextColor="rgba(232, 242, 239, 0.28)"
              keyboardType="number-pad"
              editable={!saving}
            />
            <StudioFormSubmit
              label="Dodaj člana"
              accessibilityLabel="Spremi člana"
              onPress={onAddMember}
              saving={saving}
              error={formError}
            />
          </>
        ) : (
          <>
            <TextInput
              style={ui.input}
              value={title}
              onChangeText={setTitle}
              placeholder="Uloga / naziv"
              accessibilityLabel="Uloga ili naziv trenera"
              placeholderTextColor="rgba(232, 242, 239, 0.28)"
              editable={!saving}
            />
            <StudioFormSubmit
              label="Dodaj trenera"
              accessibilityLabel="Spremi trenera"
              onPress={onAddStaff}
              saving={saving}
              error={formError}
            />
          </>
        )}
      </StudioTopCurtain>

      <StudioTopCurtain
        open={Boolean(detailMemberFresh)}
        onClose={closeDetails}
        kicker="Član"
        title={detailMemberFresh?.user?.name || 'Član'}
        subtitle={statusLabel(detailMemberFresh?.status)}
        footer={detailMemberFresh ? (
          <View style={ui.actions}>
            {(
              detailMemberFresh.status === 'ACTIVE'
              || detailMemberFresh.status === 'EXPIRED'
              || detailMemberFresh.status === 'SUSPENDED'
            ) ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Obnovite članarinu"
                onPress={() => {
                  void onRenew(detailMemberFresh);
                }}
                disabled={Boolean(busyId)}
                style={({ pressed }) => [ui.actionBtn, pressed && ui.pressed]}
              >
                {busyId === detailMemberFresh.id ? (
                  <ActivityIndicator color="#14B8A6" size="small" />
                ) : (
                  <Text style={ui.actionLabel}>Obnovite</Text>
                )}
              </Pressable>
            ) : null}
            {detailMemberFresh.status === 'ACTIVE' ? (
              <StudioDangerAction
                accessibilityLabel="Uklonite člana"
                onPress={() => {
                  void onRemoveMember(detailMemberFresh);
                }}
                disabled={Boolean(busyId)}
                busy={busyId === detailMemberFresh.id}
                spinnerColor="#14B8A6"
              />
            ) : null}
          </View>
        ) : null}
      >
        {detailMemberFresh ? (
          <>
            <Text style={ui.rowMeta}>
              {detailMemberFresh.user?.email || 'Bez e-pošte'}
              {detailMemberFresh.user?.phone
                ? ` · ${detailMemberFresh.user.phone}`
                : ''}
            </Text>
            <Text style={rowStyles.rowPlan}>
              {detailMemberFresh.planName || 'Plan'}
              {' · '}
              {sessionsLabel(detailMemberFresh)}
            </Text>
            <View style={rowStyles.barTrack}>
              <View
                style={[
                  rowStyles.barFill,
                  {
                    width: `${Math.round(sessionsRatio(detailMemberFresh) * 100)}%`,
                  },
                  sessionsRatio(detailMemberFresh) >= 0.85
                    && detailMemberFresh.sessionsIncluded != null
                    ? rowStyles.barHot
                    : null,
                ]}
              />
            </View>
            <Text style={ui.rowDates}>
              {formatShortDate(detailMemberFresh.validFrom)}
              {' – '}
              {formatShortDate(detailMemberFresh.validUntil)}
              {detailMemberFresh.status === 'ACTIVE'
                && expiryLabel(detailMemberFresh.validUntil) ? (
                  <Text
                    style={
                      isEndingSoon(detailMemberFresh.validUntil)
                        ? rowStyles.expirySoon
                        : rowStyles.expiry
                    }
                  >
                    {` · ${expiryLabel(detailMemberFresh.validUntil)}`}
                  </Text>
                ) : null}
            </Text>
          </>
        ) : null}
      </StudioTopCurtain>

      <StudioTopCurtain
        open={Boolean(detailStaffFresh)}
        onClose={closeDetails}
        kicker="Tim"
        title={detailStaffFresh?.name || 'Trener'}
        subtitle={
          detailStaffFresh?.title
          || (detailStaffFresh?.role === 'BUSINESS_OWNER' ? 'Vlasnik' : 'Trener')
        }
        footer={
          detailStaffFresh?.role === 'STAFF' ? (
            <StudioDangerAction
              accessibilityLabel="Uklonite trenera"
              onPress={() => {
                void onRemoveStaff(detailStaffFresh);
              }}
              disabled={Boolean(busyId)}
              busy={busyId === detailStaffFresh.id}
            />
          ) : detailStaffFresh ? (
            <Text style={rowStyles.teamNote}>
              Uvijek dostupan za rezervacije
            </Text>
          ) : null
        }
      >
        {detailStaffFresh ? (
          <>
            <Text style={ui.rowMeta}>
              {detailStaffFresh.email || 'Bez e-pošte'}
            </Text>
            {detailStaffFresh.phone ? (
              <Text style={ui.rowDates}>{detailStaffFresh.phone}</Text>
            ) : null}
            <Text style={ui.rowDates}>
              {detailStaffFresh.role === 'BUSINESS_OWNER' ? 'Vlasnik' : 'Trener'}
            </Text>
          </>
        ) : null}
      </StudioTopCurtain>
    </StudioScreenShell>
  );
}
