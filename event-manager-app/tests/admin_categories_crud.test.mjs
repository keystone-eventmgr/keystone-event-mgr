import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { dbCrud } from '../src/lib/supabase-crud.ts';
import {
  validateCategoryInput,
  validateSubcategoryInput,
  filterAdminCategories,
  formatCategoryBudgetINR,
} from '../src/lib/admin-categories.ts';
import { processChatbotCommand } from '../src/lib/chatbot-engine.ts';

describe('Admin Categories & Sub-categories CRUD (Master Admin vs Partner Admin)', () => {
  it('validates migration SQL defines separate master & partner category/subcategory scopes', () => {
    const sqlPath = path.resolve(
      process.cwd(),
      'supabase/migrations/20261202000000_admin_categories_and_subcategories.sql'
    );
    assert.equal(fs.existsSync(sqlPath), true);
    const sql = fs.readFileSync(sqlPath, 'utf8');
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.service_categories'));
    assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.service_subcategories'));
    assert.ok(sql.includes("scope TEXT CHECK (scope IN ('master', 'partner'))"));
  });

  it('validates category & sub-category inputs and INR formatting', () => {
    assert.equal(validateCategoryInput('A').valid, false);
    assert.equal(validateCategoryInput('Stage Production').valid, true);
    assert.equal(validateSubcategoryInput('X', 500).valid, false);
    assert.equal(validateSubcategoryInput('Audio Setup', -10).valid, false);
    assert.equal(validateSubcategoryInput('Audio Setup', 50000).valid, true);
    assert.equal(formatCategoryBudgetINR(152000), '₹1,52,000');
  });

  it('performs full Master Admin Category & Sub-category CRUD separately from Partner Admin', async () => {
    const initialMasterCats = await dbCrud.listCategories('master');
    const initialMasterSubs = await dbCrud.listSubcategories('master');
    const initialPartnerCats = await dbCrud.listCategories('partner');

    assert.equal(initialMasterCats.length, 8);
    assert.equal(initialMasterSubs.length, 34);
    assert.equal(initialPartnerCats.length, 3);

    // CREATE Master Category
    const createdCat = await dbCrud.createCategory({
      scope: 'master',
      title: 'Drone Shows & Aerial FX',
      icon: '🛸',
      description: 'Choreographed night sky drone fleets',
    });
    assert.equal(createdCat.scope, 'master');
    assert.equal(createdCat.ownerId, 'platform');

    // Verify Partner list is unaffected
    const partnerCatsAfterMasterCreate = await dbCrud.listCategories('partner');
    assert.equal(partnerCatsAfterMasterCreate.length, initialPartnerCats.length);

    // UPDATE Master Category
    const updatedCat = await dbCrud.updateCategory(createdCat.id, 'master', {
      title: 'Aerial & Drone Productions',
      isActive: false,
    });
    assert.equal(updatedCat?.title, 'Aerial & Drone Productions');
    assert.equal(updatedCat?.isActive, false);

    // Ensure Partner scope CANNOT update a Master category
    const crossUpdateAttempt = await dbCrud.updateCategory(createdCat.id, 'partner', {
      title: 'Unauthorized Override',
    });
    assert.equal(crossUpdateAttempt, null);

    // CREATE Master Sub-category
    const createdSub = await dbCrud.createSubcategory({
      scope: 'master',
      categoryId: createdCat.id,
      name: '200-Drone Logo Swarm',
      defaultBudget: 250000,
    });
    assert.equal(createdSub.scope, 'master');

    // UPDATE Master Sub-category
    const updatedSub = await dbCrud.updateSubcategory(createdSub.id, 'master', {
      defaultBudget: 275000,
    });
    assert.equal(updatedSub?.defaultBudget, 275000);

    // DELETE Master Category (cascades sub-category cleanly)
    const deleted = await dbCrud.deleteCategory(createdCat.id, 'master');
    assert.equal(deleted, true);
    const finalMasterCats = await dbCrud.listCategories('master');
    assert.equal(finalMasterCats.length, 8);
  });

  it('performs full Partner Admin Category & Sub-category CRUD and Master cloning', async () => {
    const startMasterCount = (await dbCrud.listCategories('master')).length;

    // CREATE Partner Category
    const partnerCat = await dbCrud.createCategory({
      scope: 'partner',
      ownerId: 'user-001',
      title: 'Custom SoundMaster Bundles',
      icon: '🔊',
    });
    assert.equal(partnerCat.scope, 'partner');

    // CREATE Partner Sub-category
    const partnerSub = await dbCrud.createSubcategory({
      scope: 'partner',
      categoryId: partnerCat.id,
      name: 'Line Array Pro Stack',
      defaultBudget: 85000,
    });
    assert.equal(partnerSub.categoryId, partnerCat.id);

    // Search filter matches both parent and nested sub-category
    const allPartnerCats = await dbCrud.listCategories('partner');
    const allPartnerSubs = await dbCrud.listSubcategories('partner');
    const searched = filterAdminCategories(allPartnerCats, allPartnerSubs, 'Line Array');
    assert.equal(searched.length, 1);
    assert.equal(searched[0].id, partnerCat.id);

    // DELETE Partner Sub-category & Category
    assert.equal(await dbCrud.deleteSubcategory(partnerSub.id, 'partner'), true);
    assert.equal(await dbCrud.deleteCategory(partnerCat.id, 'partner'), true);

    // CLONE a Master Category into Partner Admin catalog
    const cloned = await dbCrud.cloneMasterCategoryToPartner('mcat-technical', 'user-001');
    assert.equal(cloned.category.scope, 'partner');
    assert.equal(cloned.subcategories.length, 5);
    assert.equal((await dbCrud.listCategories('master')).length, startMasterCount);

    // Clean up cloned category
    assert.equal(await dbCrud.deleteCategory(cloned.category.id, 'partner'), true);
  });

  it('supports Master & Partner Categories CRUD commands inside Chatbot', async () => {
    const readMaster = await processChatbotCommand('Show master categories');
    assert.equal(readMaster.intent, 'admin.master_category_read');
    assert.equal(readMaster.cards?.length, 8);

    const readPartner = await processChatbotCommand('Show partner categories');
    assert.equal(readPartner.intent, 'admin.partner_category_read');
    assert.equal(readPartner.cards?.length, 3);

    const addPartnerCat = await processChatbotCommand('Add partner category Custom Stage Decor');
    assert.equal(addPartnerCat.intent, 'admin.partner_category_create');
    assert.equal(addPartnerCat.status, 'success');
    const catId = addPartnerCat.cards?.[0]?.id;
    assert.ok(catId);

    const delPartnerCat = await processChatbotCommand(`Delete partner category ${catId}`);
    assert.equal(delPartnerCat.intent, 'admin.partner_category_delete');
    assert.equal(delPartnerCat.status, 'success');
  });
});
