import React from 'react';
import { View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity, Alert, Image } from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { useTasks } from '../../database/TasksContext';
import { TaskStatus, TaskPriority, Attachment } from '../../types';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import { AddTaskSheet } from '../../components/Tasks/AddTaskSheet';
import { BottomSheetModal } from '@gorhom/bottom-sheet';

export default function TaskDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { tasks, updateTask, deleteTask } = useTasks();
  const bottomSheetRef = React.useRef<BottomSheetModal>(null);

  const task = tasks.find(t => t.id === id);

  const handleDelete = () => {
    Alert.alert('Delete Task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        if (task) {
          await deleteTask(task.id);
          router.back();
        }
      }}
    ]);
  };

  if (!task) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Task not found.</Text>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const toggleStatus = async () => {
    await updateTask({
      ...task,
      status: task.status === TaskStatus.Pending ? TaskStatus.Completed : TaskStatus.Pending
    });
  };

  const toggleSubtask = async (subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => 
      st.id === subtaskId ? { ...st, isDoneBox: !st.isDoneBox } : st
    );
    await updateTask({ ...task, subtasks: updatedSubtasks });
  };

  const getDomain = (url: string) => {
    try {
      let u = url;
      if (!u.startsWith('http://') && !u.startsWith('https://')) {
        u = 'https://' + u;
      }
      return new URL(u).hostname.replace('www.', '');
    } catch (e) {
      return url;
    }
  };

  const getYoutubeId = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return (match && match[2].length === 11) ? match[2] : null;
  };

  const openUrl = async () => {
    if (!task.urlLink) return;
    let u = task.urlLink;
    if (!u.startsWith('http')) u = 'https://' + u;
    
    if (await Linking.canOpenURL(u)) {
      await Linking.openURL(u);
    } else {
      alert('Cannot open URL');
    }
  };

  const getAttachmentIcon = (type: string) => {
    if (type.includes('pdf')) return 'document-text';
    if (type.includes('image')) return 'image';
    return 'document';
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <Stack.Screen options={{ title: 'Task Details' }} />
      <ScrollView contentContainerStyle={styles.container}>
        
        {/* Header - Badges */}
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => router.back()} style={styles.navBack}>
             <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </TouchableOpacity>
          <View style={styles.badgeRow}>
            <TouchableOpacity onPress={() => bottomSheetRef.current?.present()} style={styles.iconBtn}>
               <Ionicons name="pencil" size={20} color="#3B82F6" />
            </TouchableOpacity>
            <TouchableOpacity onPress={handleDelete} style={styles.iconBtn}>
               <Ionicons name="trash-outline" size={20} color="#EF4444" />
            </TouchableOpacity>
            <View style={[styles.priorityBadge, { backgroundColor: task.priority === TaskPriority.High ? '#FEE2E2' : '#F1F5F9' }]}>
               <Text style={[styles.badgeText, { color: task.priority === TaskPriority.High ? '#EF4444' : '#64748B' }]}>{task.priority}</Text>
            </View>
            <TouchableOpacity onPress={toggleStatus} style={[styles.statusBadge, { backgroundColor: task.status === TaskStatus.Completed ? '#DCFCE7' : '#FEF9C3' }]}>
               <Text style={[styles.badgeText, { color: task.status === TaskStatus.Completed ? '#16A34A' : '#CA8A04' }]}>{task.status}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Body */}
        <Text style={styles.dateText}>Added on {new Date(task.createdAt).toLocaleDateString()}</Text>
        <Text style={styles.title}>{task.title}</Text>
        
        {task.description ? (
          <Text style={styles.description}>{task.description}</Text>
        ) : null}

        <View style={styles.metadataSection}>
           <Text style={styles.metadataLabel}>Tag: <Text style={styles.metadataValue}>{task.tag}</Text></Text>
           <Text style={styles.metadataLabel}>Deadline: <Text style={styles.metadataValue}>{new Date(task.dueDate).toLocaleDateString()}</Text></Text>
        </View>

        {/* Link Preview */}
        {task.urlLink ? (() => {
          const ytId = getYoutubeId(task.urlLink);
          return (
            <TouchableOpacity style={styles.linkCard} onPress={openUrl}>
              {ytId ? (
                 <Image source={{ uri: `https://img.youtube.com/vi/${ytId}/hqdefault.jpg` }} style={styles.ytThumb} />
              ) : (
                <View style={styles.linkIconBg}>
                  <Ionicons name="link" size={20} color="#3B82F6" />
                </View>
              )}
              <View style={styles.linkContent}>
                <Text style={styles.linkTitle} numberOfLines={1}>{getDomain(task.urlLink)}</Text>
                <Text style={styles.linkUrl} numberOfLines={1}>{task.urlLink}</Text>
              </View>
              <Ionicons name="open-outline" size={20} color="#94A3B8" />
            </TouchableOpacity>
          );
        })() : null}

        {/* Subtasks */}
        {task.subtasks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Subtasks</Text>
            {task.subtasks.map((st) => (
              <TouchableOpacity key={st.id} style={styles.subtaskRow} onPress={() => toggleSubtask(st.id)}>
                <Ionicons 
                  name={st.isDoneBox ? "checkbox" : "square-outline"} 
                  size={24} 
                  color={st.isDoneBox ? "#16A34A" : "#94A3B8"} 
                />
                <Text style={[styles.subtaskText, st.isDoneBox && styles.subtaskTextDone]}>{st.text}</Text>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Attachments Grid */}
        {task.attachments.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Attachments</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.attachmentGrid}>
              {task.attachments.map((file: Attachment) => (
                 <View key={file.id} style={styles.attachmentCard}>
                    <Ionicons name={getAttachmentIcon(file.type) as any} size={32} color="#0F172A" />
                    <Text style={styles.attachmentName} numberOfLines={2}>{file.name}</Text>
                 </View>
              ))}
            </ScrollView>
          </View>
        )}

      </ScrollView>
      <AddTaskSheet ref={bottomSheetRef} initialTask={task} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#FFF' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 18, color: '#EF4444', fontWeight: 'bold' },
  backBtn: { marginTop: 20, padding: 15, backgroundColor: '#0F172A', borderRadius: 8 },
  backBtnText: { color: '#FFF', fontWeight: '600' },
  
  container: { padding: 20, paddingBottom: 60 },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  navBack: { padding: 5 },
  badgeRow: { flexDirection: 'row', gap: 8 },
  iconBtn: { paddingHorizontal: 10, paddingVertical: 6, justifyContent: 'center' },
  priorityBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  statusBadge: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  badgeText: { fontSize: 12, fontWeight: '800', textTransform: 'uppercase' },

  dateText: { fontSize: 13, color: '#94A3B8', fontWeight: '500', marginBottom: 8 },
  title: { fontSize: 32, fontWeight: '900', color: '#0F172A', marginBottom: 15 },
  description: { fontSize: 16, color: '#475569', lineHeight: 24, marginBottom: 20 },
  
  metadataSection: {
    backgroundColor: '#F8FAFC', padding: 15, borderRadius: 12, marginBottom: 20,
    flexDirection: 'row', gap: 20,
  },
  metadataLabel: { fontSize: 14, color: '#64748B', fontWeight: '600' },
  metadataValue: { color: '#0F172A', fontWeight: '800' },

  linkCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#EFF6FF',
    padding: 15, borderRadius: 16, marginBottom: 25,
    borderWidth: 1, borderColor: '#DBEAFE',
  },
  linkIconBg: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#DBEAFE',
    justifyContent: 'center', alignItems: 'center', marginRight: 15,
  },
  ytThumb: {
    width: 80, height: 45, borderRadius: 8, marginRight: 15, backgroundColor: '#000',
  },
  linkContent: { flex: 1 },
  linkTitle: { fontSize: 16, fontWeight: '700', color: '#1E3A8A', marginBottom: 2 },
  linkUrl: { fontSize: 12, color: '#60A5FA' },

  section: { marginBottom: 30 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 15 },
  subtaskRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  subtaskText: { fontSize: 16, color: '#334155', marginLeft: 10, flex: 1 },
  subtaskTextDone: { textDecorationLine: 'line-through', color: '#94A3B8' },
  subtaskHint: { fontSize: 12, color: '#CBD5E1', fontStyle: 'italic', marginTop: 5 },

  attachmentGrid: { flexDirection: 'row' },
  attachmentCard: {
    width: 100, height: 110, backgroundColor: '#F1F5F9', borderRadius: 12,
    justifyContent: 'center', alignItems: 'center', marginRight: 15,
    padding: 10, borderWidth: 1, borderColor: '#E2E8F0',
  },
  attachmentName: {
    fontSize: 12, fontWeight: '600', color: '#475569', textAlign: 'center', marginTop: 10,
  },
});
