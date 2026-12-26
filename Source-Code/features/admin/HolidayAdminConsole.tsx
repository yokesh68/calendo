import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  BottomSheet,
  Button,
  Card,
  Chip,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  HeaderBar,
  Input,
  LoadingState,
  SegmentedTabs,
} from '../../components';
import { listAllHolidays } from '../../database/repositories/adminRepository';
import { useAuth } from '../../hooks/useAuth';
import { useDatabase } from '../../hooks/useDatabase';
import { useTheme } from '../../hooks/useTheme';
import {
  commitDatasetImport,
  createOfficialHoliday,
  deleteOfficialHoliday,
  getAdminAuditHistory,
  getManagedCategories,
  getManagedStates,
  getManagedYears,
  previewDatasetImport,
  updateOfficialHoliday,
  upsertManagedCategoryAdmin,
  upsertManagedStateAdmin,
  upsertManagedYearAdmin,
  verifyHolidaySource,
} from '../../services/admin/holidayAdminService';
import type {
  DatasetImportPreview,
  HolidayAuditEntry,
  ManagedCategory,
  ManagedState,
  ManagedYear,
} from '../../types/admin';
import type { HolidayCategory, HolidayRecord, VerificationStatus } from '../../types/calendar';

type AdminTab = 'holidays' | 'import' | 'config' | 'audit';

export interface HolidayAdminConsoleProps {
  onBack: () => void;
  onOpenLogin: () => void;
}

const ADMIN_TABS: { value: AdminTab; label: string }[] = [
  { value: 'holidays', label: 'Holidays' },
  { value: 'import', label: 'Import' },
  { value: 'config', label: 'Years/States' },
  { value: 'audit', label: 'History' },
];

const HOLIDAY_CATEGORIES: HolidayCategory[] = [
  'national',
  'state',
  'regional',
  'restricted',
  'optional',
  'bank',
];

