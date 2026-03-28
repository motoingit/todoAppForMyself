import React, { useState, useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { useTasks } from '../../database/TasksContext';
import { TaskStatus, TaskPriority, PrioritizedTask } from '../../types';
import { Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

type SortView = 'Priority Stack' | 'Pending' | 'Completed Tasks';
const VIEWS: SortView[] = ['Priority Stack', 'Pending', 'Completed Tasks'];

export default function MasterListScreen() {
  const { tasks, updateTask } = useTasks();
  const [activeView, setActiveView] = useState<SortView>('Priority Stack');

  const toggleTaskStatus = async (item: PrioritizedTask) => {
    await updateTask({
      ...item,
      status: item.status === TaskStatus.Pending ? TaskStatus.Completed : TaskStatus.Pending
    });
  };

  const filteredData = useMemo(() => {
    if (activeView === 'Completed Tasks') {
      return tasks.filter(t => t.status === TaskStatus.Completed);
    }
    
    const pendingTasks = tasks.filter(t => t.status === TaskStatus.Pending);
    
    if (activeView === 'Priority Stack') {
      // Already sorted by the Context Provider's custom Priority alg
      return pendingTasks;
    }
    
    if (activeView === 'Pending') {
      // purely Recent Order
      return [...pendingTasks].sort((a, b) => 
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
    }
    
    return pendingTasks;
  }, [tasks, activeView]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>All Tasks</Text>
        </View>

        <View style={styles.tabContainer}>
          {VIEWS.map((view) => (
            <TouchableOpacity
              key={view}
              onPress={() => setActiveView(view)}
              style={[styles.tabBtn, activeView === view && styles.tabBtnActive]}
            >
              <Text style={[styles.tabText, activeView === view && styles.tabTextActive]}>
                {view}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.listWrapper}>
          <FlashList
            data={filteredData}
            keyExtractor={(item) => item.id}
            estimatedItemSize={85}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => (
              <Link href={`/task/${item.id}`} asChild>
                <TouchableOpacity style={styles.taskCard}>
                  <TouchableOpacity onPress={() => toggleTaskStatus(item)} style={{ marginRight: 15 }}>
                     <Ionicons 
                       name={item.status === TaskStatus.Completed ? "checkmark-circle" : "ellipse-outline"} 
                       size={28} 
                       color={item.status === TaskStatus.Completed ? "#16A34A" : "#CBD5E1"} 
                     />
                  </TouchableOpacity>
                  <View style={styles.taskInfo}>
                    <Text style={[styles.taskTitle, item.status === TaskStatus.Completed && { textDecorationLine: 'line-through', color: '#94A3B8' }]} numberOfLines={1}>{item.title}</Text>
                    <View style={styles.badgeRow}>
                      <View style={[styles.priorityBadge, { backgroundColor: item.priority === TaskPriority.High ? '#FEE2E2' : '#F1F5F9' }]}>
                         <Text style={[styles.badgeText, { color: item.priority === TaskPriority.High ? '#EF4444' : '#64748B' }]}>{item.priority}</Text>
                      </View>
                      <View style={[styles.statusBadge, { backgroundColor: item.status === TaskStatus.Completed ? '#DCFCE7' : '#FEF9C3' }]}>
                         <Text style={[styles.badgeText, { color: item.status === TaskStatus.Completed ? '#16A34A' : '#CA8A04' }]}>{item.status}</Text>
                      </View>
                    </View>
                  </View>
                  <Text style={styles.dateText}>{new Date(item.dueDate).toLocaleDateString()}</Text>
                </TouchableOpacity>
              </Link>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>Nothing here!</Text>
            }
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#F8FAFC' },
  container: { flex: 1, paddingTop: 20 },
  header: { paddingHorizontal: 20, marginBottom: 15 },
  title: { fontSize: 28, fontWeight: '800', color: '#0F172A' },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 10,
    gap: 8,
  },
  tabBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
    flex: 1,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: '#0F172A',
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFF',
  },
  listWrapper: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
    paddingTop: 10,
  },
  taskCard: {
    backgroundColor: '#FFF',
    padding: 16,
    borderRadius: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  taskInfo: {
    flex: 1,
    marginRight: 10,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1E293B',
    marginBottom: 8,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 },
  badgeText: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  dateText: {
    fontSize: 12,
    color: '#94A3B8',
    fontWeight: '500',
  },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 40,
    fontStyle: 'italic',
  },
});
