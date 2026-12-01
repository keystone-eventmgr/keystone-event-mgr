import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { requestsApi } from '../src/lib/requests.ts';

describe('Service Requests & Work Orders API', () => {
  const targetDate = new Date('2026-11-18T00:00:00');

  it('retrieves service requests and work orders for a specific date', async () => {
    const list = await requestsApi.getRequestsByDate(targetDate);
    assert.equal(Array.isArray(list), true);
    assert.ok(list.length >= 2);
    assert.ok(list.some(r => r.type === 'incoming'));
    assert.ok(list.some(r => r.type === 'work_order'));
  });

  it('accepts an incoming service request and attaches booking ID', async () => {
    const updated = await requestsApi.respondToRequest('req-103', 'accept', 'b-auto-99');
    assert.equal(updated.status, 'accepted');
    assert.equal(updated.bookingId, 'b-auto-99');
  });

  it('declines a service request successfully', async () => {
    const updated = await requestsApi.respondToRequest('req-104', 'reject');
    assert.equal(updated.status, 'rejected');
  });

  it('creates and attaches a new work order for required vendor services', async () => {
    const newWorkOrder = await requestsApi.createWorkOrder({
      providerId: 'network-broadcast',
      requesterId: 'user-001',
      serviceName: 'Stage Backline & Drum Kit Rental',
      category: 'Audio Equipment',
      date: targetDate,
      startTime: '12:00',
      endTime: '15:00',
      estimatedAmount: 350,
      message: 'Need 5-piece DW drum kit and Ampeg bass amplifier delivered to stage.',
    });

    assert.ok(newWorkOrder.id.startsWith('wo_'));
    assert.equal(newWorkOrder.status, 'open');
    assert.equal(newWorkOrder.type, 'work_order');
    assert.equal(newWorkOrder.serviceName, 'Stage Backline & Drum Kit Rental');

    const updatedList = await requestsApi.getRequestsByDate(targetDate);
    assert.ok(updatedList.some(r => r.id === newWorkOrder.id));
  });
});
