import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SEED_EVENT_DETAIL,
  markEventComplete,
  proposeReschedule,
  cancelEvent,
  addEventFile,
  updateAttendeeStatus,
  formatINR,
  generateEventGoogleMapsUrl,
  generateEventPhoneUrl,
  getEventReadAloudSummary,
} from '../src/lib/event-detail.ts';

describe('Partner Event Detail Suite (Screen P5)', () => {
  it('validates initial seed data against Screen P5 wireframe specifications', () => {
    assert.equal(SEED_EVENT_DETAIL.title, 'Client briefing AV setup');
    assert.equal(SEED_EVENT_DETAIL.status, 'Confirmed');
    assert.equal(SEED_EVENT_DETAIL.dateStr, 'Dec 4, 2026');
    assert.equal(SEED_EVENT_DETAIL.timeWindow, '13:00 – 17:00');
    assert.equal(SEED_EVENT_DETAIL.location, 'Indiranagar, Bengaluru');

    // Overview
    assert.equal(SEED_EVENT_DETAIL.overview.requester, 'Harbor Legal');
    assert.equal(SEED_EVENT_DETAIL.overview.provider, 'Northwind Events');
    assert.equal(
      SEED_EVENT_DETAIL.overview.scope,
      'Projector, 2 wireless mics, on-site technician'
    );
    assert.equal(SEED_EVENT_DETAIL.overview.price, 152000);
    assert.equal(formatINR(SEED_EVENT_DETAIL.overview.price), '₹1,52,000');

    // Timeline steps
    assert.equal(SEED_EVENT_DETAIL.timeline.length, 5);
    assert.equal(SEED_EVENT_DETAIL.timeline[0].label, 'Request posted');
    assert.equal(SEED_EVENT_DETAIL.timeline[0].status, 'completed');
    assert.equal(SEED_EVENT_DETAIL.timeline[2].label, 'Deposit paid');
    assert.equal(SEED_EVENT_DETAIL.timeline[2].status, 'completed');
    assert.equal(SEED_EVENT_DETAIL.timeline[3].label, 'Event day');
    assert.equal(SEED_EVENT_DETAIL.timeline[3].status, 'active');
    assert.equal(SEED_EVENT_DETAIL.timeline[4].label, 'Final invoice and review');
    assert.equal(SEED_EVENT_DETAIL.timeline[4].status, 'pending');

    // Attendees
    assert.equal(SEED_EVENT_DETAIL.attendees.length, 3);
    const rahul = SEED_EVENT_DETAIL.attendees.find((a) => a.name.includes('Rahul'));
    assert.ok(rahul);
    assert.equal(rahul.role, 'lead technician');
    assert.equal(rahul.status, 'Accepted');

    const anita = SEED_EVENT_DETAIL.attendees.find((a) => a.name.includes('Anita'));
    assert.ok(anita);
    assert.equal(anita.status, 'Awaiting');

    // Payment
    assert.equal(SEED_EVENT_DETAIL.payment.depositAmount, 76000);
    assert.equal(SEED_EVENT_DETAIL.payment.depositStatus, 'paid');
    assert.equal(SEED_EVENT_DETAIL.payment.balanceAmount, 76000);
    assert.equal(SEED_EVENT_DETAIL.payment.balanceStatus, 'due after event');

    // Files
    assert.equal(SEED_EVENT_DETAIL.files.length, 2);
    assert.ok(SEED_EVENT_DETAIL.files.some((f) => f.name === 'Venue plan.pdf'));
    assert.ok(SEED_EVENT_DETAIL.files.some((f) => f.name === 'Power requirements.docx'));

    // Conversation preview
    assert.equal(
      SEED_EVENT_DETAIL.conversation.lastMessage,
      'Can you confirm power requirements?'
    );
  });

  it('marks event complete and transitions timeline to final invoice review', () => {
    const completed = markEventComplete(SEED_EVENT_DETAIL);
    assert.equal(completed.status, 'Completed');
    const eventDayStep = completed.timeline.find((s) => s.id === 'step-4');
    const finalStep = completed.timeline.find((s) => s.id === 'step-5');
    assert.equal(eventDayStep?.status, 'completed');
    assert.equal(finalStep?.status, 'active');
    assert.equal(completed.payment.balanceStatus, 'invoiced');
  });

  it('proposes reschedule to the other party without unilateral change (PDF rule)', () => {
    const proposed = proposeReschedule(
      SEED_EVENT_DETAIL,
      'Dec 6, 2026',
      '14:00 – 18:00',
      'Venue availability shifted by 2 hours'
    );
    assert.equal(proposed.status, 'Reschedule Proposed');
    assert.equal(proposed.rescheduleProposal?.proposedDate, 'Dec 6, 2026');
    assert.equal(proposed.rescheduleProposal?.proposedTime, '14:00 – 18:00');
    assert.equal(proposed.rescheduleProposal?.proposedBy, 'Northwind Events');
  });

  it('enforces cancellation policy guardrails and retains non-refundable deposit', () => {
    const cancelled = cancelEvent(
      SEED_EVENT_DETAIL,
      'Client cancelled offsite meeting'
    );
    assert.equal(cancelled.status, 'Cancelled');
    assert.ok(cancelled.cancellationNotice);
    assert.match(cancelled.cancellationNotice.depositPolicyNote, /50% deposit/);
    assert.match(cancelled.cancellationNotice.depositPolicyNote, /non-refundable/);
  });

  it('supports adding attachments and updating attendee confirmations', () => {
    const withFile = addEventFile(SEED_EVENT_DETAIL, 'Stage-dimensions.pdf', '3.1 MB');
    assert.equal(withFile.files.length, 3);
    assert.equal(withFile.files[2].name, 'Stage-dimensions.pdf');

    const withUpdatedAttendee = updateAttendeeStatus(
      SEED_EVENT_DETAIL,
      'att-2',
      'Accepted'
    );
    const anita = withUpdatedAttendee.attendees.find((a) => a.id === 'att-2');
    assert.equal(anita?.status, 'Accepted');
  });

  it('generates GPS Google Maps navigation, phone dialer, and voice summary for accessible navigation', () => {
    const mapsUrl = generateEventGoogleMapsUrl(SEED_EVENT_DETAIL.location, SEED_EVENT_DETAIL.title);
    assert.ok(mapsUrl.startsWith('https://www.google.com/maps/search/?api=1&query='));
    assert.ok(mapsUrl.includes(encodeURIComponent('Indiranagar, Bengaluru')));

    const phoneUrl = generateEventPhoneUrl('+91 98450 12345');
    assert.equal(phoneUrl, 'tel:+919845012345');

    const voiceSummary = getEventReadAloudSummary(SEED_EVENT_DETAIL);
    assert.ok(voiceSummary.includes('Client briefing AV setup'));
    assert.ok(voiceSummary.includes('Harbor Legal'));
    assert.ok(voiceSummary.includes('Indiranagar, Bengaluru'));
    assert.ok(voiceSummary.includes('Dec 4, 2026'));
  });
});