export function HolidayAdminConsole({ onBack, onOpenLogin }: HolidayAdminConsoleProps) {
  const { theme } = useTheme();
  const { colors, spacing } = theme;
  const { isAdmin, adminActor, session } = useAuth();
  const { db, isReady } = useDatabase();

  const [activeTab, setActiveTab] = useState<AdminTab>('holidays');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [holidays, setHolidays] = useState<HolidayRecord[]>([]);
  const [years, setYears] = useState<ManagedYear[]>([]);
  const [states, setStates] = useState<ManagedState[]>([]);
  const [categories, setCategories] = useState<ManagedCategory[]>([]);
  const [auditLogs, setAuditLogs] = useState<HolidayAuditEntry[]>([]);
  const [search, setSearch] = useState('');

  // Holiday Create / Edit Sheet
  const [formOpen, setFormOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<HolidayRecord | null>(null);
  const [titleEn, setTitleEn] = useState('');
  const [titleTa, setTitleTa] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [stateCode, setStateCode] = useState('TN');
  const [category, setCategory] = useState<HolidayCategory>('state');
  const [sourceOrg, setSourceOrg] = useState('');
  const [pubDate, setPubDate] = useState('');
  const [officialUrl, setOfficialUrl] = useState('https://www.tn.gov.in');
  const [goRef, setGoRef] = useState('');
  const [formErr, setFormErr] = useState<string | null>(null);

  // Delete & Verify dialogs
  const [deleteTarget, setDeleteTarget] = useState<HolidayRecord | null>(null);
  const [verifyTarget, setVerifyTarget] = useState<HolidayRecord | null>(null);
  const [verifyStatus, setVerifyStatus] = useState<VerificationStatus>('verified');
  const [verifyOrg, setVerifyOrg] = useState('');
  const [verifyUrl, setVerifyUrl] = useState('');
  const [verifyPubDate, setVerifyPubDate] = useState('');

  // Import state
  const [importText, setImportText] = useState('');
  const [importPreview, setImportPreview] = useState<DatasetImportPreview | null>(null);

  // Year / State / Category quick inputs
  const [newYearInput, setNewYearInput] = useState('2028');
  const [newStateCode, setNewStateCode] = useState('');
  const [newStateName, setNewStateName] = useState('');

  const loadAdminData = useCallback(async () => {
    if (!db || !isReady || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [hRows, yRows, sRows, cRows, aRows] = await Promise.all([
        listAllHolidays(db),
        getManagedYears(db),
        getManagedStates(db),
        getManagedCategories(db),
        getAdminAuditHistory(db, adminActor, 40),
      ]);
      setHolidays(hRows);
      setYears(yRows);
      setStates(sRows);
      setCategories(cRows);
      setAuditLogs(aRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load administration data.');
    } finally {
      setLoading(false);
    }
  }, [db, isReady, isAdmin, adminActor]);

  useEffect(() => {
    void loadAdminData();
  }, [loadAdminData]);

  // Protected Administration Boundary Gate
  if (!isAdmin) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.background }}>
        <HeaderBar
          title="Holiday Administration"
          subtitle="Protected Access"
          showBack
          onBackPress={onBack}
        />
        <View style={{ padding: spacing.screenPadding, gap: spacing.lg }}>
          <Card
            variant="accent"
            accentColor={colors.warning}
            style={{ gap: spacing.md }}
            testID="admin-protected-gate"
          >
            <Badge label="403 · Authorized Admin Only" tone="warning" />
            <AppText variant="h2">Protected Administration Workflow</AppText>
            <AppText variant="body" color="textSecondary">
              Only authorized Calendo administrators can create, edit, verify, import, or delete
              official government holiday records. Your current role is{' '}
              <AppText variant="bodyStrong">{session.role.toUpperCase()}</AppText>.
            </AppText>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
              <Button title="Admin Sign In" variant="primary" size="sm" onPress={onOpenLogin} />
              <Button title="Return to Holidays" variant="outline" size="sm" onPress={onBack} />
            </View>
          </Card>
        </View>
      </View>
    );
  }

  const openCreateForm = () => {
    setEditingHoliday(null);
    setTitleEn('');
    setTitleTa('');
    setHolidayDate('');
    setStateCode('TN');
    setCategory('state');
    setSourceOrg('Public (Miscellaneous) Department, Government of Tamil Nadu');
    setPubDate('');
    setOfficialUrl('https://www.tn.gov.in');
    setGoRef('');
    setFormErr(null);
    setFormOpen(true);
  };

  const openEditForm = (item: HolidayRecord) => {
    setEditingHoliday(item);
    setTitleEn(item.titleEn);
    setTitleTa(item.titleTa);
    setHolidayDate(item.holidayDate);
    setStateCode(item.stateCode);
    setCategory(item.category);
    setSourceOrg(item.sourceOrganization ?? '');
    setPubDate(item.publicationDate ?? '');
    setOfficialUrl(item.officialNotificationUrl ?? '');
    setGoRef(item.goReference ?? '');
    setFormErr(null);
    setFormOpen(true);
  };

  const handleSaveHoliday = async () => {
    if (!db) return;
    setFormErr(null);
    try {
      if (editingHoliday) {
        await updateOfficialHoliday(
          db,
          adminActor,
          editingHoliday.id,
          {
            titleEn: titleEn.trim(),
            titleTa: titleTa.trim() || titleEn.trim(),
            holidayDate: holidayDate.trim(),
            stateCode: stateCode.trim().toUpperCase(),
            category,
            sourceOrganization: sourceOrg.trim() || null,
            publicationDate: pubDate.trim() || null,
            officialNotificationUrl: officialUrl.trim() || null,
            goReference: goRef.trim() || null,
          },
          'Edited via Admin Console',
        );
        setStatusBanner(`Updated "${titleEn.trim()}" and recorded audit log.`);
      } else {
        await createOfficialHoliday(db, adminActor, {
          titleEn,
          titleTa,
          holidayDate,
          stateCode,
          category,
          scope: stateCode.toUpperCase() === 'IN' || category === 'national' ? 'national' : 'state',
          descriptionEn: `${titleEn.trim()} official notification`,
          sourceOrganization: sourceOrg || null,
          publicationDate: pubDate || null,
          officialNotificationUrl: officialUrl || null,
          goReference: goRef || null,
          verificationStatus: pubDate && sourceOrg && officialUrl ? 'verified' : 'unverified',
          reason: 'Created via Admin Console',
        });
        setStatusBanner(`Published "${titleEn.trim()}" and recorded audit log.`);
      }
      setFormOpen(false);
      await loadAdminData();
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Unable to save holiday.');
    }
  };

  const handleDeleteConfirm = async () => {
    if (!db || !deleteTarget) return;
    try {
      await deleteOfficialHoliday(db, adminActor, deleteTarget.id, 'Deleted via Admin Console');
      setStatusBanner(`Deleted "${deleteTarget.titleEn}" and recorded audit entry.`);
      setDeleteTarget(null);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
      setDeleteTarget(null);
    }
  };

  const handleVerifySubmit = async () => {
    if (!db || !verifyTarget) return;
    try {
      await verifyHolidaySource(db, adminActor, {
        holidayId: verifyTarget.id,
        verificationStatus: verifyStatus,
        sourceOrganization: verifyOrg,
        officialNotificationUrl: verifyUrl,
        publicationDate: verifyPubDate,
        reason: 'Source verified via Admin Console',
      });
      setStatusBanner(`Verified "${verifyTarget.titleEn}" (${verifyStatus}).`);
      setVerifyTarget(null);
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Source verification failed.');
    }
  };

  const handlePreviewImport = async () => {
    if (!db) return;
    setError(null);
    try {
      const preview = await previewDatasetImport(db, adminActor, importText);
      setImportPreview(preview);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid dataset format.');
    }
  };

  const handleCommitImport = async () => {
    if (!db || !importPreview) return;
    try {
      const res = await commitDatasetImport(db, adminActor, importPreview, {
        replaceDuplicates: false,
      });
      setStatusBanner(
        `Imported ${res.importedCount} holiday(s); skipped ${res.skippedDuplicates} duplicate(s).`,
      );
      setImportPreview(null);
      setImportText('');
      await loadAdminData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Dataset import failed.');
    }
  };

  const filteredHolidays = holidays.filter((h) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${h.titleEn} ${h.holidayDate} ${h.stateCode} ${h.category}`.toLowerCase().includes(q);
  });

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <HeaderBar
        title="Holiday Admin"
        subtitle={`Authorized: ${adminActor.email ?? adminActor.userId}`}
        showBack
        onBackPress={onBack}
        rightSlot={<Badge label="ADMIN" tone="success" />}
      />

      <View style={{ padding: spacing.screenPadding, paddingBottom: spacing.xs, gap: spacing.sm }}>
        <SegmentedTabs options={ADMIN_TABS} value={activeTab} onChange={setActiveTab} />
        {statusBanner ? (
          <Card variant="outlined" style={{ borderColor: colors.success, backgroundColor: colors.successSoft }}>
            <AppText variant="caption" color="success">
              {statusBanner}
            </AppText>
          </Card>
        ) : null}
        {error ? (
          <ErrorState title="Admin Error" description={error} actionLabel="Dismiss" onAction={() => setError(null)} />
        ) : null}
      </View>

      {loading ? (
        <LoadingState label="Loading admin workspace..." />
      ) : (
        <ScrollView
          contentContainerStyle={{ padding: spacing.screenPadding, gap: spacing.md, paddingBottom: spacing.xxxl }}
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'holidays' ? (
            <>
              <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'center' }}>
                <View style={{ flex: 1 }}>
                  <Input
                    placeholder="Filter holidays..."
                    value={search}
                    onChangeText={setSearch}
                    clearable
                    onClear={() => setSearch('')}
                  />
                </View>
                <Button title="+ New Holiday" variant="primary" size="sm" onPress={openCreateForm} />
              </View>

              {filteredHolidays.map((h) => (
                <Card key={h.id} variant="outlined" style={{ gap: spacing.xs }}>
                  <View style={styles.spaceBetween}>
                    <View style={{ flex: 1 }}>
                      <AppText variant="bodyStrong">{h.titleEn}</AppText>
                      <AppText variant="caption" color="textSecondary">
                        {h.holidayDate} · {h.stateCode} · {h.category.toUpperCase()}
                      </AppText>
                    </View>
                    <Badge
                      label={h.verificationStatus}
                      tone={
                        h.verificationStatus === 'verified'
                          ? 'success'
                          : h.verificationStatus === 'provisional'
                            ? 'warning'
                            : 'neutral'
                      }
                    />
                  </View>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.xs }}>
                    <Button title="Edit" variant="outline" size="sm" onPress={() => openEditForm(h)} />
                    <Button
                      title="Verify Source"
                      variant="secondary"
                      size="sm"
                      onPress={() => {
                        setVerifyTarget(h);
                        setVerifyStatus(h.verificationStatus);
                        setVerifyOrg(h.sourceOrganization ?? '');
                        setVerifyUrl(h.officialNotificationUrl ?? 'https://www.tn.gov.in');
                        setVerifyPubDate(h.publicationDate ?? '');
                      }}
                    />
                    <Button title="Delete" variant="danger" size="sm" onPress={() => setDeleteTarget(h)} />
                  </View>
                </Card>
              ))}
            </>
          ) : null}

          {activeTab === 'import' ? (
            <Card variant="outlined" style={{ gap: spacing.md }}>
              <AppText variant="h3">Batch Dataset Import (JSON / CSV)</AppText>
              <Input
                label="Dataset Payload"
                value={importText}
                onChangeText={setImportText}
                multiline
                numberOfLines={6}
                placeholder='[{"titleEn":"Republic Day","holidayDate":"2028-01-26","stateCode":"TN","category":"national","verificationStatus":"verified","sourceOrganization":"DoPT","publicationDate":"2027-07-15","officialNotificationUrl":"https://dopt.gov.in"}]'
              />
              <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Button title="Preview & Check Duplicates" variant="primary" size="sm" onPress={() => void handlePreviewImport()} />
                {importPreview && importPreview.validRecords.length > 0 ? (
                  <Button title="Commit Valid Rows" variant="success" size="sm" onPress={() => void handleCommitImport()} />
                ) : null}
              </View>
              {importPreview ? (
                <Card variant="filled" style={{ gap: spacing.xs }}>
                  <AppText variant="bodyStrong">
                    Valid: {importPreview.validRecords.length} · Duplicates: {importPreview.duplicates.length} · Errors: {importPreview.errors.length}
                  </AppText>
                  {importPreview.duplicates.map((d, idx) => (
                    <AppText key={idx} variant="caption" color="warning">
                      Duplicate ({d.match.reason}): {d.incoming.titleEn} on {d.incoming.holidayDate}
                    </AppText>
                  ))}
                  {importPreview.errors.map((e, idx) => (
                    <AppText key={idx} variant="caption" color="error">
                      Row {e.index}: {e.error}
                    </AppText>
                  ))}
                </Card>
              ) : null}
            </Card>
          ) : null}

          {activeTab === 'config' ? (
            <>
              <Card variant="outlined" style={{ gap: spacing.sm }}>
                <AppText variant="h3">Year Management</AppText>
                <View style={{ flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-end' }}>
                  <View style={{ flex: 1 }}>
                    <Input label="Add Year" value={newYearInput} onChangeText={setNewYearInput} keyboardType="number-pad" />
                  </View>
                  <Button
                    title="Add Year"
                    variant="primary"
                    size="sm"
                    onPress={() =>
                      void (async () => {
                        if (!db) return;
                        const yr = Number.parseInt(newYearInput, 10);
                        await upsertManagedYearAdmin(db, adminActor, {
                          year: yr,
                          label: `Calendar Year ${yr}`,
                          isActive: true,
                          isDefault: false,
                        });
                        setStatusBanner(`Saved year ${yr}.`);
                        await loadAdminData();
                      })()
                    }
                  />
                </View>
                {years.map((y) => (
                  <View key={y.year} style={styles.spaceBetween}>
                    <AppText variant="bodyStrong">
                      {y.year} {y.isDefault ? '(Default)' : ''}
                    </AppText>
                    <Button
                      title={y.isActive ? 'Deactivate' : 'Activate'}
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        void (async () => {
                          if (!db) return;
                          await upsertManagedYearAdmin(db, adminActor, { ...y, isActive: !y.isActive });
                          await loadAdminData();
                        })()
                      }
                    />
                  </View>
                ))}
              </Card>

              <Card variant="outlined" style={{ gap: spacing.sm }}>
                <AppText variant="h3">State Management</AppText>
                <Input label="State Code (e.g. KA)" value={newStateCode} onChangeText={setNewStateCode} />
                <Input label="State Name" value={newStateName} onChangeText={setNewStateName} />
                <Button
                  title="Save State"
                  variant="secondary"
                  size="sm"
                  onPress={() =>
                    void (async () => {
                      if (!db) return;
                      await upsertManagedStateAdmin(db, adminActor, {
                        code: newStateCode,
                        nameEn: newStateName,
                        nameTa: newStateName,
                        isActive: true,
                      });
                      setNewStateCode('');
                      setNewStateName('');
                      await loadAdminData();
                    })()
                  }
                />
                {states.map((s) => (
                  <View key={s.code} style={styles.spaceBetween}>
                    <AppText variant="body">
                      {s.code} — {s.nameEn}
                    </AppText>
                    <Badge label={s.isActive ? 'Active' : 'Inactive'} tone={s.isActive ? 'success' : 'neutral'} />
                  </View>
                ))}
              </Card>

              <Card variant="outlined" style={{ gap: spacing.sm }}>
                <AppText variant="h3">Category Management</AppText>
                {categories.map((cat) => (
                  <View key={cat.key} style={styles.spaceBetween}>
                    <AppText variant="body">
                      {cat.labelEn} ({cat.key})
                    </AppText>
                    <Button
                      title={cat.isActive ? 'Enabled' : 'Disabled'}
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        void (async () => {
                          if (!db) return;
                          await upsertManagedCategoryAdmin(db, adminActor, {
                            ...cat,
                            isActive: !cat.isActive,
                          });
                          await loadAdminData();
                        })()
                      }
                    />
                  </View>
                ))}
              </Card>
            </>
          ) : null}

          {activeTab === 'audit' ? (
            auditLogs.length === 0 ? (
              <EmptyState title="No Admin Changes Yet" description="All official holiday mutations and imports appear here." />
            ) : (
              auditLogs.map((entry) => (
                <Card key={entry.id} variant="outlined" style={{ gap: spacing.xxs }}>
                  <View style={styles.spaceBetween}>
                    <Badge label={entry.action.toUpperCase()} tone="primary" />
                    <AppText variant="caption" color="textMuted">
                      {entry.createdAt.slice(0, 19).replace('T', ' ')}
                    </AppText>
                  </View>
                  <AppText variant="bodyStrong">
                    {entry.entityType}: {entry.entityId}
                  </AppText>
                  <AppText variant="caption" color="textSecondary">
                    By {entry.actorEmail ?? entry.actorId} · {entry.reason}
                  </AppText>
                </Card>
              ))
            )
          ) : null}
        </ScrollView>
      )}

      {/* Create / Edit Holiday Sheet */}
      <BottomSheet
        visible={formOpen}
        title={editingHoliday ? 'Edit Holiday' : 'Create Official Holiday'}
        onClose={() => setFormOpen(false)}
        footer={
          <>
            <Button title="Cancel" variant="outline" size="sm" onPress={() => setFormOpen(false)} />
            <Button title="Publish" variant="primary" size="sm" onPress={() => void handleSaveHoliday()} />
          </>
        }
      >
        {formErr ? (
          <AppText variant="caption" color="error">
            {formErr}
          </AppText>
        ) : null}
        <Input label="English Name" value={titleEn} onChangeText={setTitleEn} placeholder="Pongal" />
        <Input label="Tamil Name" value={titleTa} onChangeText={setTitleTa} placeholder="தைப் பொங்கல்" />
        <Input label="Date (YYYY-MM-DD)" value={holidayDate} onChangeText={setHolidayDate} placeholder="2027-01-15" />
        <Input label="State Code" value={stateCode} onChangeText={setStateCode} placeholder="TN" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {HOLIDAY_CATEGORIES.map((c) => (
            <Chip key={c} label={c} selected={category === c} onPress={() => setCategory(c)} />
          ))}
        </View>
        <Input label="Source Organization" value={sourceOrg} onChangeText={setSourceOrg} />
        <Input label="Publication Date (YYYY-MM-DD)" value={pubDate} onChangeText={setPubDate} />
        <Input label="Official Notification URL" value={officialUrl} onChangeText={setOfficialUrl} />
        <Input label="G.O. / Notification Ref" value={goRef} onChangeText={setGoRef} />
      </BottomSheet>

      {/* Source Verification Sheet */}
      <BottomSheet
        visible={Boolean(verifyTarget)}
        title="Source Verification"
        subtitle={verifyTarget?.titleEn}
        onClose={() => setVerifyTarget(null)}
        footer={
          <Button title="Update Verification" variant="primary" size="sm" onPress={() => void handleVerifySubmit()} />
        }
      >
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {(['verified', 'provisional', 'unverified'] as VerificationStatus[]).map((st) => (
            <Chip key={st} label={st} selected={verifyStatus === st} onPress={() => setVerifyStatus(st)} />
          ))}
        </View>
        <Input label="Source Organization" value={verifyOrg} onChangeText={setVerifyOrg} />
        <Input label="Official HTTPS URL" value={verifyUrl} onChangeText={setVerifyUrl} />
        <Input label="Publication Date (YYYY-MM-DD)" value={verifyPubDate} onChangeText={setVerifyPubDate} />
      </BottomSheet>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete Official Holiday?"
        message={`Delete "${deleteTarget?.titleEn ?? ''}" (${deleteTarget?.holidayDate ?? ''})? This action is logged to the audit history.`}
        confirmLabel="Delete"
        destructive
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
});
