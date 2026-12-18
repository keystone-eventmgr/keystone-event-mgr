/**
 * Editable Partner / User Profile Page
 * Includes all sections: Header (Copy Link, Preview Profile, Available toggle),
 * Basic Information (Read-only Account + editable fields + multi-phone),
 * Profession Details, Location, Social Links, Portfolio Gallery, Certifications, and Services.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Switch,
} from 'react-native';
import { router, Stack } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { getAuth } from '@/lib/auth';
import { storage } from '@/lib/storage';
import {
  AVAILABLE_VENDOR_CATEGORIES,
  PROFILE_STORAGE_KEY,
  UserProfileData,
  addCertification,
  addPhoneNumber,
  addPortfolioItem,
  addProfileService,
  createDefaultUserProfile,
  getPublicProfileUrl,
  removeCertification,
  removePhoneNumber,
  removePortfolioItem,
  removeProfileService,
  setCachedUserProfile,
  toggleVendorCategory,
  updatePhoneNumber,
  validateUserProfile,
} from '@/lib/user-profile';

type SectionKey =
  | 'basic'
  | 'profession'
  | 'location'
  | 'social'
  | 'portfolio'
  | 'certifications'
  | 'services';

export default function ProfileScreen() {
  const { isMobile } = useResponsive();
  const { t, localizeCategory, tl } = useTranslation();
  const currentUser = getAuth.getCurrentUser();

  const [profile, setProfile] = useState<UserProfileData>(() => {
    const initial = createDefaultUserProfile(
      currentUser?.email || 'partner@event.local',
      currentUser?.phone || '',
      currentUser?.name || 'Northwind Events'
    );
    setCachedUserProfile(initial);
    return initial;
  });

  const [expanded, setExpanded] = useState<Record<SectionKey, boolean>>({
    basic: true,
    profession: true,
    location: true,
    social: true,
    portfolio: true,
    certifications: true,
    services: true,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<string | null>(null);

  // Inline add-item states
  const [showPortfolioForm, setShowPortfolioForm] = useState(false);
  const [portTitle, setPortTitle] = useState('');
  const [portImageUrl, setPortImageUrl] = useState('');
  const [portDesc, setPortDesc] = useState('');

  const [showCertForm, setShowCertForm] = useState(false);
  const [certName, setCertName] = useState('');
  const [certIssuer, setCertIssuer] = useState('');
  const [certYear, setCertYear] = useState('');

  const [srvTitle, setSrvTitle] = useState('');
  const [srvPrice, setSrvPrice] = useState('');
  const [srvDesc, setSrvDesc] = useState('');

  useEffect(() => {
    let mounted = true;
    storage.getItem(PROFILE_STORAGE_KEY).then((raw) => {
      if (!mounted || !raw) return;
      try {
        const parsed = JSON.parse(raw) as UserProfileData;
        if (parsed && typeof parsed === 'object') {
          setProfile(parsed);
          setCachedUserProfile(parsed);
        }
      } catch {
        // Ignore malformed local cache
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const showToast = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3200);
  };

  const toggleSection = (key: SectionKey) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const persistProfile = async (next: UserProfileData, toastMsg?: string) => {
    const stamped = { ...next, updatedAt: new Date().toISOString() };
    setProfile(stamped);
    setCachedUserProfile(stamped);
    await storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(stamped));
    if (toastMsg) {
      showToast(toastMsg);
    }
  };

  const handleSave = async () => {
    const validation = validateUserProfile(profile);
    setErrors(validation.errors);
    if (!validation.valid) {
      showToast(tl('Please fix the highlighted profile fields.'));
      return;
    }
    await persistProfile(profile, tl('Profile saved successfully.'));
  };

  const handleCopyLink = async () => {
    const url = getPublicProfileUrl(profile.username);
    try {
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        navigator.clipboard.writeText
      ) {
        await navigator.clipboard.writeText(url);
        showToast(tl('Public profile link copied to clipboard.'));
        return;
      }
    } catch {
      // Fallback below
    }
    showToast(`${tl('Profile link:')} ${url}`);
  };

  const handlePreviewProfile = async () => {
    setCachedUserProfile(profile);
    await storage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    router.push('/provider-profile?id=me' as any);
  };

  const handleAddPortfolio = () => {
    if (!portTitle.trim()) {
      showToast(tl('Enter a portfolio item title.'));
      return;
    }
    const next = addPortfolioItem(profile, {
      title: portTitle,
      imageUrl: portImageUrl,
      description: portDesc,
    });
    setPortTitle('');
    setPortImageUrl('');
    setPortDesc('');
    setShowPortfolioForm(false);
    persistProfile(next, tl('Portfolio item added.'));
  };

  const handleAddCertification = () => {
    if (!certName.trim()) {
      showToast(tl('Enter a certification name.'));
      return;
    }
    const next = addCertification(profile, {
      name: certName,
      issuer: certIssuer,
      year: certYear,
    });
    setCertName('');
    setCertIssuer('');
    setCertYear('');
    setShowCertForm(false);
    persistProfile(next, tl('Certification added.'));
  };

  const handleAddService = () => {
    if (!srvTitle.trim()) {
      showToast(tl('Enter a service title.'));
      return;
    }
    const next = addProfileService(profile, {
      title: srvTitle,
      priceRange: srvPrice,
      description: srvDesc,
    });
    setSrvTitle('');
    setSrvPrice('');
    setSrvDesc('');
    persistProfile(next, tl('Service added.'));
  };

  const displayName =
    profile.fullName.trim() || profile.username.trim() || 'Partner Profile';
  const avatarInitial = displayName.charAt(0).toUpperCase() || 'K';

  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />

      {notice && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>✓ {notice}</Text>
        </View>
      )}

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          isMobile && styles.scrollMobile,
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.maxWidthWrap}>
          {/* PROFILE HEADER CARD */}
          <View style={[styles.headerCard, isMobile && styles.headerCardMobile]}>
            <View style={styles.headerLeft}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{avatarInitial}</Text>
              </View>
              <View style={styles.headerIdentity}>
                <Text style={styles.displayName}>{displayName}</Text>
                <Text style={styles.handleText}>
                  @{profile.username.trim() || 'username'}
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <LanguageSwitcher />
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={handleCopyLink}
                activeOpacity={0.75}
              >
                <Text style={styles.outlineBtnText}>🔗 {t('profile.copyLink')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={handlePreviewProfile}
                activeOpacity={0.75}
              >
                <Text style={styles.outlineBtnText}>👁 {t('profile.preview')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => router.push('/dashboard' as any)}
                activeOpacity={0.75}
              >
                <Text style={styles.outlineBtnText}>📊 {t('nav.dashboard')}</Text>
              </TouchableOpacity>

              <View style={styles.availablePill}>
                <Text style={styles.availableLabel}>{t('common.available')}</Text>
                <Switch
                  value={profile.isAvailable}
                  onValueChange={(val) =>
                    persistProfile(
                      { ...profile, isAvailable: val },
                      val ? tl('Marked as Available') : tl('Marked as Unavailable')
                    )
                  }
                  trackColor={{ false: '#CBD5E1', true: '#F5A623' }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </View>

          {/* 1. BASIC INFORMATION */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('basic')}
              activeOpacity={0.7}
            >
              <Text style={styles.sectionTitle}>{t('profile.basicInfo')}</Text>
              <Text style={styles.chevron}>{expanded.basic ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {expanded.basic && (
              <View style={styles.sectionBody}>
                {/* Account (Read-only) */}
                <View style={styles.readOnlyBox}>
                  <Text style={styles.readOnlyHeading}>{t('profile.accountReadOnly')}</Text>
                  <View style={[styles.row2Col, isMobile && styles.colStack]}>
                    <View style={styles.colHalf}>
                      <Text style={styles.fieldLabelSmall}>{t('profile.email')}</Text>
                      <Text style={styles.readOnlyValue}>
                        {profile.accountEmail || t('common.notProvided')}
                      </Text>
                    </View>
                    <View style={styles.colHalf}>
                      <Text style={styles.fieldLabelSmall}>{t('profile.mobileNumber')}</Text>
                      <Text style={styles.readOnlyValue}>
                        {profile.accountMobile || t('common.notProvided')}
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.username')}</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.username ? styles.inputError : undefined,
                      ]}
                      value={profile.username}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, username: text }))
                      }
                      placeholder={tl('username')}
                      autoCapitalize="none"
                    />
                    {errors.username && (
                      <Text style={styles.errorText}>{tl(errors.username)}</Text>
                    )}
                  </View>

                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.fullName')}</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.fullName}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, fullName: text }))
                      }
                      placeholder={tl('Your full name or business name')}
                    />
                  </View>
                </View>

                {/* Phone Numbers (+ Add) */}
                <View style={styles.subBlock}>
                  <View style={styles.subBlockHeader}>
                    <Text style={styles.fieldLabel}>{t('profile.phoneNumbers')}</Text>
                    <TouchableOpacity
                      style={styles.smallAddBtn}
                      onPress={() => setProfile((prev) => addPhoneNumber(prev))}
                    >
                      <Text style={styles.smallAddBtnText}>+ {t('common.add')}</Text>
                    </TouchableOpacity>
                  </View>
                  {profile.phoneNumbers.map((phone, idx) => (
                    <View key={`phone-${idx}`} style={styles.phoneRow}>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        value={phone}
                        onChangeText={(text) =>
                          setProfile((prev) =>
                            updatePhoneNumber(prev, idx, text)
                          )
                        }
                        placeholder={
                          idx === 0
                            ? tl('Primary phone number')
                            : `${tl('Additional phone')} #${idx + 1}`
                        }
                        keyboardType="phone-pad"
                      />
                      {profile.phoneNumbers.length > 1 && (
                        <TouchableOpacity
                          style={styles.removeChipBtn}
                          onPress={() =>
                            setProfile((prev) => removePhoneNumber(prev, idx))
                          }
                        >
                          <Text style={styles.removeChipText}>✕</Text>
                        </TouchableOpacity>
                      )}
                    </View>
                  ))}
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.contactEmail')}</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.contactEmail ? styles.inputError : undefined,
                      ]}
                      value={profile.contactEmail}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, contactEmail: text }))
                      }
                      placeholder={tl('contact@example.com')}
                      keyboardType="email-address"
                      autoCapitalize="none"
                    />
                    {errors.contactEmail && (
                      <Text style={styles.errorText}>
                        {tl(errors.contactEmail)}
                      </Text>
                    )}
                  </View>

                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.website')}</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.website ? styles.inputError : undefined,
                      ]}
                      value={profile.website}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, website: text }))
                      }
                      placeholder="https://yourwebsite.com"
                      autoCapitalize="none"
                    />
                    {errors.website && (
                      <Text style={styles.errorText}>{tl(errors.website)}</Text>
                    )}
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* 2. PROFESSION DETAILS */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('profession')}
              activeOpacity={0.7}
            >
              <Text style={styles.sectionTitle}>{t('profile.professionDetails')}</Text>
              <Text style={styles.chevron}>
                {expanded.profession ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {expanded.profession && (
              <View style={styles.sectionBody}>
                <Text style={styles.fieldLabel}>{t('profile.vendorCategories')}</Text>
                <View style={styles.chipsWrap}>
                  {AVAILABLE_VENDOR_CATEGORIES.map((category) => {
                    const selected =
                      profile.vendorCategories.includes(category);
                    const localizedCat = localizeCategory(category);
                    return (
                      <TouchableOpacity
                        key={category}
                        style={[
                          styles.categoryChip,
                          selected && styles.categoryChipSelected,
                        ]}
                        onPress={() =>
                          setProfile((prev) =>
                            toggleVendorCategory(prev, category)
                          )
                        }
                        activeOpacity={0.75}
                      >
                        <Text
                          style={[
                            styles.categoryChipText,
                            selected && styles.categoryChipTextSelected,
                          ]}
                        >
                          {selected ? `✓ ${localizedCat}` : localizedCat}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <View style={styles.subBlock}>
                  <Text style={styles.fieldLabel}>{t('profile.professionTitle')}</Text>
                  <TextInput
                    style={styles.input}
                    value={profile.professionTitle}
                    onChangeText={(text) =>
                      setProfile((prev) => ({ ...prev, professionTitle: text }))
                    }
                    placeholder={tl('e.g., Wedding & Corporate Event Producer')}
                  />
                </View>

                <View style={styles.subBlock}>
                  <Text style={styles.fieldLabel}>{t('profile.bio')}</Text>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={profile.bio}
                    onChangeText={(text) =>
                      setProfile((prev) => ({ ...prev, bio: text }))
                    }
                    placeholder={tl('Briefly describe your services, experience, and specialties')}
                    multiline
                    numberOfLines={3}
                  />
                </View>
              </View>
            )}
          </View>

          {/* 3. LOCATION */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('location')}
              activeOpacity={0.7}
            >
              <Text style={styles.sectionTitle}>{t('profile.location')}</Text>
              <Text style={styles.chevron}>{expanded.location ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {expanded.location && (
              <View style={styles.sectionBody}>
                <View style={styles.subBlock}>
                  <Text style={styles.fieldLabel}>{t('profile.address')}</Text>
                  <TextInput
                    style={styles.input}
                    value={profile.address}
                    onChangeText={(text) =>
                      setProfile((prev) => ({ ...prev, address: text }))
                    }
                    placeholder={tl('Street address, building name')}
                  />
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.area')}</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.areaLocality}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, areaLocality: text }))
                      }
                      placeholder={tl('e.g., Indiranagar')}
                    />
                  </View>

                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.city')}</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.city}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, city: text }))
                      }
                      placeholder={tl('e.g., Bangalore')}
                    />
                  </View>
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.state')}</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.state}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, state: text }))
                      }
                      placeholder={tl('e.g., Karnataka')}
                    />
                  </View>

                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{t('profile.pincode')}</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.pincode ? styles.inputError : undefined,
                      ]}
                      value={profile.pincode}
                      onChangeText={(text) =>
                        setProfile((prev) => ({ ...prev, pincode: text }))
                      }
                      placeholder={tl('e.g., 560038')}
                      keyboardType="number-pad"
                    />
                    {errors.pincode && (
                      <Text style={styles.errorText}>{tl(errors.pincode)}</Text>
                    )}
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* 4. SOCIAL LINKS */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('social')}
              activeOpacity={0.7}
            >
              <Text style={styles.sectionTitle}>{t('profile.socialLinks')}</Text>
              <Text style={styles.chevron}>{expanded.social ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {expanded.social && (
              <View style={styles.sectionBody}>
                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>Instagram</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.social_instagram ? styles.inputError : undefined,
                      ]}
                      value={profile.socialLinks.instagram}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, instagram: text },
                        }))
                      }
                      placeholder="https://instagram.com/username"
                      autoCapitalize="none"
                    />
                  </View>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>Facebook</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.social_facebook ? styles.inputError : undefined,
                      ]}
                      value={profile.socialLinks.facebook}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, facebook: text },
                        }))
                      }
                      placeholder="https://facebook.com/username"
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>YouTube</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.social_youtube ? styles.inputError : undefined,
                      ]}
                      value={profile.socialLinks.youtube}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, youtube: text },
                        }))
                      }
                      placeholder="https://youtube.com/@channel"
                      autoCapitalize="none"
                    />
                  </View>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>LinkedIn</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.social_linkedin ? styles.inputError : undefined,
                      ]}
                      value={profile.socialLinks.linkedin}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, linkedin: text },
                        }))
                      }
                      placeholder="https://linkedin.com/in/username"
                      autoCapitalize="none"
                    />
                  </View>
                </View>

                <View style={[styles.row2Col, isMobile && styles.colStack]}>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{tl('WhatsApp Number')}</Text>
                    <TextInput
                      style={styles.input}
                      value={profile.socialLinks.whatsappNumber}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: {
                            ...prev.socialLinks,
                            whatsappNumber: text,
                          },
                        }))
                      }
                      placeholder="+91 98765 43210"
                      keyboardType="phone-pad"
                    />
                  </View>
                  <View style={styles.colHalf}>
                    <Text style={styles.fieldLabel}>{tl('X (Twitter)')}</Text>
                    <TextInput
                      style={[
                        styles.input,
                        errors.social_twitter ? styles.inputError : undefined,
                      ]}
                      value={profile.socialLinks.twitter}
                      onChangeText={(text) =>
                        setProfile((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, twitter: text },
                        }))
                      }
                      placeholder="https://x.com/username"
                      autoCapitalize="none"
                    />
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* 5. PORTFOLIO GALLERY */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('portfolio')}
              activeOpacity={0.7}
            >
              <View style={styles.titleWithBadge}>
                <Text style={styles.sectionTitle}>{t('profile.portfolio')}</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {profile.portfolioItems.length} {tl('items')}
                  </Text>
                </View>
              </View>
              <Text style={styles.chevron}>
                {expanded.portfolio ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {expanded.portfolio && (
              <View style={styles.sectionBody}>
                {profile.portfolioItems.map((item) => (
                  <View key={item.id} style={styles.listItemCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listItemTitle}>{item.title}</Text>
                      {item.imageUrl ? (
                        <Text style={styles.listItemMeta}>{item.imageUrl}</Text>
                      ) : null}
                      {item.description ? (
                        <Text style={styles.listItemDesc}>
                          {item.description}
                        </Text>
                      ) : null}
                    </View>
                    <TouchableOpacity
                      style={styles.removeChipBtn}
                      onPress={() =>
                        persistProfile(
                          removePortfolioItem(profile, item.id),
                          tl('Portfolio item removed.')
                        )
                      }
                    >
                      <Text style={styles.removeChipText}>{tl('Remove')}</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                {showPortfolioForm ? (
                  <View style={styles.inlineFormBox}>
                    <TextInput
                      style={styles.input}
                      value={portTitle}
                      onChangeText={setPortTitle}
                      placeholder={tl('Project / Event Title')}
                    />
                    <TextInput
                      style={styles.input}
                      value={portImageUrl}
                      onChangeText={setPortImageUrl}
                      placeholder={tl('Media / Image URL (optional)')}
                      autoCapitalize="none"
                    />
                    <TextInput
                      style={styles.input}
                      value={portDesc}
                      onChangeText={setPortDesc}
                      placeholder={tl('Short description (optional)')}
                    />
                    <View style={styles.inlineFormActions}>
                      <TouchableOpacity
                        style={styles.primarySmallBtn}
                        onPress={handleAddPortfolio}
                      >
                        <Text style={styles.primarySmallBtnText}>
                          {tl('Save Item')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={() => setShowPortfolioForm(false)}
                      >
                        <Text style={styles.outlineBtnText}>{tl('Cancel')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dashedAddBtn}
                    onPress={() => setShowPortfolioForm(true)}
                  >
                    <Text style={styles.dashedAddBtnText}>
                      {t('profile.addPortfolio')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* 6. CERTIFICATIONS */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('certifications')}
              activeOpacity={0.7}
            >
              <View style={styles.titleWithBadge}>
                <Text style={styles.sectionTitle}>{t('profile.certifications')}</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {profile.certifications.length} {tl('items')}
                  </Text>
                </View>
              </View>
              <Text style={styles.chevron}>
                {expanded.certifications ? '▲' : '▼'}
              </Text>
            </TouchableOpacity>

            {expanded.certifications && (
              <View style={styles.sectionBody}>
                {profile.certifications.map((cert) => (
                  <View key={cert.id} style={styles.listItemCard}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.listItemTitle}>{cert.name}</Text>
                      <Text style={styles.listItemMeta}>
                        {[cert.issuer, cert.year].filter(Boolean).join(' · ') ||
                          tl('Verified credential')}
                      </Text>
                    </View>
                    <TouchableOpacity
                      style={styles.removeChipBtn}
                      onPress={() =>
                        persistProfile(
                          removeCertification(profile, cert.id),
                          tl('Certification removed.')
                        )
                      }
                    >
                      <Text style={styles.removeChipText}>{tl('Remove')}</Text>
                    </TouchableOpacity>
                  </View>
                ))}

                {showCertForm ? (
                  <View style={styles.inlineFormBox}>
                    <TextInput
                      style={styles.input}
                      value={certName}
                      onChangeText={setCertName}
                      placeholder={tl('Certification Name')}
                    />
                    <View style={[styles.row2Col, isMobile && styles.colStack]}>
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        value={certIssuer}
                        onChangeText={setCertIssuer}
                        placeholder={tl('Issuing Organization')}
                      />
                      <TextInput
                        style={[styles.input, { flex: 1 }]}
                        value={certYear}
                        onChangeText={setCertYear}
                        placeholder={tl('Year (e.g., 2025)')}
                        keyboardType="number-pad"
                      />
                    </View>
                    <View style={styles.inlineFormActions}>
                      <TouchableOpacity
                        style={styles.primarySmallBtn}
                        onPress={handleAddCertification}
                      >
                        <Text style={styles.primarySmallBtnText}>
                          {tl('Save Certification')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.outlineBtn}
                        onPress={() => setShowCertForm(false)}
                      >
                        <Text style={styles.outlineBtnText}>{tl('Cancel')}</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
                  <TouchableOpacity
                    style={styles.dashedAddBtn}
                    onPress={() => setShowCertForm(true)}
                  >
                    <Text style={styles.dashedAddBtnText}>
                      {t('profile.addCertification')}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
          </View>

          {/* 7. SERVICES */}
          <View style={styles.card}>
            <TouchableOpacity
              style={styles.sectionHeader}
              onPress={() => toggleSection('services')}
              activeOpacity={0.7}
            >
              <View style={styles.titleWithBadge}>
                <Text style={styles.sectionTitle}>{t('profile.services')}</Text>
                <View style={styles.countBadge}>
                  <Text style={styles.countBadgeText}>
                    {profile.services.length} {tl('items')}
                  </Text>
                </View>
              </View>
              <Text style={styles.chevron}>{expanded.services ? '▲' : '▼'}</Text>
            </TouchableOpacity>

            {expanded.services && (
              <View style={styles.sectionBody}>
                <View style={styles.inlineFormBox}>
                  <TextInput
                    style={styles.input}
                    value={srvTitle}
                    onChangeText={setSrvTitle}
                    placeholder={tl('Service title (e.g., Wedding Photography)')}
                  />
                  <TextInput
                    style={styles.input}
                    value={srvPrice}
                    onChangeText={setSrvPrice}
                    placeholder={tl('Price range (e.g., ₹25,000 - ₹50,000)')}
                  />
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={srvDesc}
                    onChangeText={setSrvDesc}
                    placeholder={tl('Description (optional)')}
                    multiline
                    numberOfLines={2}
                  />
                  <TouchableOpacity
                    style={styles.addServiceBtn}
                    onPress={handleAddService}
                  >
                    <Text style={styles.addServiceBtnText}>{t('profile.addService')}</Text>
                  </TouchableOpacity>
                </View>

                {profile.services.length === 0 ? (
                  <Text style={styles.emptyStateText}>
                    {t('profile.noServices')}
                  </Text>
                ) : (
                  profile.services.map((srv) => (
                    <View key={srv.id} style={styles.listItemCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.listItemTitle}>{srv.title}</Text>
                        <Text style={styles.listItemMeta}>
                          {srv.priceRange}
                        </Text>
                        {srv.description ? (
                          <Text style={styles.listItemDesc}>
                            {srv.description}
                          </Text>
                        ) : null}
                      </View>
                      <TouchableOpacity
                        style={styles.removeChipBtn}
                        onPress={() =>
                          persistProfile(
                            removeProfileService(profile, srv.id),
                            tl('Service removed.')
                          )
                        }
                      >
                        <Text style={styles.removeChipText}>{tl('Remove')}</Text>
                      </TouchableOpacity>
                    </View>
                  ))
                )}
              </View>
            )}
          </View>

          {/* SAVE PROFILE ACTION BAR */}
          <View style={styles.saveBar}>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={handleSave}
              activeOpacity={0.85}
            >
              <Text style={styles.saveBtnText}>{t('profile.saveChanges')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F2F4F8',
  },
  toast: {
    position: 'absolute',
    top: 16,
    right: 20,
    zIndex: 100,
    backgroundColor: '#0F172A',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  toastText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  scrollContent: {
    paddingVertical: 24,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  scrollMobile: {
    paddingVertical: 14,
    paddingHorizontal: 12,
  },
  maxWidthWrap: {
    width: '100%',
    maxWidth: 920,
    gap: 16,
  },
  headerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 16,
  },
  headerCardMobile: {
    flexDirection: 'column',
    alignItems: 'flex-start',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F5A623',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerIdentity: {
    gap: 2,
  },
  displayName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#0F172A',
  },
  handleText: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  outlineBtn: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  outlineBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
  },
  availablePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 10,
    paddingRight: 4,
    paddingVertical: 4,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  availableLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  countBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  countBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  chevron: {
    fontSize: 12,
    color: '#64748B',
  },
  sectionBody: {
    marginTop: 16,
    gap: 14,
  },
  readOnlyBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 14,
    gap: 10,
  },
  readOnlyHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  fieldLabelSmall: {
    fontSize: 12,
    color: '#64748B',
    marginBottom: 2,
  },
  readOnlyValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
  },
  row2Col: {
    flexDirection: 'row',
    gap: 14,
  },
  colStack: {
    flexDirection: 'column',
  },
  colHalf: {
    flex: 1,
    gap: 6,
  },
  subBlock: {
    gap: 6,
  },
  subBlockHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
    backgroundColor: '#FFFFFF',
  },
  inputError: {
    borderColor: '#DC2626',
  },
  textArea: {
    minHeight: 72,
    textAlignVertical: 'top',
  },
  errorText: {
    fontSize: 12,
    color: '#DC2626',
  },
  smallAddBtn: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  smallAddBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  phoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: '#F8FAFC',
  },
  categoryChipSelected: {
    borderColor: '#F5A623',
    backgroundColor: '#FEF3C7',
  },
  categoryChipText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#475569',
  },
  categoryChipTextSelected: {
    color: '#92400E',
    fontWeight: '700',
  },
  dashedAddBtn: {
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
  },
  dashedAddBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#334155',
  },
  inlineFormBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
  },
  inlineFormActions: {
    flexDirection: 'row',
    gap: 10,
  },
  primarySmallBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  primarySmallBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  addServiceBtn: {
    alignSelf: 'flex-start',
    backgroundColor: '#64748B',
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 8,
  },
  addServiceBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyStateText: {
    textAlign: 'center',
    color: '#64748B',
    fontSize: 13,
    paddingVertical: 10,
  },
  listItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  listItemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  listItemMeta: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  listItemDesc: {
    fontSize: 13,
    color: '#475569',
    marginTop: 4,
  },
  removeChipBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
  },
  removeChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#B91C1C',
  },
  saveBar: {
    alignItems: 'flex-end',
    paddingTop: 4,
    paddingBottom: 24,
  },
  saveBtn: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 10,
  },
  saveBtnText: {
    color: '#0F172A',
    fontSize: 14,
    fontWeight: '700',
  },
});
