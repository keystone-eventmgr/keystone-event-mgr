/**
 * Partner Admin — Organization Categories & Sub-categories CRUD Screen
 */
import React from 'react';
import AdminCategoriesManager from '@/components/AdminCategoriesManager';

export default function PartnerCategoriesScreen() {
  return <AdminCategoriesManager scope="partner" ownerId="user-001" />;
}
