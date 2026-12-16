/**
 * Screen P9: Services and Availability & Catalog Editor (PDF Page 12)
 * Provider service catalog manager, inline service editor with booking modes (Quote first / Instant book),
 * and 7-day weekly availability schedule with specific date blocking.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Switch,
  Modal,
} from 'react-native';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  INITIAL_PARTNER_CATALOG,
  INITIAL_WEEKLY_AVAILABILITY,
  INITIAL_BLOCKED_DATES,
  updateCatalogService,
  addCatalogService,
  type PartnerCatalogItem,
  type DayAvailability,
  type BlockedDateItem,
  type BookingMode,
} from '@/lib/partner-services';

export default function ServicesScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t, tl } = useTranslation();

  // State
  const [catalog, setCatalog] = useState<PartnerCatalogItem[]>(INITIAL_PARTNER_CATALOG);
  const [selectedService, setSelectedService] = useState<PartnerCatalogItem>(INITIAL_PARTNER_CATALOG[0]);
  const [weeklySchedule, setWeeklySchedule] = useState<DayAvailability[]>(INITIAL_WEEKLY_AVAILABILITY);
  const [blockedDates, setBlockedDates] = useState<BlockedDateItem[]>(INITIAL_BLOCKED_DATES);

  // Form State for Active Service
  const [serviceName, setServiceName] = useState(selectedService.name);
  const [servicePricing, setServicePricing] = useState(selectedService.pricing);
  const [typicalDuration, setTypicalDuration] = useState(selectedService.typicalDuration);
  const [bookingMode, setBookingMode] = useState<BookingMode>(selectedService.bookingMode);
  const [leadTime, setLeadTime] = useState(selectedService.leadTime);

  // Modals & Feedback
  const [addServiceModalVisible, setAddServiceModalVisible] = useState(false);
  const [blockDatesModalVisible, setBlockDatesModalVisible] = useState(false);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newBlockedReason, setNewBlockedReason] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Add Service Form State
  const [newServiceName, setNewServiceName] = useState('');
  const [newServicePrice, setNewServicePrice] = useState('');
  const [newServiceDuration, setNewServiceDuration] = useState('');
  const [newServiceMode, setNewServiceMode] = useState<BookingMode>('Quote first');
  const [newServiceLeadTime] = useState('At least 3 days');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleSelectServiceForEdit = (item: PartnerCatalogItem) => {
    setSelectedService(item);
    setServiceName(item.name);
    setServicePricing(item.pricing);
    setTypicalDuration(item.typicalDuration);
    setBookingMode(item.bookingMode);
    setLeadTime(item.leadTime);
  };

  const handleSaveActiveService = () => {
    const updated: PartnerCatalogItem = {
      ...selectedService,
      name: serviceName,
      pricing: servicePricing,
      typicalDuration,
      bookingMode,
      leadTime,
      capacityOrDetails: `${servicePricing} · ${typicalDuration}`,
    };
    setCatalog((prev) => updateCatalogService(prev, updated));
    setSelectedService(updated);
    showToast(`Saved updates to "${serviceName}".`);
  };

  const handleToggleDay = (day: DayAvailability['day']) => {
    setWeeklySchedule((prev) =>
      prev.map((d) => {
        if (d.day === day) {
          const nextEnabled = !d.enabled;
          return {
            ...d,
            enabled: nextEnabled,
            openTime: nextEnabled ? '09:00' : 'Closed',
            closeTime: nextEnabled ? '18:00' : 'Closed',
          };
        }
        return d;
      })
    );
  };

  const handleAddBlockedDate = () => {
    if (!newBlockedDate.trim()) {
      showToast('Please enter a valid date (YYYY-MM-DD).');
      return;
    }
    const newItem: BlockedDateItem = {
      id: `blk-${Date.now()}`,
      date: newBlockedDate.trim(),
      reason: newBlockedReason.trim() || 'Custom blocked period',
    };
    setBlockedDates((prev) => [...prev, newItem]);
    showToast(`Blocked date ${newItem.date}.`);
    setNewBlockedDate('');
    setNewBlockedReason('');
  };

  const handleRemoveBlockedDate = (id: string) => {
    setBlockedDates((prev) => prev.filter((b) => b.id !== id));
    showToast('Unblocked date.');
  };

  const handleCreateNewService = () => {
    if (!newServiceName.trim()) {
      showToast('Please enter a service name.');
      return;
    }
    const updated = addCatalogService(catalog, {
      name: newServiceName.trim(),
      pricing: newServicePrice.trim() || 'Starting at ₹50,000',
      typicalDuration: newServiceDuration.trim() || '4 hours',
      capacityOrDetails: `${newServicePrice} · ${newServiceDuration}`,
      bookingMode: newServiceMode,
      leadTime: newServiceLeadTime.trim() || 'At least 2 days',
      status: 'Listed',
    });
    setCatalog(updated);
    showToast(`Added "${newServiceName}" to your catalog.`);
    setNewServiceName('');
    setNewServicePrice('');
    setNewServiceDuration('');
    setAddServiceModalVisible(false);
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* Toast Notification */}
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {/* Screen Header */}
      <View style={[styles.headerRow, isMobile && styles.headerRowMobile]}>
        <Text style={styles.screenTitle}>{t('screen.services')}</Text>
        <TouchableOpacity
          style={styles.addServiceBtn}
          onPress={() => setAddServiceModalVisible(true)}
          activeOpacity={0.8}
          testID="partner-add-service-btn"
        >
          <Text style={styles.addServiceBtnText}>{tl('Add service')}</Text>
        </TouchableOpacity>
      </View>

      {/* 2-Column Responsive Grid (Screen P9 Structure) */}
      <View style={[styles.columnsRow, (isMobile || isTablet) && styles.columnsRowStacked]}>
        {/* Left Column: Your Catalog & Edit Service Form */}
        <View style={styles.columnHalf}>
          {/* CARD 1: Your catalog */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{tl('Your catalog')}</Text>

            <View style={styles.catalogList}>
              {catalog.map((item) => {
                const isSelected = selectedService.id === item.id;
                const isListed = item.status === 'Listed';
                return (
                  <View
                    key={item.id}
                    style={[styles.catalogItemRow, isSelected && styles.catalogItemRowSelected]}
                  >
                    <View style={styles.catalogItemMeta}>
                      <Text style={styles.serviceItemName}>{item.name}</Text>
                      <Text style={styles.serviceItemDetails}>{item.capacityOrDetails}</Text>
                    </View>
                    <View style={styles.catalogItemActions}>
                      <View
                        style={[
                          styles.statusPill,
                          isListed ? styles.statusPillListed : styles.statusPillDraft,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusPillText,
                            isListed ? styles.statusPillTextListed : styles.statusPillTextDraft,
                          ]}
                        >
                          {item.status}
                        </Text>
                      </View>
                      <TouchableOpacity
                        style={styles.editItemBtn}
                        onPress={() => handleSelectServiceForEdit(item)}
                        testID={`partner-edit-service-${item.id}`}
                      >
                        <Text style={styles.editItemBtnText}>{tl('Edit')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>

          {/* CARD 2: Edit Service Form */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Edit: {selectedService.name}</Text>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{tl('Service name')}</Text>
              <TextInput
                style={styles.textInput}
                value={serviceName}
                onChangeText={setServiceName}
                testID="partner-edit-name-input"
              />
            </View>

            <View style={[styles.fieldsPairRow, isMobile && styles.fieldsPairRowMobile]}>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>{tl('Pricing')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={servicePricing}
                  onChangeText={setServicePricing}
                  testID="partner-edit-price-input"
                />
              </View>
              <View style={[styles.fieldGroup, { flex: 1 }]}>
                <Text style={styles.fieldLabel}>{tl('Typical duration')}</Text>
                <TextInput
                  style={styles.textInput}
                  value={typicalDuration}
                  onChangeText={setTypicalDuration}
                  testID="partner-edit-duration-input"
                />
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{tl('Booking mode')}</Text>
              <View style={styles.segmentedRow}>
                {(['Quote first', 'Instant book'] as BookingMode[]).map((mode) => {
                  const isActive = bookingMode === mode;
                  return (
                    <TouchableOpacity
                      key={mode}
                      style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
                      onPress={() => setBookingMode(mode)}
                      activeOpacity={0.8}
                    >
                      <Text style={[styles.segmentBtnText, isActive && styles.segmentBtnTextActive]}>
                        {mode}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>{tl('Lead time required')}</Text>
              <TextInput
                style={styles.textInput}
                value={leadTime}
                onChangeText={setLeadTime}
                testID="partner-edit-leadtime-input"
              />
            </View>

            <TouchableOpacity
              style={styles.saveServiceBtn}
              onPress={handleSaveActiveService}
              activeOpacity={0.8}
              testID="partner-save-service-btn"
            >
              <Text style={styles.saveServiceBtnText}>{tl('Save service')}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Right Column: Weekly Availability */}
        <View style={styles.columnHalf}>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>{tl('Weekly availability')}</Text>

            <View style={styles.scheduleList}>
              {weeklySchedule.map((item) => (
                <View key={item.day} style={styles.scheduleDayRow}>
                  <View style={styles.daySwitchGroup}>
                    <Switch
                      value={item.enabled}
                      onValueChange={() => handleToggleDay(item.day)}
                      trackColor={{ false: '#CBD5E1', true: '#1E40AF' }}
                      thumbColor="#FFFFFF"
                      testID={`partner-avail-switch-${item.day.toLowerCase()}`}
                    />
                    <Text style={styles.dayNameLabel}>{item.day}</Text>
                  </View>

                  <View style={styles.dayTimeInputsGroup}>
                    <View style={[styles.timeBox, !item.enabled && styles.timeBoxClosed]}>
                      <Text style={[styles.timeBoxText, !item.enabled && styles.timeBoxTextClosed]}>
                        {item.openTime}
                      </Text>
                    </View>
                    <View style={[styles.timeBox, !item.enabled && styles.timeBoxClosed]}>
                      <Text style={[styles.timeBoxText, !item.enabled && styles.timeBoxTextClosed]}>
                        {item.closeTime}
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.blockDatesBtn}
              onPress={() => setBlockDatesModalVisible(true)}
              activeOpacity={0.8}
              testID="partner-block-dates-btn"
            >
              <Text style={styles.blockDatesBtnText}>{tl('Block specific dates')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Screen P9 Explanatory Note Callout */}
      <View style={styles.footerCallout}>
        <Text style={styles.footerCalloutText}>
          Availability set here is what requesters see when filtering by date. &quot;Quote first&quot; sends a request to the provider, while &quot;Instant book&quot; lets requesters take an open slot directly.
        </Text>
      </View>

      {/* Block Specific Dates Modal */}
      <Modal visible={blockDatesModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Block specific dates')}</Text>
            <Text style={styles.modalSubtitle}>
              Requesters will not be able to book on blocked days.
            </Text>

            <View style={styles.blockedListSection}>
              {blockedDates.map((b) => (
                <View key={b.id} style={styles.blockedItemRow}>
                  <View>
                    <Text style={styles.blockedDateText}>{b.date}</Text>
                    <Text style={styles.blockedReasonText}>{b.reason}</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.unblockBtn}
                    onPress={() => handleRemoveBlockedDate(b.id)}
                  >
                    <Text style={styles.unblockBtnText}>{tl('Unblock')}</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            <Text style={styles.fieldLabel}>{tl('Add blocked date (YYYY-MM-DD)')}</Text>
            <TextInput
              style={styles.textInput}
              placeholder={tl('e.g. 2026-11-28')}
              placeholderTextColor="#94A3B8"
              value={newBlockedDate}
              onChangeText={setNewBlockedDate}
            />

            <Text style={styles.fieldLabel}>{tl('Reason (optional)')}</Text>
            <TextInput
              style={styles.textInput}
              placeholder={tl('e.g. Venue maintenance')}
              placeholderTextColor="#94A3B8"
              value={newBlockedReason}
              onChangeText={setNewBlockedReason}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setBlockDatesModalVisible(false)}
              >
                <Text style={styles.modalDismissBtnText}>{tl('Close')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleAddBlockedDate}
              >
                <Text style={styles.modalPrimaryBtnText}>{tl('Block date')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Add New Service Modal */}
      <Modal visible={addServiceModalVisible} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Add new service')}</Text>
            <Text style={styles.modalSubtitle}>
              Create a new listing for your service catalog.
            </Text>

            <Text style={styles.fieldLabel}>{tl('Service name')}</Text>
            <TextInput
              style={styles.textInput}
              placeholder={tl('e.g. 4K Drone Photography & Recap')}
              placeholderTextColor="#94A3B8"
              value={newServiceName}
              onChangeText={setNewServiceName}
            />

            <Text style={styles.fieldLabel}>{tl('Pricing')}</Text>
            <TextInput
              style={styles.textInput}
              placeholder={tl('e.g. Starting at ₹65,000 per event')}
              placeholderTextColor="#94A3B8"
              value={newServicePrice}
              onChangeText={setNewServicePrice}
            />

            <Text style={styles.fieldLabel}>{tl('Typical duration')}</Text>
            <TextInput
              style={styles.textInput}
              placeholder={tl('e.g. 4 to 6 hours')}
              placeholderTextColor="#94A3B8"
              value={newServiceDuration}
              onChangeText={setNewServiceDuration}
            />

            <Text style={styles.fieldLabel}>{tl('Booking mode')}</Text>
            <View style={styles.segmentedRow}>
              {(['Quote first', 'Instant book'] as BookingMode[]).map((mode) => {
                const isActive = newServiceMode === mode;
                return (
                  <TouchableOpacity
                    key={mode}
                    style={[styles.segmentBtn, isActive && styles.segmentBtnActive]}
                    onPress={() => setNewServiceMode(mode)}
                  >
                    <Text style={[styles.segmentBtnText, isActive && styles.segmentBtnTextActive]}>
                      {mode}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalDismissBtn}
                onPress={() => setAddServiceModalVisible(false)}
              >
                <Text style={styles.modalDismissBtnText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalPrimaryBtn}
                onPress={handleCreateNewService}
              >
                <Text style={styles.modalPrimaryBtnText}>{tl('Add to catalog')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  contentContainer: {
    padding: 24,
    paddingBottom: 60,
  },
  toast: {
    position: 'absolute',
    top: 24,
    right: 24,
    backgroundColor: '#1E293B',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F5A623',
    zIndex: 9999,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  toastText: {
    color: '#F8FAFC',
    fontSize: 13,
    fontWeight: '600',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
    gap: 16,
  },
  headerRowMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.3,
  },
  addServiceBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  addServiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  columnsRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 24,
  },
  columnsRowStacked: {
    flexDirection: 'column',
  },
  columnHalf: {
    flex: 1,
    gap: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 16,
  },
  catalogList: {
    gap: 10,
  },
  catalogItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
  },
  catalogItemRowSelected: {
    borderColor: '#1E40AF',
    backgroundColor: '#F8FAFC',
  },
  catalogItemMeta: {
    flex: 1,
    paddingRight: 10,
  },
  serviceItemName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  serviceItemDetails: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  catalogItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusPillListed: {
    backgroundColor: '#F0FDF4',
  },
  statusPillDraft: {
    backgroundColor: '#FEF3C7',
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  statusPillTextListed: {
    color: '#15803D',
  },
  statusPillTextDraft: {
    color: '#B45309',
  },
  editItemBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  editItemBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#1E40AF',
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  fieldsPairRow: {
    flexDirection: 'row',
    gap: 12,
  },
  fieldsPairRowMobile: {
    flexDirection: 'column',
    gap: 0,
  },
  segmentedRow: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 8,
    padding: 3,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    borderRadius: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#1E40AF',
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  saveServiceBtn: {
    backgroundColor: '#1E40AF',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 6,
  },
  saveServiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  scheduleList: {
    gap: 12,
    marginBottom: 20,
  },
  scheduleDayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  daySwitchGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: 90,
  },
  dayNameLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  dayTimeInputsGroup: {
    flexDirection: 'row',
    gap: 8,
    flex: 1,
    justifyContent: 'flex-end',
  },
  timeBox: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    minWidth: 80,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  timeBoxClosed: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  timeBoxText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  timeBoxTextClosed: {
    color: '#94A3B8',
  },
  blockDatesBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  blockDatesBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#1E40AF',
  },
  footerCallout: {
    backgroundColor: '#F1F5F9',
    borderLeftWidth: 3,
    borderLeftColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 6,
  },
  footerCalloutText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 24,
    maxWidth: 440,
    width: '100%',
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 16,
  },
  blockedListSection: {
    gap: 8,
    marginBottom: 16,
  },
  blockedItemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  blockedDateText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  blockedReasonText: {
    fontSize: 11,
    color: '#64748B',
  },
  unblockBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 4,
  },
  unblockBtnText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '600',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 16,
  },
  modalDismissBtn: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalDismissBtnText: {
    color: '#64748B',
    fontWeight: '600',
    fontSize: 13,
  },
  modalPrimaryBtn: {
    backgroundColor: '#1E40AF',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 6,
  },
  modalPrimaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
});
