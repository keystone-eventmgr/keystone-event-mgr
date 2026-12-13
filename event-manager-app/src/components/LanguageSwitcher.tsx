/**
 * Reusable Language Switcher Pill + Modal for English + 18 Indian Languages.
 */
import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useTranslation } from '@/lib/useTranslation';
import type { LanguageCode } from '@/lib/i18n';

interface LanguageSwitcherProps {
  compact?: boolean;
}

export function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { language, meta, languages, changeLanguage, t } = useTranslation();
  const [visible, setVisible] = useState(false);

  const handleSelect = async (code: LanguageCode) => {
    await changeLanguage(code);
    setVisible(false);
  };

  return (
    <>
      <TouchableOpacity
        style={[styles.triggerBtn, compact && styles.triggerBtnCompact]}
        onPress={() => setVisible(true)}
        activeOpacity={0.75}
        accessibilityLabel={t('common.selectLanguage')}
      >
        <Text style={styles.triggerText}>
          🌐 {compact ? meta.code.toUpperCase() : meta.nativeName}
        </Text>
      </TouchableOpacity>

      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={() => setVisible(false)}
      >
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  🌐 {t('common.selectLanguage')}
                </Text>
                <Text style={styles.modalSub}>
                  English + 18 Indian Languages
                </Text>
              </View>
              <TouchableOpacity
                style={styles.closeBtn}
                onPress={() => setVisible(false)}
              >
                <Text style={styles.closeBtnText}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              style={styles.listScroll}
              contentContainerStyle={styles.grid}
              showsVerticalScrollIndicator={false}
            >
              {languages.map((lang) => {
                const active = lang.code === language;
                return (
                  <TouchableOpacity
                    key={lang.code}
                    style={[styles.langItem, active && styles.langItemActive]}
                    onPress={() => handleSelect(lang.code)}
                    activeOpacity={0.75}
                  >
                    <Text
                      style={[
                        styles.langNative,
                        active && styles.langTextActive,
                      ]}
                    >
                      {lang.nativeName}
                    </Text>
                    <Text
                      style={[
                        styles.langEnglish,
                        active && styles.langSubActive,
                      ]}
                    >
                      {lang.name} ({lang.code})
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  triggerBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  triggerBtnCompact: {
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  triggerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 520,
    maxHeight: '82%',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
  },
  listScroll: {
    flexGrow: 0,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 8,
  },
  langItem: {
    width: '48%',
    minWidth: 135,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
  },
  langItemActive: {
    borderColor: '#F5A623',
    backgroundColor: '#FEF3C7',
  },
  langNative: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  langEnglish: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  langTextActive: {
    color: '#92400E',
  },
  langSubActive: {
    color: '#B45309',
  },
});
