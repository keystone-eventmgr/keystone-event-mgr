/**
 * B2B Data Table Component (Desktop, Tablet & Mobile Table View)
 * Supports sortable column headers, click-to-row drawer inspection,
 * responsive horizontal scrolling, and custom cell renderers.
 */
import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';

export type SortOrder = 'asc' | 'desc';

export interface ColumnDef<T> {
  key: string;
  header: string;
  width?: number;
  sortable?: boolean;
  align?: 'left' | 'center' | 'right';
  render: (item: T) => React.ReactNode;
  sortValue?: (item: T) => string | number | Date;
}

export interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  keyExtractor: (item: T) => string;
  onRowClick?: (item: T) => void;
  emptyMessage?: string;
  initialSortKey?: string;
  initialSortOrder?: SortOrder;
}

export function DataTable<T>({
  data,
  columns,
  keyExtractor,
  onRowClick,
  emptyMessage = 'No records found.',
  initialSortKey,
  initialSortOrder = 'asc',
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | undefined>(initialSortKey);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSortOrder);

  const handleHeaderPress = (col: ColumnDef<T>) => {
    if (!col.sortable) return;
    if (sortKey === col.key) {
      setSortOrder(prev => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(col.key);
      setSortOrder('asc');
    }
  };

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const activeCol = columns.find(c => c.key === sortKey);
    if (!activeCol) return data;

    return [...data].sort((a, b) => {
      let valA: string | number | Date = (a as unknown as Record<string, unknown>)[sortKey] as string | number | Date;
      let valB: string | number | Date = (b as unknown as Record<string, unknown>)[sortKey] as string | number | Date;

      if (activeCol.sortValue) {
        valA = activeCol.sortValue(a);
        valB = activeCol.sortValue(b);
      }

      if (valA === valB) return 0;
      if (valA === undefined || valA === null) return 1;
      if (valB === undefined || valB === null) return -1;

      const factor = sortOrder === 'asc' ? 1 : -1;
      if (typeof valA === 'number' && typeof valB === 'number') {
        return (valA - valB) * factor;
      }
      return String(valA).localeCompare(String(valB)) * factor;
    });
  }, [data, sortKey, sortOrder, columns]);

  return (
    <View style={styles.tableCard}>
      <ScrollView horizontal showsHorizontalScrollIndicator={true}>
        <View style={styles.tableContainer}>
          {/* Table Header */}
          <View style={styles.headerRow}>
            {columns.map(col => {
              const isSorted = sortKey === col.key;
              const colWidth = col.width || 140;
              return (
                <TouchableOpacity
                  key={col.key}
                  style={[
                    styles.headerCell,
                    { width: colWidth },
                    col.align === 'center' && styles.alignCenter,
                    col.align === 'right' && styles.alignRight,
                  ]}
                  onPress={() => handleHeaderPress(col)}
                  disabled={!col.sortable}
                  activeOpacity={col.sortable ? 0.7 : 1}
                >
                  <Text style={[styles.headerCellText, isSorted && styles.headerCellTextActive]}>
                    {col.header}
                  </Text>
                  {col.sortable && (
                    <Text style={styles.sortIndicator}>
                      {isSorted ? (sortOrder === 'asc' ? ' ▲' : ' ▼') : ' ⇵'}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Table Body */}
          {sortedData.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyText}>{emptyMessage}</Text>
            </View>
          ) : (
            sortedData.map((item, index) => {
              const key = keyExtractor(item);
              const isEven = index % 2 === 0;
              return (
                <TouchableOpacity
                  key={key}
                  style={[
                    styles.bodyRow,
                    isEven ? styles.bodyRowEven : styles.bodyRowOdd,
                    onRowClick && styles.bodyRowClickable,
                  ]}
                  onPress={() => onRowClick && onRowClick(item)}
                  disabled={!onRowClick}
                  activeOpacity={0.7}
                >
                  {columns.map(col => {
                    const colWidth = col.width || 140;
                    return (
                      <View
                        key={`${key}-${col.key}`}
                        style={[
                          styles.bodyCell,
                          { width: colWidth },
                          col.align === 'center' && styles.alignCenter,
                          col.align === 'right' && styles.alignRight,
                        ]}
                      >
                        {col.render(item)}
                      </View>
                    );
                  })}
                </TouchableOpacity>
              );
            })
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  tableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1,
    marginVertical: 12,
  },
  tableContainer: {
    minWidth: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: '#1A2232',
    borderBottomWidth: 2,
    borderBottomColor: '#2A364F',
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  headerCell: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  headerCellText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  headerCellTextActive: {
    color: '#F5A623',
  },
  sortIndicator: {
    fontSize: 10,
    color: '#F5A623',
    marginLeft: 4,
  },
  bodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingVertical: 13,
    paddingHorizontal: 8,
  },
  bodyRowEven: {
    backgroundColor: '#FFFFFF',
  },
  bodyRowOdd: {
    backgroundColor: '#F8FAFC',
  },
  bodyRowClickable: {
    // web cursor pointer
  },
  bodyCell: {
    paddingHorizontal: 10,
    justifyContent: 'center',
  },
  alignCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  alignRight: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: 14,
    color: '#64748B',
  },
});
