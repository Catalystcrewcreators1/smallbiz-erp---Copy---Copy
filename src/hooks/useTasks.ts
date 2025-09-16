import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TasksAPI } from '@/lib/api/tasks';
import { Task } from '@/lib/types';
import { toast } from 'sonner';

export const useTasks = () => {
  return useQuery({
    queryKey: ['tasks'],
    queryFn: TasksAPI.getTasks,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useTasksByStatus = (status: 'pending' | 'in_progress' | 'completed' | 'cancelled') => {
  return useQuery({
    queryKey: ['tasks', 'status', status],
    queryFn: () => TasksAPI.getTasksByStatus(status),
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useTasksAssignedTo = (userId: string) => {
  return useQuery({
    queryKey: ['tasks', 'assigned', userId],
    queryFn: () => TasksAPI.getTasksAssignedTo(userId),
    enabled: !!userId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useOverdueTasks = () => {
  return useQuery({
    queryKey: ['tasks', 'overdue'],
    queryFn: TasksAPI.getOverdueTasks,
    staleTime: 1000 * 60 * 1, // 1 minute
  });
};

export const useCreateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Task, 'id' | 'created_at' | 'updated_at'>) =>
      TasksAPI.createTask(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create task');
    },
  });
};

export const useUpdateTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Task> }) =>
      TasksAPI.updateTask(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      queryClient.invalidateQueries({ queryKey: ['task', id] });
      toast.success('Task updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update task');
    },
  });
};

export const useUpdateTaskStatus = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      status,
    }: {
      id: string;
      status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
    }) => TasksAPI.updateTaskStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update task status');
    },
  });
};

export const useAssignTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, userId }: { id: string; userId: string }) =>
      TasksAPI.assignTask(id, userId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task assigned successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to assign task');
    },
  });
};

export const useDeleteTask = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => TasksAPI.deleteTask(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      toast.success('Task deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete task');
    },
  });
};

export const useTaskStats = () => {
  return useQuery({
    queryKey: ['tasks', 'stats'],
    queryFn: TasksAPI.getTaskStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
