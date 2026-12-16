/**
 * Bookings List Screen
 */
import { Text, View, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { Stack, router } from 'expo-router';
import { useState } from 'react';
import { Booking } from '@/types';
import { useTranslation } from '@/lib/useTranslation';

const mockBookings: Booking[] = [
  { id: 'b1', providerId: 'p1', partnerId: 'user-001', date: new Date('2026-11-20'), startTime: '10:00', endTime: '12:00', status: 'confirmed', totalAmount: 200, createdAt: new Date(), updatedAt: new Date() },
  { id: 'b2', providerId: 'p2', partnerId: 'user-001', date: new Date('2026-11-22'), startTime: '14:00', endTime: '17:00', status: 'pending', totalAmount: 350, createdAt: new Date(), updatedAt: new Date() },
];

export default function BookingsScreen() {
  const [bookings] = useState<Booking[]>(mockBookings);
  const { t, formatDate: formatLocDate, tl } = useTranslation();

  const formatDate = (date: Date) => formatLocDate(date);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed': return '#28a745';
      case 'pending': return '#ffc107';
      case 'cancelled': return '#dc3545';
      case 'completed': return '#17a2b8';
      default: return '#666';
    }
  };

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: t('screen.bookings') }} />
      
      {bookings.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>{tl('No bookings yet')}</Text>
        </View>
      ) : (
        <FlatList
          data={bookings}
          keyExtractor={item => item.id}
          contentContainerStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.card}
              onPress={() => router.push('/(auth)/event-detail' as any)}
              activeOpacity={0.8}
            >
              <View style={styles.cardHeader}>
                <Text style={styles.cardTitle}>{formatDate(item.date)}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                  <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
                </View>
              </View>
              <Text style={styles.cardDetail}>{item.startTime} - {item.endTime}</Text>
              <Text style={styles.cardDetail}>Total: ${item.totalAmount}</Text>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 16 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#999', fontSize: 16 },
  card: { backgroundColor: '#f8f9fa', borderRadius: 8, padding: 16 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  cardTitle: { fontSize: 16, fontWeight: '600' },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: '500' },
  cardDetail: { fontSize: 14, color: '#666' },
});