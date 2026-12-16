/**
 * Interactive Calendar Date Picker Modal
 * Apple-inspired calendar picker for booking, hiring, and work order dispatching
 */
import { useState, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useTranslation } from '@/lib/useTranslation';

interface DatePickerModalProps {
  visible: boolean;
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onClose: () => void;
  title?: string;
  minDate?: Date;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const isSameDay = (d1: Date, d2: Date) =>
  d1.getFullYear() === d2.getFullYear() &&
  d1.getMonth() === d2.getMonth() &&
  d1.getDate() === d2.getDate();

export default function DatePickerModal({
  visible,
  selectedDate,
  onSelectDate,
  onClose,
  title = 'Select Event Date',
}: DatePickerModalProps) {
  const { tl } = useTranslation();
  // Calendar month state initialized from selectedDate
  const [viewMonth, setViewMonth] = useState<Date>(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );
  const [tempDate, setTempDate] = useState<Date>(selectedDate);
  const [prevVisible, setPrevVisible] = useState(visible);

  // Re-sync when the picker is opened (visible transitions to true)
  if (visible !== prevVisible) {
    setPrevVisible(visible);
    if (visible) {
      setTempDate(selectedDate);
      setViewMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
    }
  }

  // Quick Presets based on current global system date
  const presets = useMemo(() => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const addDays = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);
    return [
      { label: 'Today', date: today },
      { label: 'Tomorrow', date: addDays(today, 1) },
      { label: '+3 Days', date: addDays(today, 3) },
      { label: '+5 Days', date: addDays(today, 5) },
      { label: 'Next Week', date: addDays(today, 7) },
      { label: 'Next Month', date: new Date(today.getFullYear(), today.getMonth() + 1, 1) },
    ];
  }, []);

  // Compute month grid days
  const calendarDays = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days: { date: Date; isCurrentMonth: boolean; dayNumber: number }[] = [];

    // Leading empty cells
    for (let i = 0; i < firstDayIndex; i++) {
      days.push({
        date: new Date(year, month, -firstDayIndex + i + 1),
        isCurrentMonth: false,
        dayNumber: 0,
      });
    }

    // Days in current month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push({
        date: new Date(year, month, day),
        isCurrentMonth: true,
        dayNumber: day,
      });
    }

    return days;
  }, [viewMonth]);

  const handlePrevMonth = () => {
    setViewMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setViewMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleSelectDay = (date: Date) => {
    setTempDate(date);
  };

  const handleConfirm = () => {
    onSelectDate(tempDate);
    onClose();
  };

  const handleApplyPreset = (date: Date) => {
    setTempDate(date);
    setViewMonth(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const handleJumpToToday = () => {
    setViewMonth(new Date(2026, 10, 1));
    setTempDate(new Date(2026, 10, 18));
  };

  const formattedSelected = tempDate.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>{title}</Text>
              <Text style={styles.headerSubtitle}>{formattedSelected}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel={tl('Close')}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* Quick Preset Chips */}
          <Text style={styles.sectionLabel}>{tl('Quick Shortcuts')}</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.presetsScroll}>
            {presets.map(p => {
              const isSelected = isSameDay(p.date, tempDate);
              return (
                <TouchableOpacity
                  key={p.label}
                  style={[styles.presetChip, isSelected && styles.presetChipActive]}
                  onPress={() => handleApplyPreset(p.date)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.presetChipText, isSelected && styles.presetChipTextActive]}>
                    {p.label} ({p.date.getDate()})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* Month Navigation */}
          <View style={styles.monthNavRow}>
            <Text style={styles.monthTitle}>
              {viewMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </Text>
            <View style={styles.arrowsRow}>
              <TouchableOpacity
                onPress={handleJumpToToday}
                style={styles.todayPill}
                accessibilityLabel={tl('Jump to today')}
              >
                <Text style={styles.todayPillText}>{tl('Today')}</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handlePrevMonth} style={styles.arrowBtn} accessibilityLabel={tl('Previous month')}>
                <Text style={styles.arrowText}>‹</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={handleNextMonth} style={styles.arrowBtn} accessibilityLabel={tl('Next month')}>
                <Text style={styles.arrowText}>›</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Weekday Row */}
          <View style={styles.weekdaysRow}>
            {WEEKDAYS.map(day => (
              <Text key={day} style={styles.weekdayText}>
                {day}
              </Text>
            ))}
          </View>

          {/* Days Grid */}
          <View style={styles.daysGrid}>
            {calendarDays.map((item, index) => {
              if (!item.isCurrentMonth) {
                return <View key={index} style={styles.dayCell} />;
              }

              const isSelected = isSameDay(item.date, tempDate);
              const isToday = isSameDay(item.date, new Date(2026, 10, 18));

              return (
                <TouchableOpacity
                  key={index}
                  style={[styles.dayCell, isSelected && styles.dayCellSelected]}
                  onPress={() => handleSelectDay(item.date)}
                  activeOpacity={0.7}
                >
                  <Text
                    style={[
                      styles.dayNumberText,
                      isSelected && styles.dayNumberTextSelected,
                      !isSelected && isToday && styles.dayNumberTextToday,
                    ]}
                  >
                    {item.dayNumber}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Action Row */}
          <View style={styles.actionRow}>
            <TouchableOpacity style={styles.cancelBtn} onPress={onClose} activeOpacity={0.8}>
              <Text style={styles.cancelBtnText}>{tl('Cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.confirmBtn} onPress={handleConfirm} activeOpacity={0.8}>
              <Text style={styles.confirmBtnText}>Set Date ({tempDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#1A2232', // Matches Option A deep slate card
    borderRadius: 22,
    padding: 22,
    maxWidth: 440,
    width: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 14,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 13,
    color: '#F5A623',
    fontWeight: '600',
    marginTop: 2,
  },
  closeBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  sectionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  presetsScroll: {
    marginBottom: 16,
  },
  presetChip: {
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    marginRight: 8,
  },
  presetChipActive: {
    backgroundColor: '#F5A623',
    borderColor: '#F5A623',
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#CBD5E1',
  },
  presetChipTextActive: {
    color: '#1A2232',
    fontWeight: '700',
  },
  monthNavRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  arrowsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  todayPill: {
    backgroundColor: 'rgba(245,166,35,0.15)',
    borderColor: '#F5A623',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  todayPillText: {
    color: '#F5A623',
    fontSize: 12,
    fontWeight: '700',
  },
  arrowBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowText: {
    fontSize: 18,
    color: '#CBD5E1',
    lineHeight: 20,
    fontWeight: '600',
  },
  weekdaysRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    paddingBottom: 6,
  },
  weekdayText: {
    width: 38,
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '600',
    color: '#7B8B9E',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 2,
  },
  dayCellSelected: {
    borderWidth: 2,
    borderColor: '#F5A623',
    backgroundColor: 'rgba(245, 166, 35, 0.15)',
  },
  dayNumberText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  dayNumberTextSelected: {
    color: '#F5A623',
    fontWeight: '700',
  },
  dayNumberTextToday: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
  },
  cancelBtnText: {
    color: '#CBD5E1',
    fontSize: 13,
    fontWeight: '600',
  },
  confirmBtn: {
    flex: 2,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F5A623',
    alignItems: 'center',
  },
  confirmBtnText: {
    color: '#1A2232',
    fontSize: 13,
    fontWeight: '700',
  },
});
