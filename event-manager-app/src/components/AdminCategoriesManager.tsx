/**
 * Reusable Categories & Sub-categories CRUD Manager Component
 * Strictly separated by Admin Tier:
 *  - scope="master": Global Master Admin platform taxonomy
 *  - scope="partner": Partner Admin organization catalog (supports cloning from Master)
 */
import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Modal,
  Switch,
} from 'react-native';
import { router } from 'expo-router';
import { useResponsive } from '@/lib/useResponsive';
import { useTranslation } from '@/lib/useTranslation';
import { dbCrud } from '@/lib/supabase-crud';
import {
  filterAdminCategories,
  validateCategoryInput,
  validateSubcategoryInput,
  formatCategoryBudgetINR,
  type CategoryScope,
  type AdminCategoryRecord,
  type AdminSubcategoryRecord,
} from '@/lib/admin-categories';

interface AdminCategoriesManagerProps {
  scope: CategoryScope;
  ownerId?: string;
}

const ICON_PRESETS = ['🎯', '🏛️', '🍽️', '⚡', '🎭', '📋', '📢', '🏁', '🎛️', '💡', '🥂', '🎤'];

export default function AdminCategoriesManager({
  scope,
  ownerId = 'user-001',
}: AdminCategoriesManagerProps) {
  const { isMobile } = useResponsive();
  const { t, tl } = useTranslation();
  const isMaster = scope === 'master';

  const [categories, setCategories] = useState<AdminCategoryRecord[]>([]);
  const [subcategories, setSubcategories] = useState<AdminSubcategoryRecord[]>([]);
  const [masterCatalogPreview, setMasterCatalogPreview] = useState<AdminCategoryRecord[]>([]);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Category Create/Edit Modal state
  const [catModalVisible, setCatModalVisible] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategoryRecord | null>(null);
  const [catTitle, setCatTitle] = useState('');
  const [catIcon, setCatIcon] = useState(isMaster ? '🗂️' : '🏷️');
  const [catDesc, setCatDesc] = useState('');
  const [catActive, setCatActive] = useState(true);
  const [catError, setCatError] = useState<string | null>(null);

  // Sub-category Create/Edit Modal state
  const [subModalVisible, setSubModalVisible] = useState(false);
  const [editingSubcategory, setEditingSubcategory] = useState<AdminSubcategoryRecord | null>(null);
  const [targetCategoryId, setTargetCategoryId] = useState<string>('');
  const [subName, setSubName] = useState('');
  const [subDesc, setSubDesc] = useState('');
  const [subBudget, setSubBudget] = useState('50000');
  const [subActive, setSubActive] = useState(true);
  const [subError, setSubError] = useState<string | null>(null);

  // Clone from Master Modal (Partner Admin only)
  const [cloneModalVisible, setCloneModalVisible] = useState(false);

  // Delete Confirmation Modal
  const [deleteConfirm, setDeleteConfirm] = useState<{
    kind: 'category' | 'subcategory';
    id: string;
    label: string;
  } | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3200);
  };

  const applyCatalogSnapshot = (
    cats: AdminCategoryRecord[],
    subs: AdminSubcategoryRecord[],
    masters?: AdminCategoryRecord[]
  ) => {
    setCategories(cats);
    setSubcategories(subs);
    setExpandedIds((prev) => {
      const next = { ...prev };
      for (const c of cats) {
        if (next[c.id] === undefined) next[c.id] = true;
      }
      return next;
    });
    if (masters) setMasterCatalogPreview(masters);
  };

  const loadCatalog = async () => {
    const [cats, subs, masters] = await Promise.all([
      dbCrud.listCategories(scope, isMaster ? undefined : ownerId),
      dbCrud.listSubcategories(scope),
      isMaster ? Promise.resolve(undefined) : dbCrud.listCategories('master'),
    ]);
    applyCatalogSnapshot(cats, subs, masters);
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      dbCrud.listCategories(scope, isMaster ? undefined : ownerId),
      dbCrud.listSubcategories(scope),
      isMaster ? Promise.resolve(undefined) : dbCrud.listCategories('master'),
    ]).then(([cats, subs, masters]) => {
      if (!active) return;
      applyCatalogSnapshot(cats, subs, masters);
    });
    return () => {
      active = false;
    };
  }, [scope, ownerId, isMaster]);

  const filteredCategories = useMemo(
    () => filterAdminCategories(categories, subcategories, searchQuery, statusFilter),
    [categories, subcategories, searchQuery, statusFilter]
  );

  const activeCategoriesCount = useMemo(
    () => categories.filter((c) => c.isActive).length,
    [categories]
  );

  // --- CATEGORY CRUD HANDLERS ---
  const openCreateCategory = () => {
    setEditingCategory(null);
    setCatTitle('');
    setCatIcon(isMaster ? '🗂️' : '🏷️');
    setCatDesc('');
    setCatActive(true);
    setCatError(null);
    setCatModalVisible(true);
  };

  const openEditCategory = (cat: AdminCategoryRecord) => {
    setEditingCategory(cat);
    setCatTitle(cat.title);
    setCatIcon(cat.icon);
    setCatDesc(cat.description);
    setCatActive(cat.isActive);
    setCatError(null);
    setCatModalVisible(true);
  };

  const handleSaveCategory = async () => {
    const validation = validateCategoryInput(catTitle);
    if (!validation.valid) {
      setCatError(validation.error || 'Invalid category input');
      return;
    }

    if (editingCategory) {
      await dbCrud.updateCategory(editingCategory.id, scope, {
        title: catTitle.trim(),
        icon: catIcon,
        description: catDesc.trim(),
        isActive: catActive,
      });
      await dbCrud.logActivity({
        member: isMaster ? 'Master Admin' : 'Partner Admin',
        action: `Updated ${scope} category "${catTitle.trim()}"`,
        category: 'Permissions',
      });
      showToast(`Updated ${scope} category "${catTitle.trim()}".`);
    } else {
      const created = await dbCrud.createCategory({
        scope,
        ownerId: isMaster ? 'platform' : ownerId,
        title: catTitle.trim(),
        icon: catIcon,
        description: catDesc.trim(),
        isActive: catActive,
      });
      setExpandedIds((prev) => ({ ...prev, [created.id]: true }));
      await dbCrud.logActivity({
        member: isMaster ? 'Master Admin' : 'Partner Admin',
        action: `Created ${scope} category "${created.title}"`,
        category: 'Permissions',
      });
      showToast(`Created ${scope} category "${created.title}".`);
    }

    setCatModalVisible(false);
    await loadCatalog();
  };

  const handleToggleCategoryActive = async (cat: AdminCategoryRecord) => {
    await dbCrud.updateCategory(cat.id, scope, { isActive: !cat.isActive });
    showToast(`${cat.title} marked ${!cat.isActive ? 'Active' : 'Inactive'}.`);
    await loadCatalog();
  };

  // --- SUB-CATEGORY CRUD HANDLERS ---
  const openCreateSubcategory = (categoryId: string) => {
    setEditingSubcategory(null);
    setTargetCategoryId(categoryId);
    setSubName('');
    setSubDesc('');
    setSubBudget(isMaster ? '500' : '50000');
    setSubActive(true);
    setSubError(null);
    setSubModalVisible(true);
  };

  const openEditSubcategory = (sub: AdminSubcategoryRecord) => {
    setEditingSubcategory(sub);
    setTargetCategoryId(sub.categoryId);
    setSubName(sub.name);
    setSubDesc(sub.description);
    setSubBudget(String(sub.defaultBudget));
    setSubActive(sub.isActive);
    setSubError(null);
    setSubModalVisible(true);
  };

  const handleSaveSubcategory = async () => {
    const parsedBudget = parseFloat(subBudget) || 0;
    const validation = validateSubcategoryInput(subName, parsedBudget);
    if (!validation.valid) {
      setSubError(validation.error || 'Invalid sub-category input');
      return;
    }

    if (editingSubcategory) {
      await dbCrud.updateSubcategory(editingSubcategory.id, scope, {
        name: subName.trim(),
        description: subDesc.trim(),
        defaultBudget: parsedBudget,
        isActive: subActive,
      });
      showToast(`Updated sub-category "${subName.trim()}".`);
    } else {
      await dbCrud.createSubcategory({
        scope,
        categoryId: targetCategoryId,
        ownerId: isMaster ? 'platform' : ownerId,
        name: subName.trim(),
        description: subDesc.trim(),
        defaultBudget: parsedBudget,
        isActive: subActive,
      });
      setExpandedIds((prev) => ({ ...prev, [targetCategoryId]: true }));
      showToast(`Added sub-category "${subName.trim()}".`);
    }

    setSubModalVisible(false);
    await loadCatalog();
  };

  const handleToggleSubActive = async (sub: AdminSubcategoryRecord) => {
    await dbCrud.updateSubcategory(sub.id, scope, { isActive: !sub.isActive });
    showToast(`${sub.name} ${!sub.isActive ? 'enabled' : 'paused'}.`);
    await loadCatalog();
  };

  // --- DELETE HANDLER ---
  const handleConfirmDelete = async () => {
    if (!deleteConfirm) return;
    if (deleteConfirm.kind === 'category') {
      await dbCrud.deleteCategory(deleteConfirm.id, scope);
      await dbCrud.logActivity({
        member: isMaster ? 'Master Admin' : 'Partner Admin',
        action: `Deleted ${scope} category "${deleteConfirm.label}"`,
        category: 'Permissions',
      });
      showToast(`Deleted category "${deleteConfirm.label}" and its sub-categories.`);
    } else {
      await dbCrud.deleteSubcategory(deleteConfirm.id, scope);
      showToast(`Deleted sub-category "${deleteConfirm.label}".`);
    }
    setDeleteConfirm(null);
    await loadCatalog();
  };

  // --- PARTNER CLONE FROM MASTER ---
  const handleCloneMaster = async (masterCat: AdminCategoryRecord) => {
    const res = await dbCrud.cloneMasterCategoryToPartner(masterCat.id, ownerId);
    setCloneModalVisible(false);
    setExpandedIds((prev) => ({ ...prev, [res.category.id]: true }));
    showToast(
      `Imported "${masterCat.title}" with ${res.subcategories.length} sub-categories into Partner catalog.`
    );
    await loadCatalog();
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {toastMessage && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>✓ {toastMessage}</Text>
        </View>
      )}

      {/* ROLE SEPARATION HERO BANNER */}
      <View
        style={[
          styles.scopeBanner,
          isMaster ? styles.scopeBannerMaster : styles.scopeBannerPartner,
        ]}
      >
        <View style={styles.scopeBannerTop}>
          <View style={styles.scopeBadgeRow}>
            <View style={[styles.scopeBadge, isMaster ? styles.badgeMaster : styles.badgePartner]}>
              <Text style={styles.scopeBadgeText}>
                {isMaster ? '🛡️ MASTER ADMIN PORTAL' : '🏢 PARTNER ADMIN PORTAL'}
              </Text>
            </View>
            <TouchableOpacity
              style={styles.switchPortalBtn}
              onPress={() =>
                router.push(
                  (isMaster ? '/(admin)/partner-categories' : '/(admin)/master-categories') as any
                )
              }
            >
              <Text style={styles.switchPortalBtnText}>
                {isMaster ? 'Switch to Partner Categories ⇄' : 'Switch to Master Categories ⇄'}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.scopeTitle}>
            {isMaster
              ? 'Master Categories & Sub-categories'
              : 'Partner Categories & Sub-categories'}
          </Text>
          <Text style={styles.scopeSubtitle}>
            {isMaster
              ? 'Global platform taxonomy managed strictly by Master Admins. Changes define default marketplace categories and base guidelines.'
              : 'Organization-owned categories & custom pricing packages managed separately by Partner Admins (Northwind Events).'}
          </Text>
        </View>

        {/* STATS STRIP */}
        <View style={styles.statsStrip}>
          <View style={styles.statChip}>
            <Text style={styles.statVal}>{categories.length}</Text>
            <Text style={styles.statLbl}>{tl('Categories')}</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statVal}>{subcategories.length}</Text>
            <Text style={styles.statLbl}>{tl('Sub-categories')}</Text>
          </View>
          <View style={styles.statChip}>
            <Text style={styles.statVal}>{activeCategoriesCount}</Text>
            <Text style={styles.statLbl}>{tl('Active')}</Text>
          </View>
        </View>
      </View>

      {/* TOOLBAR: SEARCH, STATUS FILTER & CREATE ACTIONS */}
      <View style={[styles.toolbar, isMobile && styles.toolbarMobile]}>
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>🔍</Text>
          <TextInput
            style={styles.searchInput}
            placeholder={tl('Search categories or sub-categories...')}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            testID={`admin-cat-search-${scope}`}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Text style={styles.clearIcon}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.filterPills}>
          {(['all', 'active', 'inactive'] as const).map((tab) => (
            <TouchableOpacity
              key={tab}
              style={[styles.filterPill, statusFilter === tab && styles.filterPillActive]}
              onPress={() => setStatusFilter(tab)}
            >
              <Text
                style={[styles.filterPillText, statusFilter === tab && styles.filterPillTextActive]}
              >
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.ctaRow}>
          {!isMaster && (
            <TouchableOpacity
              style={styles.secondaryBtn}
              onPress={() => setCloneModalVisible(true)}
              testID="partner-import-master-btn"
            >
              <Text style={styles.secondaryBtnText}>📥 Import from Master</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={styles.primaryBtn}
            onPress={openCreateCategory}
            testID={`create-category-btn-${scope}`}
          >
            <Text style={styles.primaryBtnText}>+ Add Category</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* CATEGORIES & NESTED SUB-CATEGORIES LIST */}
      {filteredCategories.length === 0 ? (
        <View style={styles.emptyCard}>
          <Text style={styles.emptyIcon}>{isMaster ? '🗂️' : '🏷️'}</Text>
          <Text style={styles.emptyTitle}>{tl('No categories found')}</Text>
          <Text style={styles.emptySub}>
            Try clearing your search filter or click &ldquo;+ Add Category&rdquo; to create one.
          </Text>
        </View>
      ) : (
        <View style={styles.categoriesList}>
          {filteredCategories.map((cat) => {
            const subs = subcategories.filter((s) => s.categoryId === cat.id);
            const isExpanded = expandedIds[cat.id] !== false;

            return (
              <View key={cat.id} style={styles.categoryCard}>
                {/* CATEGORY HEADER ROW */}
                <View style={[styles.categoryHeader, isMobile && styles.categoryHeaderMobile]}>
                  <TouchableOpacity
                    style={styles.categoryTitleTouch}
                    onPress={() =>
                      setExpandedIds((prev) => ({ ...prev, [cat.id]: !isExpanded }))
                    }
                    activeOpacity={0.7}
                  >
                    <View style={styles.catIconBox}>
                      <Text style={styles.catIconText}>{cat.icon}</Text>
                    </View>
                    <View style={styles.catInfo}>
                      <View style={styles.catNameRow}>
                        <Text style={styles.catTitle}>{cat.title}</Text>
                        <View
                          style={[
                            styles.statusPill,
                            cat.isActive ? styles.statusActive : styles.statusInactive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusText,
                              cat.isActive ? styles.statusTextActive : styles.statusTextInactive,
                            ]}
                          >
                            {cat.isActive ? 'Active' : 'Inactive'}
                          </Text>
                        </View>
                        <View style={styles.countBadge}>
                          <Text style={styles.countBadgeText}>{subs.length} sub</Text>
                        </View>
                      </View>
                      {!!cat.description && (
                        <Text style={styles.catDescription}>{cat.description}</Text>
                      )}
                    </View>
                    <Text style={styles.chevron}>{isExpanded ? '▾' : '▸'}</Text>
                  </TouchableOpacity>

                  {/* CATEGORY ACTIONS */}
                  <View style={styles.catActionsRow}>
                    <TouchableOpacity
                      style={styles.addSubBtn}
                      onPress={() => openCreateSubcategory(cat.id)}
                    >
                      <Text style={styles.addSubBtnText}>+ Sub-category</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionChip}
                      onPress={() => handleToggleCategoryActive(cat)}
                    >
                      <Text style={styles.actionChipText}>
                        {cat.isActive ? 'Pause' : 'Enable'}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.actionChip}
                      onPress={() => openEditCategory(cat)}
                    >
                      <Text style={styles.actionChipText}>{tl('Edit')}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionChip, styles.deleteChip]}
                      onPress={() =>
                        setDeleteConfirm({ kind: 'category', id: cat.id, label: cat.title })
                      }
                    >
                      <Text style={styles.deleteChipText}>{tl('Delete')}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                {/* SUB-CATEGORIES NESTED LIST */}
                {isExpanded && (
                  <View style={styles.subListContainer}>
                    {subs.length === 0 ? (
                      <View style={styles.emptySubRow}>
                        <Text style={styles.emptySubText}>
                          No sub-categories yet. Tap &ldquo;+ Sub-category&rdquo; above to add one.
                        </Text>
                      </View>
                    ) : (
                      subs.map((sub) => (
                        <View key={sub.id} style={styles.subRow}>
                          <View style={styles.subInfo}>
                            <View style={styles.subTitleRow}>
                              <Text style={styles.subName}>{sub.name}</Text>
                              <View
                                style={[
                                  styles.miniBadge,
                                  sub.isActive ? styles.statusActive : styles.statusInactive,
                                ]}
                              >
                                <Text
                                  style={[
                                    styles.miniBadgeText,
                                    sub.isActive
                                      ? styles.statusTextActive
                                      : styles.statusTextInactive,
                                  ]}
                                >
                                  {sub.isActive ? 'Active' : 'Paused'}
                                </Text>
                              </View>
                            </View>
                            {!!sub.description && (
                              <Text style={styles.subDesc}>{sub.description}</Text>
                            )}
                          </View>

                          <View style={styles.subRight}>
                            <Text style={styles.subRate}>
                              {formatCategoryBudgetINR(sub.defaultBudget)}
                            </Text>
                            <View style={styles.subActions}>
                              <TouchableOpacity
                                style={styles.subActionBtn}
                                onPress={() => handleToggleSubActive(sub)}
                              >
                                <Text style={styles.subActionText}>
                                  {sub.isActive ? 'Pause' : 'Activate'}
                                </Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={styles.subActionBtn}
                                onPress={() => openEditSubcategory(sub)}
                              >
                                <Text style={styles.subActionText}>{tl('Edit')}</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[styles.subActionBtn, styles.subDeleteBtn]}
                                onPress={() =>
                                  setDeleteConfirm({
                                    kind: 'subcategory',
                                    id: sub.id,
                                    label: sub.name,
                                  })
                                }
                              >
                                <Text style={styles.subDeleteText}>{tl('Delete')}</Text>
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      ))
                    )}
                  </View>
                )}
              </View>
            );
          })}
        </View>
      )}

      {/* CATEGORY CREATE / EDIT MODAL */}
      <Modal
        visible={catModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCatModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingCategory
                ? `Edit ${isMaster ? 'Master' : 'Partner'} Category`
                : `Create ${isMaster ? 'Master' : 'Partner'} Category`}
            </Text>

            <Text style={styles.fieldLabel}>{tl('Icon')}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.iconRow}>
              {ICON_PRESETS.map((ic) => (
                <TouchableOpacity
                  key={ic}
                  style={[styles.iconChoice, catIcon === ic && styles.iconChoiceSelected]}
                  onPress={() => setCatIcon(ic)}
                >
                  <Text style={styles.iconChoiceText}>{ic}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <Text style={styles.fieldLabel}>{tl('Category Name *')}</Text>
            <TextInput
              style={styles.input}
              placeholder={tl('e.g., Stage & Audiovisual Production')}
              placeholderTextColor="#94A3B8"
              value={catTitle}
              onChangeText={(v) => {
                setCatTitle(v);
                setCatError(null);
              }}
            />

            <Text style={styles.fieldLabel}>{tl('Description')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={tl('Brief scope summary for this category...')}
              placeholderTextColor="#94A3B8"
              value={catDesc}
              onChangeText={setCatDesc}
              multiline
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{tl('Active in Catalog')}</Text>
              <Switch value={catActive} onValueChange={setCatActive} />
            </View>

            {catError && <Text style={styles.errorText}>{catError}</Text>}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setCatModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveCategory}>
                <Text style={styles.modalSaveText}>
                  {editingCategory ? 'Save Changes' : 'Create Category'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* SUB-CATEGORY CREATE / EDIT MODAL */}
      <Modal
        visible={subModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setSubModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingSubcategory ? 'Edit Sub-category' : 'Add Sub-category'}
            </Text>

            <Text style={styles.fieldLabel}>{tl('Sub-category Name *')}</Text>
            <TextInput
              style={styles.input}
              placeholder={tl('e.g., 4K LED Video Wall Setup')}
              placeholderTextColor="#94A3B8"
              value={subName}
              onChangeText={(v) => {
                setSubName(v);
                setSubError(null);
              }}
            />

            <Text style={styles.fieldLabel}>{tl('Default Base Rate (₹) *')}</Text>
            <TextInput
              style={styles.input}
              placeholder="50000"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={subBudget}
              onChangeText={(v) => {
                setSubBudget(v);
                setSubError(null);
              }}
            />

            <Text style={styles.fieldLabel}>{tl('Scope Description')}</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder={tl('Deliverables, gear included, setup hours...')}
              placeholderTextColor="#94A3B8"
              value={subDesc}
              onChangeText={setSubDesc}
              multiline
            />

            <View style={styles.switchRow}>
              <Text style={styles.switchLabel}>{tl('Active Service')}</Text>
              <Switch value={subActive} onValueChange={setSubActive} />
            </View>

            {subError && <Text style={styles.errorText}>{subError}</Text>}

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setSubModalVisible(false)}
              >
                <Text style={styles.modalCancelText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.modalSaveBtn} onPress={handleSaveSubcategory}>
                <Text style={styles.modalSaveText}>
                  {editingSubcategory ? 'Save Sub-category' : 'Add Sub-category'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* CLONE FROM MASTER MODAL (PARTNER ADMIN) */}
      <Modal
        visible={cloneModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCloneModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{tl('Import from Master Categories')}</Text>
            <Text style={styles.modalSub}>
              Select a Master Admin category to clone into your Partner catalog with all nested sub-categories.
            </Text>
            <ScrollView style={styles.cloneList}>
              {masterCatalogPreview.map((mc) => (
                <TouchableOpacity
                  key={mc.id}
                  style={styles.cloneRow}
                  onPress={() => handleCloneMaster(mc)}
                >
                  <Text style={styles.cloneIcon}>{mc.icon}</Text>
                  <View style={styles.cloneBody}>
                    <Text style={styles.cloneTitle}>{mc.title}</Text>
                    <Text style={styles.cloneDesc} numberOfLines={1}>
                      {mc.description}
                    </Text>
                  </View>
                  <Text style={styles.cloneCta}>{tl('Import +')}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalCancelBtn, { marginTop: 12 }]}
              onPress={() => setCloneModalVisible(false)}
            >
              <Text style={styles.modalCancelText}>{tl('Close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* DELETE CONFIRMATION MODAL */}
      <Modal
        visible={Boolean(deleteConfirm)}
        transparent
        animationType="fade"
        onRequestClose={() => setDeleteConfirm(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Delete {deleteConfirm?.kind === 'category' ? 'Category' : 'Sub-category'}?
            </Text>
            <Text style={styles.modalSub}>
              Are you sure you want to delete &ldquo;{deleteConfirm?.label}&rdquo;?
              {deleteConfirm?.kind === 'category'
                ? ' All sub-categories inside it will also be removed.'
                : ''}
            </Text>
            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setDeleteConfirm(null)}
              >
                <Text style={styles.modalCancelText}>{tl('Cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalSaveBtn, styles.modalDeleteBtn]}
                onPress={handleConfirmDelete}
              >
                <Text style={styles.modalDeleteText}>{tl('Delete Permanently')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  contentContainer: { padding: 20, paddingBottom: 48, gap: 16 },
  toast: {
    backgroundColor: '#0F172A',
    borderLeftWidth: 4,
    borderLeftColor: '#10B981',
    padding: 12,
    borderRadius: 8,
  },
  toastText: { color: '#F8FAFC', fontSize: 13, fontWeight: '600' },
  scopeBanner: {
    borderRadius: 14,
    padding: 18,
    borderWidth: 1,
    gap: 14,
  },
  scopeBannerMaster: {
    backgroundColor: '#0F172A',
    borderColor: '#334155',
  },
  scopeBannerPartner: {
    backgroundColor: '#111827',
    borderColor: '#065F46',
  },
  scopeBannerTop: { gap: 6 },
  scopeBadgeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  scopeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  badgeMaster: { backgroundColor: 'rgba(245, 166, 35, 0.2)' },
  badgePartner: { backgroundColor: 'rgba(16, 185, 129, 0.2)' },
  scopeBadgeText: { color: '#F8FAFC', fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  switchPortalBtn: {
    backgroundColor: '#1E293B',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#334155',
  },
  switchPortalBtnText: { color: '#F5A623', fontSize: 12, fontWeight: '700' },
  scopeTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', marginTop: 4 },
  scopeSubtitle: { fontSize: 13, color: '#CBD5E1', lineHeight: 19 },
  statsStrip: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  statChip: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  statVal: { fontSize: 18, fontWeight: '800', color: '#F5A623' },
  statLbl: { fontSize: 12, color: '#CBD5E1', fontWeight: '600' },
  toolbar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  toolbarMobile: { flexDirection: 'column', alignItems: 'stretch' },
  searchBox: {
    flex: 1,
    minWidth: 220,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchIcon: { fontSize: 14 },
  searchInput: { flex: 1, fontSize: 13, color: '#0F172A' },
  clearIcon: { fontSize: 14, color: '#64748B', paddingHorizontal: 4 },
  filterPills: { flexDirection: 'row', gap: 6 },
  filterPill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterPillActive: { backgroundColor: '#0F172A', borderColor: '#0F172A' },
  filterPillText: { fontSize: 12, fontWeight: '600', color: '#475569' },
  filterPillTextActive: { color: '#F5A623' },
  ctaRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  primaryBtn: {
    backgroundColor: '#F5A623',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  primaryBtnText: { color: '#0F172A', fontSize: 13, fontWeight: '800' },
  secondaryBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 10,
  },
  secondaryBtnText: { color: '#0F172A', fontSize: 13, fontWeight: '700' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  emptyIcon: { fontSize: 36, marginBottom: 8 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A' },
  emptySub: { fontSize: 13, color: '#64748B', marginTop: 4, textAlign: 'center' },
  categoriesList: { gap: 12 },
  categoryCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  categoryHeader: {
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  categoryHeaderMobile: { flexDirection: 'column', alignItems: 'stretch' },
  categoryTitleTouch: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minWidth: 240 },
  catIconBox: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconText: { fontSize: 20 },
  catInfo: { flex: 1 },
  catNameRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  catTitle: { fontSize: 15, fontWeight: '800', color: '#0F172A' },
  statusPill: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 },
  statusActive: { backgroundColor: '#DCFCE7' },
  statusInactive: { backgroundColor: '#F1F5F9' },
  statusText: { fontSize: 11, fontWeight: '700' },
  statusTextActive: { color: '#15803D' },
  statusTextInactive: { color: '#64748B' },
  countBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  countBadgeText: { fontSize: 11, fontWeight: '700', color: '#1D4ED8' },
  catDescription: { fontSize: 12, color: '#64748B', marginTop: 3 },
  chevron: { fontSize: 16, color: '#64748B', paddingHorizontal: 4 },
  catActionsRow: { flexDirection: 'row', gap: 6, flexWrap: 'wrap', alignItems: 'center' },
  addSubBtn: {
    backgroundColor: '#0F172A',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addSubBtnText: { color: '#F5A623', fontSize: 12, fontWeight: '700' },
  actionChip: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  actionChipText: { color: '#334155', fontSize: 12, fontWeight: '600' },
  deleteChip: { backgroundColor: '#FEF2F2' },
  deleteChipText: { color: '#DC2626', fontSize: 12, fontWeight: '700' },
  subListContainer: {
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 14,
    paddingVertical: 8,
    gap: 8,
  },
  emptySubRow: { paddingVertical: 10 },
  emptySubText: { fontSize: 12, color: '#64748B', fontStyle: 'italic' },
  subRow: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
  },
  subInfo: { flex: 1, minWidth: 200 },
  subTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  subName: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  miniBadge: { paddingHorizontal: 6, paddingVertical: 1, borderRadius: 10 },
  miniBadgeText: { fontSize: 10, fontWeight: '700' },
  subDesc: { fontSize: 12, color: '#64748B', marginTop: 2 },
  subRight: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  subRate: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  subActions: { flexDirection: 'row', gap: 6 },
  subActionBtn: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  subActionText: { fontSize: 11, fontWeight: '600', color: '#334155' },
  subDeleteBtn: { backgroundColor: '#FEF2F2' },
  subDeleteText: { fontSize: 11, fontWeight: '700', color: '#DC2626' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    width: '100%',
    maxWidth: 460,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    gap: 10,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSub: { fontSize: 13, color: '#475569', lineHeight: 19 },
  fieldLabel: { fontSize: 12, fontWeight: '700', color: '#334155', marginTop: 4 },
  iconRow: { maxHeight: 46 },
  iconChoice: {
    width: 38,
    height: 38,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  iconChoiceSelected: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#F5A623',
  },
  iconChoiceText: { fontSize: 18 },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: '#0F172A',
  },
  textArea: { minHeight: 72, textAlignVertical: 'top' },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 13, fontWeight: '600', color: '#1E293B' },
  errorText: { fontSize: 12, color: '#DC2626', fontWeight: '600' },
  modalButtons: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 8 },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalCancelText: { fontSize: 13, fontWeight: '700', color: '#334155' },
  modalSaveBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#0F172A',
  },
  modalSaveText: { fontSize: 13, fontWeight: '800', color: '#F5A623' },
  modalDeleteBtn: { backgroundColor: '#DC2626' },
  modalDeleteText: { fontSize: 13, fontWeight: '800', color: '#FFFFFF' },
  cloneList: { maxHeight: 320, marginTop: 6 },
  cloneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
    backgroundColor: '#F8FAFC',
  },
  cloneIcon: { fontSize: 20 },
  cloneBody: { flex: 1 },
  cloneTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  cloneDesc: { fontSize: 11, color: '#64748B', marginTop: 2 },
  cloneCta: { fontSize: 12, fontWeight: '800', color: '#10B981' },
});
