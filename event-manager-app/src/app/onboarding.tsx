/**
 * Screen P10: Partner Onboarding Wizard (5 Steps)
 * Wireframe reference: Screen P10 (Page 12 of Brightbook wireframes)
 * "Brightbook - Setup takes about 5 minutes"
 * 1. Account | 2. Business profile | 3. Services | 4. Team | 5. Payments
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Image,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import {
  OnboardingStepNumber,
  OnboardingState,
  INITIAL_ONBOARDING_STATE,
  INDUSTRY_OPTIONS,
  SERVICE_AREAS,
  validateGSTIN,
  validateIFSC,
  validateEmail,
  validatePhone,
  shouldShowProvideRequestToggle,
  getDefaultLandingMode,
  canSkipStep,
} from '@/lib/onboarding';

const STEP_LABELS: Record<OnboardingStepNumber, string> = {
  1: '1. Account',
  2: '2. Business profile',
  3: '3. Services',
  4: '4. Team',
  5: '5. Payments',
};

export default function OnboardingScreen() {
  const { isMobile, isTablet } = useResponsive();
  const { t } = useTranslation();
  const [state, setState] = useState<OnboardingState>(INITIAL_ONBOARDING_STATE);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [isSuccessModalVisible, setIsSuccessModalVisible] = useState(false);

  // Quick invite form in Step 4
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'admin' | 'member' | 'finance' | 'operations'>('operations');

  const currentStep = state.currentStep;

  const goToStep = (step: OnboardingStepNumber) => {
    setFormErrors({});
    setState((prev) => ({ ...prev, currentStep: step }));
  };

  const handleNext = () => {
    const errors: Record<string, string> = {};

    if (currentStep === 1) {
      if (!state.account.fullName.trim()) errors.fullName = 'Full name is required';
      if (!validateEmail(state.account.email)) errors.email = 'Valid work email is required';
      if (!validatePhone(state.account.phone)) errors.phone = 'Valid 10-digit mobile number is required';

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
      setFormErrors({});
      goToStep(2);
    } else if (currentStep === 2) {
      // Step 2 validation (Wireframe Screen P10)
      if (!state.businessProfile.businessName.trim()) errors.businessName = 'Business name is required';
      if (!state.businessProfile.industry.trim()) errors.industry = 'Industry is required';
      if (!state.businessProfile.serviceArea.trim()) errors.serviceArea = 'Service area is required';
      if (!state.businessProfile.offerServices && !state.businessProfile.postRequests) {
        errors.usageIntent = 'Select at least one: Offer services or Post requests';
      }
      if (state.businessProfile.gstin && !validateGSTIN(state.businessProfile.gstin)) {
        errors.gstin = 'Invalid GSTIN format (e.g. 29ABCDE1234F1Z5)';
      }

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
      setFormErrors({});
      goToStep(3);
    } else if (currentStep === 3) {
      if (!state.initialService.name.trim()) errors.serviceName = 'Service title is required';
      if (state.initialService.startingPrice <= 0) errors.startingPrice = 'Starting price must be > ₹0';

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
      setFormErrors({});
      goToStep(4);
    } else if (currentStep === 4) {
      setFormErrors({});
      goToStep(5);
    } else if (currentStep === 5) {
      if (!state.paymentSetup.accountHolder.trim()) errors.accountHolder = 'Account holder is required';
      if (state.paymentSetup.accountNumber.length < 8) errors.accountNumber = 'Valid account number required';
      if (!validateIFSC(state.paymentSetup.ifsc) || !state.paymentSetup.ifsc.trim()) {
        errors.ifsc = 'Valid 11-char IFSC code required';
      }

      if (Object.keys(errors).length > 0) {
        setFormErrors(errors);
        return;
      }
      setFormErrors({});
      completeOnboarding();
    }
  };

  const handleSkip = () => {
    if (canSkipStep(currentStep)) {
      setState((prev) => ({
        ...prev,
        skippedSteps: [...new Set([...prev.skippedSteps, currentStep])],
      }));
      if (currentStep < 5) {
        goToStep((currentStep + 1) as OnboardingStepNumber);
      } else {
        completeOnboarding();
      }
    }
  };

  const completeOnboarding = () => {
    setState((prev) => ({ ...prev, isCompleted: true }));
    setIsSuccessModalVisible(true);
  };

  const navigateToDashboard = () => {
    router.replace('/(auth)/dashboard' as any);
  };

  const toggleUsageOption = (option: 'offer' | 'post') => {
    setState((prev) => {
      const nextOffer = option === 'offer' ? !prev.businessProfile.offerServices : prev.businessProfile.offerServices;
      const nextPost = option === 'post' ? !prev.businessProfile.postRequests : prev.businessProfile.postRequests;
      return {
        ...prev,
        businessProfile: {
          ...prev.businessProfile,
          offerServices: nextOffer,
          postRequests: nextPost,
        },
      };
    });
  };

  const addInvite = () => {
    if (!validateEmail(inviteEmail)) {
      setFormErrors({ inviteEmail: 'Enter a valid colleague email' });
      return;
    }
    setState((prev) => ({
      ...prev,
      teamInvites: [
        ...prev.teamInvites,
        {
          id: `inv-${Date.now()}`,
          email: inviteEmail.trim(),
          role: inviteRole,
        },
      ],
    }));
    setInviteEmail('');
    setFormErrors({});
  };

  const removeInvite = (id: string) => {
    setState((prev) => ({
      ...prev,
      teamInvites: prev.teamInvites.filter((inv) => inv.id !== id),
    }));
  };

  const bothSelected = shouldShowProvideRequestToggle(
    state.businessProfile.offerServices,
    state.businessProfile.postRequests
  );
  const defaultMode = getDefaultLandingMode(
    state.businessProfile.offerServices,
    state.businessProfile.postRequests
  );

  return (
    <View style={styles.screenContainer}>
      <Stack.Screen options={{ headerShown: false }} />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile ? styles.scrollMobile : isTablet ? styles.scrollTablet : styles.scrollDesktop,
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* BRAND HEADER */}
        <View style={styles.brandHeader}>
          <TouchableOpacity onPress={() => router.push('/login')} activeOpacity={0.8}>
            <Text style={styles.brandLogo}>Brightbook</Text>
          </TouchableOpacity>
          <Text style={styles.brandSubtitle}>Setup takes about 5 minutes</Text>
        </View>

        {/* 5-STEP HORIZONTAL STEPPER */}
        <View style={styles.stepperContainer}>
          {(isMobile ? ([currentStep] as OnboardingStepNumber[]) : ([1, 2, 3, 4, 5] as OnboardingStepNumber[])).map(
            (stepNum) => {
              const isActive = currentStep === stepNum;
              const isPast = currentStep > stepNum;
              const isSkipped = state.skippedSteps.includes(stepNum);

              return (
                <TouchableOpacity
                  key={stepNum}
                  style={[
                    styles.stepBadge,
                    isActive && styles.stepBadgeActive,
                    isPast && styles.stepBadgePast,
                  ]}
                  onPress={() => (isPast ? goToStep(stepNum) : null)}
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
                        isActive && styles.stepIconTextActive,
                        isPast && styles.stepIconTextPast,
                      ]}
                    >
                      {isPast ? '✓' : stepNum}
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.stepLabelText,
                      isActive && styles.stepLabelTextActive,
                      isPast && styles.stepLabelTextPast,
                    ]}
                  >
                    {isMobile ? `Step ${currentStep} of 5: ${STEP_LABELS[currentStep]}` : STEP_LABELS[stepNum]}
                    {isSkipped && ' (Skipped)'}
                  </Text>
                </TouchableOpacity>
              );
            }
          )}
        </View>

        {/* MAIN CARD CONTAINER */}
        <View style={styles.card}>
          {/* STEP 1: ACCOUNT */}
          {currentStep === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Create your account</Text>
              <Text style={styles.stepDescription}>
                Provide your personal work details to manage your Brightbook account.
              </Text>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Full name</Text>
                <TextInput
                  style={[styles.input, formErrors.fullName && styles.inputError]}
                  value={state.account.fullName}
                  onChangeText={(val) =>
                    setState((p) => ({ ...p, account: { ...p.account, fullName: val } }))
                  }
                  placeholder="e.g. Jane Doe"
                />
                {formErrors.fullName && <Text style={styles.errorText}>{formErrors.fullName}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Work email</Text>
                <TextInput
                  style={[styles.input, formErrors.email && styles.inputError]}
                  value={state.account.email}
                  onChangeText={(val) =>
                    setState((p) => ({ ...p, account: { ...p.account, email: val } }))
                  }
                  placeholder="name@company.com"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />
                {formErrors.email && <Text style={styles.errorText}>{formErrors.email}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Mobile phone number</Text>
                <TextInput
                  style={[styles.input, formErrors.phone && styles.inputError]}
                  value={state.account.phone}
                  onChangeText={(val) =>
                    setState((p) => ({ ...p, account: { ...p.account, phone: val } }))
                  }
                  placeholder="+91 98765 43210"
                  keyboardType="phone-pad"
                />
                {formErrors.phone && <Text style={styles.errorText}>{formErrors.phone}</Text>}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Your job title / role</Text>
                <TextInput
                  style={styles.input}
                  value={state.account.jobTitle}
                  onChangeText={(val) =>
                    setState((p) => ({ ...p, account: { ...p.account, jobTitle: val } }))
                  }
                  placeholder="e.g. Managing Director"
                />
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Continue to business profile →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* STEP 2: BUSINESS PROFILE (WIREFRAME SCREEN P10) */}
          {currentStep === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Tell us about your business</Text>
              <Text style={styles.stepDescription}>
                This appears on your public profile. You can change it later.
              </Text>

              {/* Business Name */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Business name</Text>
                <TextInput
                  style={[styles.input, formErrors.businessName && styles.inputError]}
                  value={state.businessProfile.businessName}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      businessProfile: { ...p.businessProfile, businessName: val },
                    }))
                  }
                  placeholder="e.g. Northwind Events"
                />
                {formErrors.businessName && (
                  <Text style={styles.errorText}>{formErrors.businessName}</Text>
                )}
              </View>

              {/* Industry */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Industry</Text>
                <View style={styles.chipsWrap}>
                  {INDUSTRY_OPTIONS.map((ind) => {
                    const isSelected = state.businessProfile.industry === ind;
                    return (
                      <TouchableOpacity
                        key={ind}
                        style={[styles.choiceChip, isSelected && styles.choiceChipSelected]}
                        onPress={() =>
                          setState((p) => ({
                            ...p,
                            businessProfile: { ...p.businessProfile, industry: ind },
                          }))
                        }
                      >
                        <Text
                          style={[styles.choiceChipText, isSelected && styles.choiceChipTextSelected]}
                        >
                          {ind}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {formErrors.industry && <Text style={styles.errorText}>{formErrors.industry}</Text>}
              </View>

              {/* Service Area */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Service area</Text>
                <View style={styles.chipsWrap}>
                  {SERVICE_AREAS.map((city) => {
                    const isSelected = state.businessProfile.serviceArea === city;
                    return (
                      <TouchableOpacity
                        key={city}
                        style={[styles.choiceChip, isSelected && styles.choiceChipSelected]}
                        onPress={() =>
                          setState((p) => ({
                            ...p,
                            businessProfile: { ...p.businessProfile, serviceArea: city },
                          }))
                        }
                      >
                        <Text
                          style={[styles.choiceChipText, isSelected && styles.choiceChipTextSelected]}
                        >
                          📍 {city}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                {formErrors.serviceArea && (
                  <Text style={styles.errorText}>{formErrors.serviceArea}</Text>
                )}
              </View>

              {/* How will you use Brightbook? */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>How will you use Brightbook?</Text>
                <View style={styles.intentCardsRow}>
                  <TouchableOpacity
                    style={[
                      styles.intentCard,
                      state.businessProfile.offerServices && styles.intentCardSelected,
                    ]}
                    onPress={() => toggleUsageOption('offer')}
                    activeOpacity={0.8}
                  >
                    <View style={styles.intentCheckbox}>
                      {state.businessProfile.offerServices && (
                        <Text style={styles.checkboxCheckmark}>✓</Text>
                      )}
                    </View>
                    <View style={styles.intentCardTextWrap}>
                      <Text style={styles.intentCardTitle}>Offer services</Text>
                      <Text style={styles.intentCardDesc}>
                        We provide event equipment, personnel, or venues to clients.
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.intentCard,
                      state.businessProfile.postRequests && styles.intentCardSelected,
                    ]}
                    onPress={() => toggleUsageOption('post')}
                    activeOpacity={0.8}
                  >
                    <View style={styles.intentCheckbox}>
                      {state.businessProfile.postRequests && (
                        <Text style={styles.checkboxCheckmark}>✓</Text>
                      )}
                    </View>
                    <View style={styles.intentCardTextWrap}>
                      <Text style={styles.intentCardTitle}>Post requests</Text>
                      <Text style={styles.intentCardDesc}>
                        We organise corporate events and hire verified providers.
                      </Text>
                    </View>
                  </TouchableOpacity>
                </View>
                {formErrors.usageIntent && (
                  <Text style={styles.errorText}>{formErrors.usageIntent}</Text>
                )}

                {bothSelected ? (
                  <View style={styles.intentNotice}>
                    <Text style={styles.intentNoticeText}>
                      ✓ Both selected: The Provide / Request toggle will be enabled on your dashboard.
                    </Text>
                  </View>
                ) : (
                  <View style={styles.intentNoticeInactive}>
                    <Text style={styles.intentNoticeTextInactive}>
                      ℹ Only {state.businessProfile.offerServices ? 'Provide' : 'Request'} mode active. Select both if you offer services and also book partners.
                    </Text>
                  </View>
                )}
              </View>

              {/* GSTIN (Optional) */}
              <View style={styles.fieldGroup}>
                <View style={styles.labelWithOptional}>
                  <Text style={styles.fieldLabel}>GSTIN</Text>
                  <Text style={styles.optionalBadge}>(optional now, needed for invoices)</Text>
                </View>
                <TextInput
                  style={[styles.input, formErrors.gstin && styles.inputError]}
                  value={state.businessProfile.gstin}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      businessProfile: { ...p.businessProfile, gstin: val.toUpperCase() },
                    }))
                  }
                  placeholder="29ABCDE1234F1Z5 (sample)"
                  autoCapitalize="characters"
                />
                {formErrors.gstin && <Text style={styles.errorText}>{formErrors.gstin}</Text>}
                <Text style={styles.inputHelper}>
                  Valid 15-character GST registration number for tax compliant B2B invoices.
                </Text>
              </View>

              {/* Logo */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Logo</Text>
                <View style={styles.logoUploadRow}>
                  <Image
                    source={{
                      uri:
                        state.businessProfile.logoUrl ||
                        'https://images.unsplash.com/photo-1511578314322-379afb476865?w=150',
                    }}
                    style={styles.logoPreview}
                  />
                  <View style={styles.logoControls}>
                    <TouchableOpacity
                      style={styles.secondaryButton}
                      onPress={() => {
                        setState((p) => ({
                          ...p,
                          businessProfile: {
                            ...p.businessProfile,
                            logoUrl:
                              'https://images.unsplash.com/photo-1511578314322-379afb476865?w=150',
                          },
                        }));
                      }}
                    >
                      <Text style={styles.secondaryButtonText}>Upload logo (optional)</Text>
                    </TouchableOpacity>
                    <Text style={styles.logoFormatHelper}>PNG, JPG or SVG up to 2MB</Text>
                  </View>
                </View>
              </View>

              {/* Action Buttons */}
              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => goToStep(1)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Continue to services</Text>
                </TouchableOpacity>
              </View>

              {/* PDF Footnote / Rule */}
              <View style={styles.footnoteBox}>
                <Text style={styles.footnoteText}>
                  Choosing &quot;Offer services&quot;, &quot;Post requests&quot;, or both decides which sections appear first, and the Provide / Request toggle appears only if both are chosen. Steps 3 to 5 can each be skipped and finished later from the dashboard.
                </Text>
              </View>
            </View>
          )}

          {/* STEP 3: SERVICES */}
          {currentStep === 3 && (
            <View style={styles.stepContent}>
              <View style={styles.stepHeaderRow}>
                <View>
                  <Text style={styles.stepTitle}>Setup your catalog services</Text>
                  <Text style={styles.stepDescription}>
                    Add your first service listing. You can expand and adjust calendar slots later.
                  </Text>
                </View>
                <TouchableOpacity style={styles.skipButtonTop} onPress={handleSkip}>
                  <Text style={styles.skipButtonText}>Skip for now</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Primary service title</Text>
                <TextInput
                  style={[styles.input, formErrors.serviceName && styles.inputError]}
                  value={state.initialService.name}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      initialService: { ...p.initialService, name: val },
                    }))
                  }
                  placeholder="e.g. AV setup and technician"
                />
                {formErrors.serviceName && (
                  <Text style={styles.errorText}>{formErrors.serviceName}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Starting base price (INR)</Text>
                <TextInput
                  style={[styles.input, formErrors.startingPrice && styles.inputError]}
                  value={String(state.initialService.startingPrice)}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      initialService: {
                        ...p.initialService,
                        startingPrice: parseInt(val.replace(/\D/g, ''), 10) || 0,
                      },
                    }))
                  }
                  placeholder="35000"
                  keyboardType="numeric"
                />
                {formErrors.startingPrice && (
                  <Text style={styles.errorText}>{formErrors.startingPrice}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Booking mode</Text>
                <View style={styles.intentCardsRow}>
                  <TouchableOpacity
                    style={[
                      styles.intentCard,
                      state.initialService.bookingMode === 'quote_first' && styles.intentCardSelected,
                    ]}
                    onPress={() =>
                      setState((p) => ({
                        ...p,
                        initialService: { ...p.initialService, bookingMode: 'quote_first' },
                      }))
                    }
                  >
                    <Text style={styles.intentCardTitle}>Quote first</Text>
                    <Text style={styles.intentCardDesc}>
                      Requesters send event requirements for quotation and confirmation.
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[
                      styles.intentCard,
                      state.initialService.bookingMode === 'instant_book' && styles.intentCardSelected,
                    ]}
                    onPress={() =>
                      setState((p) => ({
                        ...p,
                        initialService: { ...p.initialService, bookingMode: 'instant_book' },
                      }))
                    }
                  >
                    <Text style={styles.intentCardTitle}>Instant book</Text>
                    <Text style={styles.intentCardDesc}>
                      Requesters can directly book unreserved calendar slots.
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Minimum lead time</Text>
                <TextInput
                  style={styles.input}
                  value={`At least ${state.initialService.leadTimeDays} days`}
                  editable={false}
                />
                <Text style={styles.inputHelper}>
                  Prevents bookings made less than 3 days before event start.
                </Text>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => goToStep(2)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Continue to team →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* STEP 4: TEAM */}
          {currentStep === 4 && (
            <View style={styles.stepContent}>
              <View style={styles.stepHeaderRow}>
                <View>
                  <Text style={styles.stepTitle}>Invite your team members</Text>
                  <Text style={styles.stepDescription}>
                    Add colleagues who will manage calendars, respond to quotes, or review invoices.
                  </Text>
                </View>
                <TouchableOpacity style={styles.skipButtonTop} onPress={handleSkip}>
                  <Text style={styles.skipButtonText}>Skip for now</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.inviteInputRow}>
                <TextInput
                  style={[styles.input, { flex: 2 }, formErrors.inviteEmail && styles.inputError]}
                  value={inviteEmail}
                  onChangeText={setInviteEmail}
                  placeholder="colleague@northwindevents.in"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />

                <View style={styles.roleSelectWrap}>
                  {(['operations', 'finance', 'member', 'admin'] as const).map((r) => (
                    <TouchableOpacity
                      key={r}
                      style={[styles.roleChip, inviteRole === r && styles.roleChipActive]}
                      onPress={() => setInviteRole(r)}
                    >
                      <Text style={[styles.roleChipText, inviteRole === r && styles.roleChipTextActive]}>
                        {r.charAt(0).toUpperCase() + r.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TouchableOpacity style={styles.secondaryButton} onPress={addInvite}>
                  <Text style={styles.secondaryButtonText}>+ Add</Text>
                </TouchableOpacity>
              </View>
              {formErrors.inviteEmail && (
                <Text style={styles.errorText}>{formErrors.inviteEmail}</Text>
              )}

              {/* Invited list */}
              <View style={styles.teamList}>
                <Text style={styles.fieldLabel}>Pending Invites ({state.teamInvites.length})</Text>
                {state.teamInvites.map((inv) => (
                  <View key={inv.id} style={styles.teamInviteRow}>
                    <View>
                      <Text style={styles.teamInviteEmail}>{inv.email}</Text>
                      <Text style={styles.teamInviteRole}>Role: {inv.role.toUpperCase()}</Text>
                    </View>
                    <TouchableOpacity onPress={() => removeInvite(inv.id)}>
                      <Text style={styles.removeText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => goToStep(3)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Continue to payments →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* STEP 5: PAYMENTS */}
          {currentStep === 5 && (
            <View style={styles.stepContent}>
              <View style={styles.stepHeaderRow}>
                <View>
                  <Text style={styles.stepTitle}>Payout and banking setup</Text>
                  <Text style={styles.stepDescription}>
                    Enter your business bank account to receive client milestone deposits and payouts.
                  </Text>
                </View>
                <TouchableOpacity style={styles.skipButtonTop} onPress={handleSkip}>
                  <Text style={styles.skipButtonText}>Skip for now</Text>
                </TouchableOpacity>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Account holder name</Text>
                <TextInput
                  style={[styles.input, formErrors.accountHolder && styles.inputError]}
                  value={state.paymentSetup.accountHolder}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      paymentSetup: { ...p.paymentSetup, accountHolder: val },
                    }))
                  }
                  placeholder="e.g. Northwind Events LLP"
                />
                {formErrors.accountHolder && (
                  <Text style={styles.errorText}>{formErrors.accountHolder}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Bank name</Text>
                <TextInput
                  style={styles.input}
                  value={state.paymentSetup.bankName}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      paymentSetup: { ...p.paymentSetup, bankName: val },
                    }))
                  }
                  placeholder="e.g. HDFC Bank"
                />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Account number</Text>
                <TextInput
                  style={[styles.input, formErrors.accountNumber && styles.inputError]}
                  value={state.paymentSetup.accountNumber}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      paymentSetup: { ...p.paymentSetup, accountNumber: val },
                    }))
                  }
                  placeholder="50200012345678"
                  keyboardType="numeric"
                />
                {formErrors.accountNumber && (
                  <Text style={styles.errorText}>{formErrors.accountNumber}</Text>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>IFSC Code</Text>
                <TextInput
                  style={[styles.input, formErrors.ifsc && styles.inputError]}
                  value={state.paymentSetup.ifsc}
                  onChangeText={(val) =>
                    setState((p) => ({
                      ...p,
                      paymentSetup: { ...p.paymentSetup, ifsc: val.toUpperCase() },
                    }))
                  }
                  placeholder="HDFC0001234"
                  autoCapitalize="characters"
                />
                {formErrors.ifsc && <Text style={styles.errorText}>{formErrors.ifsc}</Text>}
              </View>

              {/* Settlement terms note */}
              <View style={styles.payoutNotice}>
                <Text style={styles.payoutNoticeTitle}>Settlement & Fees</Text>
                <Text style={styles.payoutNoticeBody}>
                  • Direct bank payouts settled weekly on Wednesdays.{'\n'}
                  • Standard marketplace fee of 3% is deducted on successful booking completions.
                </Text>
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={styles.backButton}
                  onPress={() => goToStep(4)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.backButtonText}>Back</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={handleNext}
                  activeOpacity={0.8}
                >
                  <Text style={styles.primaryButtonText}>Complete onboarding ✓</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>

        {/* COMPLETION MODAL / STATE */}
        {isSuccessModalVisible && (
          <View style={styles.successCard}>
            <View style={styles.successIconCircle}>
              <Text style={styles.successIconText}>🎉</Text>
            </View>
            <Text style={styles.successTitle}>Welcome to Brightbook!</Text>
            <Text style={styles.successSubtitle}>
              {state.businessProfile.businessName} is all set up.
            </Text>

            <View style={styles.successSummaryBox}>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Service Area: </Text>
                {state.businessProfile.serviceArea}
              </Text>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Industry: </Text>
                {state.businessProfile.industry}
              </Text>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryKey}>Orientation: </Text>
                {bothSelected
                  ? 'Both (Offer Services & Post Requests) - Switcher Active'
                  : defaultMode === 'provide'
                  ? 'Offer Services (Provider)'
                  : 'Post Requests (Requester)'}
              </Text>
              <Text style={styles.summaryRow}>
                <Text style={styles.summaryKey}>GSTIN: </Text>
                {state.businessProfile.gstin || 'Pending'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.enterDashboardBtn}
              onPress={navigateToDashboard}
              activeOpacity={0.8}
            >
              <Text style={styles.enterDashboardBtnText}>Go to Dashboard →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* FLOATING DEVICE EMULATION SWITCHER */}
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingVertical: 32,
    alignItems: 'center',
  },
  scrollDesktop: {
    paddingHorizontal: 40,
  },
  scrollTablet: {
    paddingHorizontal: 24,
  },
  scrollMobile: {
    paddingHorizontal: 16,
    paddingVertical: 20,
  },
  brandHeader: {
    alignItems: 'center',
    marginBottom: 28,
  },
  brandLogo: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    fontWeight: '500',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 24,
    maxWidth: 720,
    width: '100%',
  },
  stepBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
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
    width: 22,
    height: 22,
    borderRadius: 11,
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
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  stepIconTextActive: {
    color: '#FFFFFF',
  },
  stepIconTextPast: {
    color: '#FFFFFF',
  },
  stepLabelText: {
    fontSize: 13,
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
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    width: '100%',
    maxWidth: 720,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
    elevation: 3,
  },
  stepContent: {
    gap: 20,
  },
  stepHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  stepTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  stepDescription: {
    fontSize: 14,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 20,
  },
  skipButtonTop: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  skipButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  fieldGroup: {
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#334155',
  },
  labelWithOptional: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  optionalBadge: {
    fontSize: 12,
    color: '#64748B',
    fontStyle: 'italic',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    color: '#0F172A',
  },
  inputError: {
    borderColor: '#EF4444',
    backgroundColor: '#FEF2F2',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '500',
  },
  inputHelper: {
    fontSize: 12,
    color: '#64748B',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choiceChip: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  choiceChipSelected: {
    backgroundColor: '#E0F2FE',
    borderColor: '#0284C7',
  },
  choiceChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#334155',
  },
  choiceChipTextSelected: {
    color: '#0369A1',
    fontWeight: '700',
  },
  intentCardsRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  intentCard: {
    flex: 1,
    minWidth: 240,
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
    gap: 12,
  },
  intentCardSelected: {
    borderColor: '#0284C7',
    backgroundColor: '#F0F9FF',
  },
  intentCheckbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginTop: 2,
  },
  checkboxCheckmark: {
    color: '#0284C7',
    fontWeight: '800',
    fontSize: 14,
  },
  intentCardTextWrap: {
    flex: 1,
  },
  intentCardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  intentCardDesc: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 16,
  },
  intentNotice: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 8,
    padding: 10,
  },
  intentNoticeText: {
    fontSize: 12,
    color: '#065F46',
    fontWeight: '600',
  },
  intentNoticeInactive: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    padding: 10,
  },
  intentNoticeTextInactive: {
    fontSize: 12,
    color: '#64748B',
  },
  logoUploadRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  logoPreview: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  logoControls: {
    gap: 6,
  },
  logoFormatHelper: {
    fontSize: 11,
    color: '#94A3B8',
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
  },
  backButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#475569',
  },
  primaryButton: {
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    backgroundColor: '#0284C7',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  secondaryButton: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  secondaryButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  footnoteBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#0284C7',
    padding: 12,
    marginTop: 8,
  },
  footnoteText: {
    fontSize: 12,
    color: '#475569',
    lineHeight: 18,
    fontStyle: 'italic',
  },
  inviteInputRow: {
    flexDirection: 'row',
    gap: 8,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  roleSelectWrap: {
    flexDirection: 'row',
    gap: 4,
  },
  roleChip: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  roleChipActive: {
    backgroundColor: '#0284C7',
  },
  roleChipText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
  roleChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  teamList: {
    marginTop: 12,
    gap: 8,
  },
  teamInviteRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  teamInviteEmail: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  teamInviteRole: {
    fontSize: 12,
    color: '#64748B',
  },
  removeText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  payoutNotice: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 8,
    padding: 14,
  },
  payoutNoticeTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  payoutNoticeBody: {
    fontSize: 12,
    color: '#15803D',
    lineHeight: 18,
  },
  successCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    width: '100%',
    maxWidth: 720,
    marginTop: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#10B981',
    shadowColor: '#10B981',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 16,
    elevation: 4,
  },
  successIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successIconText: {
    fontSize: 28,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: '#065F46',
  },
  successSubtitle: {
    fontSize: 15,
    color: '#047857',
    marginTop: 4,
    marginBottom: 20,
  },
  successSummaryBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
    marginBottom: 24,
  },
  summaryRow: {
    fontSize: 13,
    color: '#334155',
  },
  summaryKey: {
    fontWeight: '700',
    color: '#0F172A',
  },
  enterDashboardBtn: {
    backgroundColor: '#059669',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  enterDashboardBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
