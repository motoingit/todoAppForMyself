import React, { useState, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Platform } from 'react-native';
import { BottomSheetModal, BottomSheetBackdrop, BottomSheetTextInput, BottomSheetScrollView } from '@gorhom/bottom-sheet';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as DocumentPicker from 'expo-document-picker';
import * as crypto from 'expo-crypto';
import { useTasks } from '../../database/TasksContext';
import { Task, TaskPriority, TaskTag, TaskStatus, Subtask, Attachment } from '../../types';

interface AddTaskSheetProps {
  initialTask?: Task;
  onDismiss?: () => void;
}

export const AddTaskSheet = React.forwardRef<BottomSheetModal, AddTaskSheetProps>(({ initialTask, onDismiss }, ref) => {
  const { addTask, updateTask } = useTasks();
  const snapPoints = useMemo(() => ['60%', '90%'], []);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.Medium);
  const [tag, setTag] = useState<TaskTag>(TaskTag.Personal);
  const [dueDate, setDueDate] = useState<Date>(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [urlLink, setUrlLink] = useState('');
  
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [focusedSubtaskId, setFocusedSubtaskId] = useState<string | null>(null);

  React.useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description || '');
      setPriority(initialTask.priority);
      setTag(initialTask.tag);
      setDueDate(new Date(initialTask.dueDate));
      setUrlLink(initialTask.urlLink || '');
      setSubtasks(initialTask.subtasks || []);
      setAttachments(initialTask.attachments || []);
    }
  }, [initialTask]);

  // Backdrop so user can tap outside to dismiss
  const renderBackdrop = useCallback(
    (props: any) => <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} />,
    []
  );

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setPriority(TaskPriority.Medium);
    setTag(TaskTag.Personal);
    setDueDate(new Date());
    setUrlLink('');
    setSubtasks([]);
    setAttachments([]);
  };

  const submitTask = async () => {
    if (!title.trim()) return;

    if (initialTask) {
      await updateTask({
        ...initialTask,
        title,
        description,
        priority,
        tag,
        dueDate: dueDate.toISOString(),
        urlLink,
        subtasks,
        attachments,
      });
    } else {
      await addTask({
        title,
        description,
        priority,
        tag,
        dueDate: dueDate.toISOString(),
        urlLink,
        status: TaskStatus.Pending,
        subtasks,
        attachments,
      });
    }
    
    // @ts-ignore
    ref?.current?.dismiss();
    if (!initialTask) resetForm();
    onDismiss?.();
  };

  const handleAddSubtask = () => {
    const newId = crypto.randomUUID();
    setSubtasks([...subtasks, { id: newId, text: '', isDoneBox: false }]);
    setFocusedSubtaskId(newId);
  };

  const updateSubtask = (id: string, newText: string) => {
    setSubtasks(subtasks.map(s => s.id === id ? { ...s, text: newText } : s));
  };

  const removeSubtask = (id: string) => {
    setSubtasks(subtasks.filter(s => s.id !== id));
  };

  const pickDocument = async () => {
    if (attachments.length >= 3) {
      alert('Maximum 3 files allowed');
      return;
    }
    const result = await DocumentPicker.getDocumentAsync({ multiple: false });
    if (!result.canceled && result.assets && result.assets.length > 0) {
      const file = result.assets[0];
      setAttachments([...attachments, {
        id: crypto.randomUUID(),
        type: file.mimeType || 'unknown',
        uri: file.uri,
        name: file.name
      }]);
    }
  };

  const removeAttachment = (id: string) => {
    setAttachments(attachments.filter(a => a.id !== id));
  };

  return (
    <BottomSheetModal
      ref={ref}
      snapPoints={snapPoints}
      backdropComponent={renderBackdrop}
      keyboardBehavior="interactive"
      keyboardBlurBehavior="restore"
    >
      <BottomSheetScrollView contentContainerStyle={styles.container}>
        <Text style={styles.header}>{initialTask ? 'Edit Task' : 'New Task'}</Text>

        <BottomSheetTextInput
          style={styles.inputTitle}
          placeholder="Task Title..."
          value={title}
          onChangeText={setTitle}
        />
        
        <BottomSheetTextInput
          style={styles.inputDescription}
          placeholder="Optional description"
          multiline
          value={description}
          onChangeText={setDescription}
        />

        <BottomSheetTextInput
          style={styles.inputUrl}
          placeholder="Attach a Web Link (https://...)"
          value={urlLink}
          onChangeText={setUrlLink}
          autoCapitalize="none"
          keyboardType="url"
        />

        {/* Priority Segmented Control */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Priority</Text>
          <View style={styles.segmentedControl}>
            {Object.values(TaskPriority).map((p) => (
              <TouchableOpacity
                key={p}
                style={[styles.segmentBtn, priority === p && styles.segmentBtnActive]}
                onPress={() => setPriority(p as TaskPriority)}
              >
                <Text style={[styles.segmentText, priority === p && styles.segmentTextActive]}>{p}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Tag Segmented Control */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Tag</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {Object.values(TaskTag).map((t) => (
              <TouchableOpacity
                key={t}
                style={[styles.segmentBtn, tag === t && styles.segmentBtnActive]}
                onPress={() => setTag(t as TaskTag)}
              >
                <Text style={[styles.segmentText, tag === t && styles.segmentTextActive]}>{t}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Due Date Picker */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Due Date</Text>
          {Platform.OS === 'ios' ? (
            <DateTimePicker
              value={dueDate}
              mode="date"
              display="default"
              onChange={(e, date) => date && setDueDate(date)}
            />
          ) : (
            <>
              <TouchableOpacity style={styles.dateBtn} onPress={() => setShowDatePicker(true)}>
                <Text style={styles.dateText}>{dueDate.toLocaleDateString()}</Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={dueDate}
                  mode="date"
                  display="default"
                  onChange={(e, date) => {
                    setShowDatePicker(false);
                    if (date) setDueDate(date);
                  }}
                />
              )}
            </>
          )}
        </View>

        {/* Subtask Manager */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Subtasks</Text>
          {subtasks.map((st) => (
            <View key={st.id} style={styles.subtaskRow}>
              <View style={styles.subtaskDot} />
              <BottomSheetTextInput
                style={styles.subtaskInput}
                placeholder="Subtask..."
                value={st.text}
                onChangeText={(txt) => updateSubtask(st.id, txt)}
                autoFocus={st.id === focusedSubtaskId}
                onSubmitEditing={handleAddSubtask}
                returnKeyType="next"
              />
              <TouchableOpacity onPress={() => removeSubtask(st.id)} style={styles.removeBtn}>
                <Text style={styles.removeBtnText}>X</Text>
              </TouchableOpacity>
            </View>
          ))}
          <TouchableOpacity onPress={handleAddSubtask} style={styles.addSubtaskBtn}>
            <Text style={styles.addSubtaskText}>+ Add Subtask</Text>
          </TouchableOpacity>
        </View>

        {/* Attachments */}
        <View style={styles.section}>
          <Text style={styles.sectionLabel}>Attachments ({attachments.length}/3)</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
            {attachments.map((file) => (
              <View key={file.id} style={styles.attachmentView}>
                <Text style={styles.attachmentText} numberOfLines={1}>{file.name}</Text>
                <TouchableOpacity onPress={() => removeAttachment(file.id)}>
                  <Text style={styles.removeAttachmentX}>x</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
          <TouchableOpacity onPress={pickDocument} style={styles.attachBtn} disabled={attachments.length >= 3}>
            <Text style={styles.attachBtnText}>+ Attach File</Text>
          </TouchableOpacity>
        </View>

        {/* Submit */}
        <TouchableOpacity style={styles.submitBtn} onPress={submitTask}>
          <Text style={styles.submitBtnText}>{initialTask ? 'Save Changes' : 'Create Task'}</Text>
        </TouchableOpacity>
        <View style={{ height: 40 }} />
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
});

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },
  inputTitle: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 10,
    color: '#0F172A',
  },
  inputUrl: {
    fontSize: 16,
    color: '#3B82F6',
    backgroundColor: '#EFF6FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  inputDescription: {
    fontSize: 16,
    color: '#334155',
    marginBottom: 20,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  section: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#94A3B8',
    marginBottom: 10,
    textTransform: 'uppercase',
  },
  segmentedControl: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    paddingHorizontal: 15,
  },
  segmentBtnActive: {
    backgroundColor: '#FFF',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  segmentText: {
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#0F172A',
  },
  dateBtn: {
    backgroundColor: '#F1F5F9',
    padding: 15,
    borderRadius: 12,
  },
  dateText: {
    fontSize: 16,
    color: '#0F172A',
    fontWeight: '500',
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    paddingRight: 10,
  },
  subtaskDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#CBD5E1',
    marginHorizontal: 15,
  },
  subtaskInput: {
    flex: 1,
    paddingVertical: 12,
    fontSize: 16,
  },
  removeBtn: {
    padding: 10,
  },
  removeBtnText: {
    color: '#EF4444',
    fontWeight: 'bold',
  },
  addSubtaskBtn: {
    paddingVertical: 10,
  },
  addSubtaskText: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  attachBtn: {
    backgroundColor: '#EFF6FF',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderStyle: 'dashed',
  },
  attachBtnText: {
    color: '#2563EB',
    fontWeight: '600',
  },
  attachmentView: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 10,
  },
  attachmentText: {
    color: '#334155',
    marginRight: 8,
    maxWidth: 100,
  },
  removeAttachmentX: {
    color: '#EF4444',
    fontWeight: 'bold',
  },
  submitBtn: {
    backgroundColor: '#0F172A',
    padding: 16,
    borderRadius: 16,
    alignItems: 'center',
    marginTop: 10,
  },
  submitBtnText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '700',
  },
});
