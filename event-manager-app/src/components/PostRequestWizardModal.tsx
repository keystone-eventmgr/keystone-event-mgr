/**
 * Screen P3: Post a Request (4-Step Wizard Modal)
 * Wireframe reference: Screen P3 (Page 5 of Brightbook wireframes)
 * "Post a request - Draft saved 2 min ago"
 * 4 Steps: 1. Details | 2. Schedule and budget | 3. Audience | 4. Review
 * Live matching providers counter: "Matching providers: 18 public, 3 saved"
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { formatINR } from '@/lib/admin';
import { useTranslation } from '@/lib/useTranslation';
import {
  PostRequestStep,
  PostRequestFormData,
  SEED_POST_REQUEST,
  REQUEST_CATEGORIES,
  calculateMatchingProviders,
  validateStep1,
  validateStep2,
  validateStep3,
} from '@/lib/post-request';

interface PostRequestWizardModalProps {
  visible: boolean;
  onClose: () => void;
  onPublish?: (requestData: PostRequestFormData) => void;
}

export function PostRequestWizardModal({
  visible,
  onClose,
  onPublish,
}: PostRequestWizardModalProps) {
  const { t, tl } = useTranslation();
  const [currentStep, setCurrentStep] = useState<PostRequestStep>(2); // Default to Step 2 as shown in wireframe
  const [form, setForm] = useState<PostRequestFormData>(SEED_POST_REQUEST);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isPublished, setIsPublished] = useState(false);

  if (!visible) return null;

  const matchingCounts = calculateMatchingProviders(
    form.category,
    form.location,
    form.budgetMax
  );

  const goToStep = (step: PostRequestStep) => {
    setErrors({});
    setCurrentStep(step);
  };

  const handleNext = () => {
    if (currentStep === 1) {
      const v = validateStep1(form);
      if (!v.isValid) {
        setErrors(v.errors);
        return;
      }
      setErrors({});
      goToStep(2);
    } else if (currentStep === 2) {
      const v = validateStep2(form);
      if (!v.isValid) {
        setErrors(v.errors);
        return;
      }
      setErrors({});
      goToStep(3);
    } else if (currentStep === 3) {
      const v = validateStep3(form);
      if (!v.isValid) {
        setErrors(v.errors);
        return;
      }
      setErrors({});
      goToStep(4);
    } else if (currentStep === 4) {
      setIsPublished(true);
      if (onPublish) onPublish(form);
    }
  };

  const toggleAudience = (type: 'savedPartners' | 'publicMarketplace' | 'inviteOnly') => {
    setForm((prev) => ({
      ...prev,
      audience: {
        ...prev.audience,
        [type]: !prev.audience[type],
      },
    }));
  };

  const handleClose = () => {
    setIsPublished(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalContainer}>
          {/* TOP HEADER */}
          <View style={styles.headerRow}>
            <View>
              <Text style={styles.headerTitle}>{t('wizard.postRequest')}</Text>
              <Text style={styles.draftSavedText}>{form.draftSavedTimeText}</Text>
            </View>

            <TouchableOpacity onPress={handleClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>

          {/* 4-STEP HORIZONTAL STEPPER */}
          <View style={styles.stepperRow}>
            {[
              { num: 1 as PostRequestStep, label: '1. Details' },
              { num: 2 as PostRequestStep, label: '2. Schedule and budget' },
              { num: 3 as PostRequestStep, label: '3. Audience' },
              { num: 4 as PostRequestStep, label: '4. Review' },
            ].map((step) => {
              const isActive = currentStep === step.num;
              const isPast = currentStep > step.num;
              return (
                <TouchableOpacity
                  key={step.num}
                  style={[
                    styles.stepBadge,
                    isActive && styles.stepBadgeActive,
                    isPast && styles.stepBadgePast,
                  ]}
                  onPress={() => (isPast ? goToStep(step.num) : null)}
                  disabled={!isPast}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.stepIconCircle,
                      isActive && styles.stepIconCircleActive,
                      isPast && styles.stepIconCirclePast,
                    ]}
                  >
                    <Text
                      style={[
                        styles.stepIconText,
                        (isActive || isPast) && styles.stepIconTextActive,
                      ]}
                    >
                      {isPast ? '✓' : step.num}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabelText,
                      isActive && styles.stepLabelTextActive,
                      isPast && styles.stepLabelTextPast,
                    ]}
                  >
                    {step.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* STEP CONTENT SCROLL */}
          <ScrollView style={styles.contentScroll} showsVerticalScrollIndicator={false}>
            {/* STEP 1: DETAILS */}
            {currentStep === 1 && (
              <View style={styles.stepForm}>
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('What do you need?')}</Text>
                  <TextInput
                    style={[styles.input, errors.title && styles.inputError]}
                    value={form.title}
                    onChangeText={(val) => setForm((p) => ({ ...p, title: val }))}
                    placeholder={tl('e.g. AV setup for an 80-guest client briefing')}
                  />
                  {errors.title && <Text style={styles.errorText}>{errors.title}</Text>}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Category')}</Text>
                  <View style={styles.chipsRow}>
                    {REQUEST_CATEGORIES.map((cat) => {
                      const isSel = form.category === cat;
                      return (
                        <TouchableOpacity
                          key={cat}
                          style={[styles.chip, isSel && styles.chipActive]}
                          onPress={() => setForm((p) => ({ ...p, category: cat }))}
                        >
                          <Text style={[styles.chipText, isSel && styles.chipTextActive]}>
                            {cat}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Notes for providers')}</Text>
                  <TextInput
                    style={styles.textArea}
                    value={form.notes}
                    onChangeText={(val) => setForm((p) => ({ ...p, notes: val }))}
                    placeholder={tl('Specific equipment, technician requirements, schedule constraints...')}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Attachments')}</Text>
                  <View style={styles.dropZone}>
                    <Text style={styles.dropZoneIcon}>📁</Text>
                    <Text style={styles.dropZoneText}>{tl('Drop venue plan or brief here')}</Text>
                    {form.attachments.map((f) => (
                      <View key={f.name} style={styles.filePill}>
                        <Text style={styles.filePillText}>📄 {f.name} ({f.size})</Text>
                      </View>
                    ))}
                  </View>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
                    <Text style={styles.primaryBtnText}>{tl('Continue to schedule and budget →')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 2: SCHEDULE AND BUDGET (WIREFRAME P3 FOCUS) */}
            {currentStep === 2 && (
              <View style={styles.stepForm}>
                <View style={styles.formTwoCols}>
                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.fieldLabel}>{tl('Date')}</Text>
                    <TextInput
                      style={[styles.input, errors.date && styles.inputError]}
                      value={form.dateDisplay}
                      onChangeText={(val) => setForm((p) => ({ ...p, dateDisplay: val }))}
                      placeholder={tl('Dec 4, 2026')}
                    />
                  </View>

                  <View style={[styles.formGroup, { flex: 1 }]}>
                    <Text style={styles.fieldLabel}>{tl('Time window')}</Text>
                    <TextInput
                      style={[styles.input, errors.time && styles.inputError]}
                      value={`${form.startTime} – ${form.endTime}`}
                      onChangeText={(val) => {
                        const parts = val.split('–');
                        if (parts.length === 2) {
                          setForm((p) => ({
                            ...p,
                            startTime: parts[0].trim(),
                            endTime: parts[1].trim(),
                          }));
                        }
                      }}
                      placeholder="13:00 – 17:00"
                    />
                  </View>
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Location')}</Text>
                  <TextInput
                    style={[styles.input, errors.location && styles.inputError]}
                    value={form.location}
                    onChangeText={(val) => setForm((p) => ({ ...p, location: val }))}
                    placeholder={tl('e.g. Bengaluru, Indiranagar')}
                  />
                  {errors.location && <Text style={styles.errorText}>{errors.location}</Text>}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Budget range')}</Text>
                  <View style={styles.formTwoCols}>
                    <View style={styles.budgetCol}>
                      <Text style={styles.budgetLabel}>{tl('Min')}</Text>
                      <TextInput
                        style={styles.input}
                        value={String(form.budgetMin)}
                        onChangeText={(val) =>
                          setForm((p) => ({
                            ...p,
                            budgetMin: parseInt(val.replace(/\D/g, ''), 10) || 0,
                          }))
                        }
                        keyboardType="numeric"
                      />
                    </View>
                    <Text style={styles.hyphen}>—</Text>
                    <View style={styles.budgetCol}>
                      <Text style={styles.budgetLabel}>{tl('Max')}</Text>
                      <TextInput
                        style={styles.input}
                        value={String(form.budgetMax)}
                        onChangeText={(val) =>
                          setForm((p) => ({
                            ...p,
                            budgetMax: parseInt(val.replace(/\D/g, ''), 10) || 0,
                          }))
                        }
                        keyboardType="numeric"
                      />
                    </View>
                  </View>
                  <Text style={styles.budgetPreviewText}>
                    {formatINR(form.budgetMin)} – {formatINR(form.budgetMax)}
                  </Text>
                  {errors.budget && <Text style={styles.errorText}>{errors.budget}</Text>}
                </View>

                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Closes')}</Text>
                  <TextInput
                    style={styles.input}
                    value={form.closesDate}
                    onChangeText={(val) => setForm((p) => ({ ...p, closesDate: val }))}
                    placeholder={tl('Nov 30, 2026')}
                  />
                  <Text style={styles.fieldHint}>
                    Providers are notified as soon as you post.
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.backBtn} onPress={() => goToStep(1)}>
                    <Text style={styles.backBtnText}>{tl('Back')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
                    <Text style={styles.primaryBtnText}>{tl('Continue to audience →')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 3: AUDIENCE */}
            {currentStep === 3 && (
              <View style={styles.stepForm}>
                <View style={styles.formGroup}>
                  <Text style={styles.fieldLabel}>{tl('Who can respond')}</Text>
                  <View style={styles.audienceCardsRow}>
                    <TouchableOpacity
                      style={[
                        styles.audienceCard,
                        form.audience.savedPartners && styles.audienceCardActive,
                      ]}
                      onPress={() => toggleAudience('savedPartners')}
                      activeOpacity={0.8}
                    >
                      <View style={styles.checkbox}>
                        {form.audience.savedPartners && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.audienceTitle}>{tl('Saved partners')}</Text>
                        <Text style={styles.audienceDesc}>
                          Preferred providers you have bookmarked
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.audienceCard,
                        form.audience.publicMarketplace && styles.audienceCardActive,
                      ]}
                      onPress={() => toggleAudience('publicMarketplace')}
                      activeOpacity={0.8}
                    >
                      <View style={styles.checkbox}>
                        {form.audience.publicMarketplace && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.audienceTitle}>{tl('Public marketplace')}</Text>
                        <Text style={styles.audienceDesc}>
                          All verified providers in this city and category
                        </Text>
                      </View>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.audienceCard,
                        form.audience.inviteOnly && styles.audienceCardActive,
                      ]}
                      onPress={() => toggleAudience('inviteOnly')}
                      activeOpacity={0.8}
                    >
                      <View style={styles.checkbox}>
                        {form.audience.inviteOnly && <Text style={styles.checkmark}>✓</Text>}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.audienceTitle}>{tl('Invite only')}</Text>
                        <Text style={styles.audienceDesc}>
                          Only providers you manually select by email or ID
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                  {errors.audience && <Text style={styles.errorText}>{errors.audience}</Text>}
                </View>

                {/* LIVE MATCHING PROVIDERS COUNTER (PDF RULE) */}
                <View style={styles.matchingProvidersCard}>
                  <View style={styles.matchingHeaderRow}>
                    <Text style={styles.matchingIcon}>🎯</Text>
                    <Text style={styles.matchingTitle}>
                      Matching providers: {matchingCounts.publicCount} public, {matchingCounts.savedCount} saved
                    </Text>
                  </View>
                  <Text style={styles.matchingSubtitle}>
                    A live count of matching providers helps the requester judge whether the budget and date are realistic.
                  </Text>
                </View>

                <View style={styles.actionRow}>
                  <TouchableOpacity style={styles.backBtn} onPress={() => goToStep(2)}>
                    <Text style={styles.backBtnText}>{tl('Back')}</Text>
                  </TouchableOpacity>

                  <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
                    <Text style={styles.primaryBtnText}>{tl('Continue to review →')}</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}

            {/* STEP 4: REVIEW & PUBLISH */}
            {currentStep === 4 && (
              <View style={styles.stepForm}>
                {isPublished ? (
                  <View style={styles.publishedSuccessBox}>
                    <Text style={styles.publishedSuccessTitle}>🎉 Request Published!</Text>
                    <Text style={styles.publishedSuccessText}>
                      Your request &quot;{form.title}&quot; has been sent to {matchingCounts.publicCount} public providers and {matchingCounts.savedCount} saved partners.
                    </Text>
                    <TouchableOpacity style={styles.primaryBtn} onPress={handleClose}>
                      <Text style={styles.primaryBtnText}>{tl('View in Requests Bulletin')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  <>
                    <View style={styles.summaryCard}>
                      <Text style={styles.summaryTitle}>{tl('Review your request brief')}</Text>

                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Service:')}</Text>
                        <Text style={styles.summaryVal}>{form.title}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Category:')}</Text>
                        <Text style={styles.summaryVal}>{form.category}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Date & Time:')}</Text>
                        <Text style={styles.summaryVal}>
                          {form.dateDisplay}, {form.startTime} – {form.endTime}
                        </Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Location:')}</Text>
                        <Text style={styles.summaryVal}>{form.location}</Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Budget:')}</Text>
                        <Text style={styles.summaryVal}>
                          {formatINR(form.budgetMin)} – {formatINR(form.budgetMax)}
                        </Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Audience:')}</Text>
                        <Text style={styles.summaryVal}>
                          {[
                            form.audience.savedPartners && 'Saved partners',
                            form.audience.publicMarketplace && 'Public marketplace',
                            form.audience.inviteOnly && 'Invite only',
                          ]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                      </View>
                      <View style={styles.summaryRow}>
                        <Text style={styles.summaryKey}>{tl('Matching Providers:')}</Text>
                        <Text style={styles.summaryValBold}>
                          {matchingCounts.publicCount} public, {matchingCounts.savedCount} saved
                        </Text>
                      </View>
                    </View>

                    <View style={styles.actionRow}>
                      <TouchableOpacity style={styles.backBtn} onPress={() => goToStep(3)}>
                        <Text style={styles.backBtnText}>{tl('Back')}</Text>
                      </TouchableOpacity>

                      <TouchableOpacity style={styles.primaryBtn} onPress={handleNext}>
                        <Text style={styles.primaryBtnText}>{tl('Publish request ✓')}</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}
              </View>
            )}
          </ScrollView>

          {/* PDF FOOTNOTE */}
          <View style={styles.footnoteBox}>
            <Text style={styles.footnoteText}>
              The four-step form keeps each screen short. A live count of matching providers helps the requester judge whether the budget and date are realistic.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalContainer: {
    width: '100%',
    maxWidth: 680,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    maxHeight: '90%',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
  },
  draftSavedText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontStyle: 'italic',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnText: {
    fontSize: 16,
    color: '#64748B',
    fontWeight: '700',
  },
  stepperRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    marginBottom: 20,
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  stepBadgeActive: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  stepBadgePast: {
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  stepIconCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepIconCircleActive: {
    backgroundColor: '#0284C7',
  },
  stepIconCirclePast: {
    backgroundColor: '#10B981',
  },
  stepIconText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
  },
  stepIconTextActive: {
    color: '#FFFFFF',
  },
  stepLabelText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
  },
  stepLabelTextActive: {
    color: '#0369A1',
    fontWeight: '700',
  },
  stepLabelTextPast: {
    color: '#334155',
  },
  contentScroll: {
    maxHeight: 460,
  },
  stepForm: {
    gap: 16,
    paddingVertical: 8,
  },
  formGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#EF4444',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  fieldHint: {
    fontSize: 12,
    color: '#64748B',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0284C7',
  },
  chipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  chipTextActive: {
    color: '#0369A1',
    fontWeight: '700',
  },
  textArea: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    color: '#0F172A',
    minHeight: 70,
  },
  dropZone: {
    borderWidth: 2,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    gap: 6,
  },
  dropZoneIcon: {
    fontSize: 24,
  },
  dropZoneText: {
    fontSize: 13,
    color: '#64748B',
  },
  filePill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 6,
    paddingVertical: 4,
    paddingHorizontal: 10,
    marginTop: 4,
  },
  filePillText: {
    fontSize: 12,
    color: '#0F172A',
    fontWeight: '600',
  },
  formTwoCols: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  budgetCol: {
    flex: 1,
    gap: 4,
  },
  budgetLabel: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  hyphen: {
    fontSize: 16,
    color: '#94A3B8',
    marginTop: 18,
  },
  budgetPreviewText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284C7',
    marginTop: 2,
  },
  audienceCardsRow: {
    gap: 8,
  },
  audienceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  audienceCardActive: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    fontSize: 12,
    color: '#0284C7',
    fontWeight: '800',
  },
  audienceTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  audienceDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  matchingProvidersCard: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 10,
    padding: 14,
    gap: 4,
  },
  matchingHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  matchingIcon: {
    fontSize: 18,
  },
  matchingTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#166534',
  },
  matchingSubtitle: {
    fontSize: 12,
    color: '#15803D',
    lineHeight: 16,
  },
  summaryCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    gap: 8,
  },
  summaryTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryKey: {
    fontSize: 13,
    color: '#64748B',
    flex: 1,
  },
  summaryVal: {
    fontSize: 13,
    color: '#1E293B',
    fontWeight: '500',
    flex: 2,
    textAlign: 'right',
  },
  summaryValBold: {
    fontSize: 13,
    color: '#0284C7',
    fontWeight: '700',
    flex: 2,
    textAlign: 'right',
  },
  publishedSuccessBox: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#86EFAC',
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  publishedSuccessTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#166534',
  },
  publishedSuccessText: {
    fontSize: 14,
    color: '#15803D',
    textAlign: 'center',
    lineHeight: 20,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 12,
  },
  backBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  backBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  primaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#0284C7',
  },
  primaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 10,
    marginTop: 12,
  },
  footnoteText: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
    fontStyle: 'italic',
  },
});
