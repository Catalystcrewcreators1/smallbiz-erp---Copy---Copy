import { supabase } from './supabase';
import { Task, Note } from '@/lib/types';
import { executeWithOfflineSupport } from '@/lib/utils/offline';

export class TasksAPI {
  /**
   * Get all tasks for the current tenant
   */
  static async getTasks(): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get tasks by status
   */
  static async getTasksByStatus(status: 'pending' | 'in_progress' | 'completed' | 'cancelled'): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('status', status)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get tasks assigned to user
   */
  static async getTasksAssignedTo(userId: string): Promise<Task[]> {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('assigned_to', userId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get overdue tasks
   */
  static async getOverdueTasks(): Promise<Task[]> {
    const today = new Date().toISOString().split('T')[0];
    
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .lt('due_date', today)
      .in('status', ['pending', 'in_progress'])
      .order('due_date', { ascending: true });

    if (error) throw error;
    return data || [];
  }

  /**
   * Create new task
   */
  static async createTask(taskData: Omit<Task, 'id' | 'created_at' | 'updated_at'>): Promise<Task> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('tasks')
          .insert(taskData)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create_task',
      taskData
    );
  }

  /**
   * Update task
   */
  static async updateTask(id: string, taskData: Partial<Task>): Promise<Task> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('tasks')
          .update(taskData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'update_task',
      { id, ...taskData }
    );
  }

  /**
   * Update task status
   */
  static async updateTaskStatus(
    id: string,
    status: 'pending' | 'in_progress' | 'completed' | 'cancelled'
  ): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .update({ status })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Assign task to user
   */
  static async assignTask(id: string, userId: string): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .update({ assigned_to: userId })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Delete task
   */
  static async deleteTask(id: string): Promise<void> {
    const { error } = await supabase
      .from('tasks')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Get task statistics
   */
  static async getTaskStats(): Promise<{
    totalTasks: number;
    pendingTasks: number;
    inProgressTasks: number;
    completedTasks: number;
    overdueTasks: number;
  }> {
    const { data, error } = await supabase
      .from('tasks')
      .select('status, due_date');

    if (error) throw error;

    const totalTasks = data?.length || 0;
    const pendingTasks = data?.filter(t => t.status === 'pending').length || 0;
    const inProgressTasks = data?.filter(t => t.status === 'in_progress').length || 0;
    const completedTasks = data?.filter(t => t.status === 'completed').length || 0;
    
    const today = new Date().toISOString().split('T')[0];
    const overdueTasks = data?.filter(t => 
      t.due_date && t.due_date < today && 
      ['pending', 'in_progress'].includes(t.status)
    ).length || 0;

    return {
      totalTasks,
      pendingTasks,
      inProgressTasks,
      completedTasks,
      overdueTasks
    };
  }
}

export class NotesAPI {
  /**
   * Get all notes for the current tenant
   */
  static async getNotes(): Promise<Note[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get pinned notes
   */
  static async getPinnedNotes(): Promise<Note[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('is_pinned', true)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get notes by tag
   */
  static async getNotesByTag(tag: string): Promise<Note[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .contains('tags', [tag])
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Search notes
   */
  static async searchNotes(query: string): Promise<Note[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .or(`title.ilike.%${query}%,content.ilike.%${query}%`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Get notes linked to entity
   */
  static async getNotesByEntity(entityType: string, entityId: string): Promise<Note[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .eq('linked_entity_type', entityType)
      .eq('linked_entity_id', entityId)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data || [];
  }

  /**
   * Create new note
   */
  static async createNote(noteData: Omit<Note, 'id' | 'created_at' | 'updated_at'>): Promise<Note> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('notes')
          .insert(noteData)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'create_note',
      noteData
    );
  }

  /**
   * Update note
   */
  static async updateNote(id: string, noteData: Partial<Note>): Promise<Note> {
    return executeWithOfflineSupport(
      async () => {
        const { data, error } = await supabase
          .from('notes')
          .update(noteData)
          .eq('id', id)
          .select()
          .single();

        if (error) throw error;
        return data;
      },
      'update_note',
      { id, ...noteData }
    );
  }

  /**
   * Toggle note pinned status
   */
  static async toggleNotePinned(id: string): Promise<void> {
    const { data: note, error: fetchError } = await supabase
      .from('notes')
      .select('is_pinned')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const { error } = await supabase
      .from('notes')
      .update({ is_pinned: !note.is_pinned })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Add tag to note
   */
  static async addTagToNote(id: string, tag: string): Promise<void> {
    const { data: note, error: fetchError } = await supabase
      .from('notes')
      .select('tags')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const currentTags = note.tags || [];
    if (!currentTags.includes(tag)) {
      const { error } = await supabase
        .from('notes')
        .update({ tags: [...currentTags, tag] })
        .eq('id', id);

      if (error) throw error;
    }
  }

  /**
   * Remove tag from note
   */
  static async removeTagFromNote(id: string, tag: string): Promise<void> {
    const { data: note, error: fetchError } = await supabase
      .from('notes')
      .select('tags')
      .eq('id', id)
      .single();

    if (fetchError) throw fetchError;

    const currentTags = note.tags || [];
    const updatedTags = currentTags.filter(t => t !== tag);

    const { error } = await supabase
      .from('notes')
      .update({ tags: updatedTags })
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Delete note
   */
  static async deleteNote(id: string): Promise<void> {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Get all unique tags
   */
  static async getAllTags(): Promise<string[]> {
    const { data, error } = await supabase
      .from('notes')
      .select('tags');

    if (error) throw error;

    const allTags = new Set<string>();
    data?.forEach(note => {
      note.tags?.forEach(tag => allTags.add(tag));
    });

    return Array.from(allTags).sort();
  }

  /**
   * Get note statistics
   */
  static async getNoteStats(): Promise<{
    totalNotes: number;
    pinnedNotes: number;
    totalTags: number;
  }> {
    const { data, error } = await supabase
      .from('notes')
      .select('is_pinned, tags');

    if (error) throw error;

    const totalNotes = data?.length || 0;
    const pinnedNotes = data?.filter(n => n.is_pinned).length || 0;
    
    const allTags = new Set<string>();
    data?.forEach(note => {
      note.tags?.forEach(tag => allTags.add(tag));
    });
    const totalTags = allTags.size;

    return {
      totalNotes,
      pinnedNotes,
      totalTags
    };
  }
}
