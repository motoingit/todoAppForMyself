import React, { useRef, useState, useMemo } from 'react';
import { View, Text, StyleSheet, SafeAreaView, TouchableOpacity, FlatList } from 'react-native';
import { Link } from 'expo-router';
import { useTasks } from '../../database/TasksContext';
import DonutChart from '../../components/Dashboard/DonutChart';
import FilterBar, { FILTER_TABS } from '../../components/Dashboard/FilterBar';
import { AddTaskSheet } from '../../components/Tasks/AddTaskSheet';
import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { TaskStatus, TaskTag, TaskPriority } from '../../types';
import { Ionicons } from '@expo/vector-icons';

export default function DashboardScreen() {
  const { tasks, isLoading, updateTask } = useTasks();
  const [activeTab, setActiveTab] = useState(FILTER_TABS[0]);
  const bottomSheetRef = useRef<BottomSheetModal>(null);

  const toggleTaskStatus = async (item: any) => {
    await updateTask({
      ...item,
      status: item.status === TaskStatus.Pending ? TaskStatus.Completed : TaskStatus.Pending
    });
  };

  const openSheet = () => {
    bottomSheetRef.current?.present();
  };

  const filteredTasks = useMemo(() => {
    if (activeTab === 'Today') {
      const today = new Date().toDateString();
      return tasks.filter(t => new Date(t.dueDate).toDateString() === today);
    }
    if (activeTab === 'Top Priority') {
      return tasks.filter(t => t.priority === TaskPriority.High && t.status === TaskStatus.Pending);
    }
    if (activeTab === 'College') return tasks.filter(t => t.tag === TaskTag.College);
    if (activeTab === 'Personal') return tasks.filter(t => t.tag === TaskTag.Personal);
    
    // "Recently Added" or Fallback pending tasks
    return tasks.filter(t => t.status === TaskStatus.Pending);
  }, [tasks, activeTab]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Dashboard</Text>
        </View>

        <View style={{ flex: 1 }}>
          <FlatList
            data={filteredTasks}
            keyExtractor={item => item.id}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <>
                <DonutChart />
                <FilterBar activeTab={activeTab} onTabPress={setActiveTab} />
                <View style={styles.listHeader}>
                  <Text style={styles.listHeaderText}>{activeTab} Tasks</Text>
                  <Text style={styles.countBadge}>{filteredTasks.length}</Text>
                </View>
              </>
            }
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
                    <Text style={[styles.taskTitle, item.status === TaskStatus.Completed && { textDecorationLine: 'line-through', color: '#94A3B8' }]}>{item.title}</Text>
                    <Text style={styles.taskTag}>{item.tag} • Due: {new Date(item.dueDate).toLocaleDateString()}</Text>
                  </View>
                  <View style={[styles.priorityBadge, { backgroundColor: item.priority === TaskPriority.High ? '#FEE2E2' : '#F1F5F9' }]}>
                    <Text style={[styles.priorityText, { color: item.priority === TaskPriority.High ? '#EF4444' : '#64748B' }]}>{item.priority}</Text>
                  </View>
                </TouchableOpacity>
              </Link>
            )}
            ListEmptyComponent={
              <Text style={styles.emptyText}>No tasks found in this view.</Text>
            }
          />
        </View>

        {/* Floating Action Button */}
        <TouchableOpacity style={styles.fab} onPress={openSheet}>
          <Text style={styles.fabIcon}>+</Text>
        </TouchableOpacity>

        <AddTaskSheet ref={bottomSheetRef} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  container: {
    flex: 1,
    paddingTop: 40,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: '800',
    color: '#0F172A',
  },
  listContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 15,
  },
  listHeaderText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1E293B',
  },
  countBadge: {
    marginLeft: 10,
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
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
    shadowOpacity: 0.03,
    shadowRadius: 5,
    elevation: 2,
  },
  taskInfo: {
    flex: 1,
  },
  taskTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#0F172A',
    marginBottom: 4,
  },
  taskTag: {
    fontSize: 12,
    color: '#64748B',
  },
  priorityBadge: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  priorityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    color: '#94A3B8',
    marginTop: 20,
    fontStyle: 'italic',
  },
  fab: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    width: 60,
    height: 60,
    backgroundColor: '#3B82F6',
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#3B82F6',
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 5,
  },
  fabIcon: {
    fontSize: 32,
    color: '#FFF',
    fontWeight: '300',
    marginTop: -4,
  },
});
