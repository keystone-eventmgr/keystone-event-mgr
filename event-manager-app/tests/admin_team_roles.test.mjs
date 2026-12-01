/**
 * Screen A2 (Team and Roles & Permissions Matrix) Verification Suite
 * Verifies team seat roster, search/filter algorithms, and role-based permissions matrix.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_TEAM_MEMBERS,
  ROLE_PERMISSIONS_MATRIX,
  filterTeamMembers,
  checkRolePermission,
} from '../src/lib/admin.ts';

describe('Admin Console: Team and Roles & Permissions Suite (Screen A2)', () => {
  it('contains exactly 14 active members and 3 invited members (17 total)', () => {
    const activeMembers = INITIAL_TEAM_MEMBERS.filter((m) => m.status === 'Active');
    const invitedMembers = INITIAL_TEAM_MEMBERS.filter((m) => m.status === 'Invited');

    assert.equal(INITIAL_TEAM_MEMBERS.length, 17);
    assert.equal(activeMembers.length, 14);
    assert.equal(invitedMembers.length, 3);
  });

  it('filters members by role tab correctly', () => {
    const owners = filterTeamMembers(INITIAL_TEAM_MEMBERS, '', 'Owners');
    assert.equal(owners.length, 1);
    assert.equal(owners[0].name, 'Meera K.');

    const managers = filterTeamMembers(INITIAL_TEAM_MEMBERS, '', 'Managers');
    assert.ok(managers.length >= 2);
    assert.ok(managers.some((m) => m.name === 'Rahul M.'));

    const invited = filterTeamMembers(INITIAL_TEAM_MEMBERS, '', 'Invited');
    assert.equal(invited.length, 3);
    assert.ok(invited.some((m) => m.email === 'sam@northwind.com'));
  });

  it('searches members by name and email case-insensitively', () => {
    const byName = filterTeamMembers(INITIAL_TEAM_MEMBERS, 'rahul', 'All');
    assert.equal(byName.length, 1);
    assert.equal(byName[0].email, 'rahul@northwind.com');

    const byEmail = filterTeamMembers(INITIAL_TEAM_MEMBERS, 'sam@', 'All');
    assert.equal(byEmail.length, 1);
    assert.equal(byEmail[0].role, 'Scheduler');
  });

  it('verifies the 5 permissions across all 4 roles strictly matching Screen A2 matrix', () => {
    // 1. Manage calendar and events: Owner, Manager, Scheduler
    assert.equal(checkRolePermission('Owner', 'perm-calendar'), true);
    assert.equal(checkRolePermission('Manager', 'perm-calendar'), true);
    assert.equal(checkRolePermission('Scheduler', 'perm-calendar'), true);
    assert.equal(checkRolePermission('Finance', 'perm-calendar'), false);

    // 2. Post requests and send quotes: Owner, Manager
    assert.equal(checkRolePermission('Owner', 'perm-quotes'), true);
    assert.equal(checkRolePermission('Manager', 'perm-quotes'), true);
    assert.equal(checkRolePermission('Scheduler', 'perm-quotes'), false);
    assert.equal(checkRolePermission('Finance', 'perm-quotes'), false);

    // 3. Approve quotes above limit: Owner, Manager
    assert.equal(checkRolePermission('Owner', 'perm-approvals'), true);
    assert.equal(checkRolePermission('Manager', 'perm-approvals'), true);
    assert.equal(checkRolePermission('Scheduler', 'perm-approvals'), false);
    assert.equal(checkRolePermission('Finance', 'perm-approvals'), false);

    // 4. View invoices and payments: Owner, Manager, Finance
    assert.equal(checkRolePermission('Owner', 'perm-invoices'), true);
    assert.equal(checkRolePermission('Manager', 'perm-invoices'), true);
    assert.equal(checkRolePermission('Scheduler', 'perm-invoices'), false);
    assert.equal(checkRolePermission('Finance', 'perm-invoices'), true);

    // 5. Manage team and billing: Owner ONLY
    assert.equal(checkRolePermission('Owner', 'perm-team-billing'), true);
    assert.equal(checkRolePermission('Manager', 'perm-team-billing'), false);
    assert.equal(checkRolePermission('Scheduler', 'perm-team-billing'), false);
    assert.equal(checkRolePermission('Finance', 'perm-team-billing'), false);
  });

  it('provides all 5 required permission rules in matrix structure', () => {
    assert.equal(ROLE_PERMISSIONS_MATRIX.length, 5);
    const ids = ROLE_PERMISSIONS_MATRIX.map((r) => r.id);
    assert.deepEqual(ids, [
      'perm-calendar',
      'perm-quotes',
      'perm-approvals',
      'perm-invoices',
      'perm-team-billing',
    ]);
  });
});
