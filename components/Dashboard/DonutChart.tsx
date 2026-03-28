import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { G, Circle, Path } from 'react-native-svg';
import { useTasks } from '../../database/TasksContext';
import { TaskStatus, TaskPriority, TaskTag } from '../../types';

export default function DonutChart() {
  const { tasks } = useTasks();

  const pendingTasks = tasks.filter(t => t.status === TaskStatus.Pending);
  const totalPending = pendingTasks.length;
  const highPriorityCount = pendingTasks.filter(t => t.priority === TaskPriority.High).length;

  // Breakdown by tag
  const ratios = {
    [TaskTag.College]: pendingTasks.filter(t => t.tag === TaskTag.College).length,
    [TaskTag.Personal]: pendingTasks.filter(t => t.tag === TaskTag.Personal).length,
    [TaskTag.Work]: pendingTasks.filter(t => t.tag === TaskTag.Work).length,
    [TaskTag.Fitness]: pendingTasks.filter(t => t.tag === TaskTag.Fitness).length,
  };

  const radius = 60;
  const strokeWidth = 15;
  const halfCircle = radius + strokeWidth;
  const circumference = 2 * Math.PI * radius;

  // Colors per tag
  const colors = {
    [TaskTag.College]: '#FF6B6B',
    [TaskTag.Personal]: '#4D96FF',
    [TaskTag.Work]: '#6BCB77',
    [TaskTag.Fitness]: '#FFD93D',
  };

  let startOffset = 0;

  return (
    <View style={styles.container}>
      {totalPending === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyText}>All caught up!</Text>
        </View>
      ) : (
        <View style={styles.chartWrapper}>
          <Svg width={halfCircle * 2} height={halfCircle * 2} viewBox={`0 0 ${halfCircle * 2} ${halfCircle * 2}`}>
            <G rotation="-90" origin={`${halfCircle}, ${halfCircle}`}>
              {/* Background circle */}
              <Circle
                cx="50%"
                cy="50%"
                r={radius}
                fill="transparent"
                stroke="#E2E8F0"
                strokeWidth={strokeWidth}
              />
              {/* Data circles */}
              {Object.entries(ratios).map(([tag, count]) => {
                if (count === 0) return null;
                const strokeDasharray = `${(count / totalPending) * circumference} ${circumference}`;
                const strokeDashoffset = -startOffset;
                startOffset += (count / totalPending) * circumference;

                return (
                  <Circle
                    key={tag}
                    cx="50%"
                    cy="50%"
                    r={radius}
                    fill="transparent"
                    stroke={colors[tag as TaskTag]}
                    strokeWidth={strokeWidth}
                    strokeDasharray={strokeDasharray}
                    strokeDashoffset={strokeDashoffset}
                    strokeLinecap="round"
                  />
                );
              })}
            </G>
          </Svg>
          <View style={styles.centerLabel}>
            <Text style={styles.countText}>{totalPending}</Text>
            <Text style={styles.subText}>Pending</Text>
            {highPriorityCount > 0 && (
              <Text style={styles.alertText}>{highPriorityCount} High Pri</Text>
            )}
          </View>
        </View>
      )}

      {/* Legend */}
      <View style={styles.legend}>
        {Object.entries(ratios).map(([tag, count]) => {
          if (count === 0) return null;
          return (
            <View key={tag} style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: colors[tag as TaskTag] }]} />
              <Text style={styles.legendText}>{tag}</Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#fff',
    borderRadius: 20,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 3,
    marginBottom: 20,
    alignItems: 'center',
  },
  emptyState: {
    height: 150,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    color: '#94A3B8',
    fontWeight: '500',
  },
  chartWrapper: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  centerLabel: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  countText: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1E293B',
  },
  subText: {
    fontSize: 12,
    color: '#64748B',
    textTransform: 'uppercase',
    fontWeight: '600',
  },
  alertText: {
    fontSize: 10,
    color: '#EF4444',
    fontWeight: '700',
    marginTop: 2,
  },
  legend: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    marginTop: 20,
    gap: 15,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
    color: '#475569',
    fontWeight: '500',
  },
});
