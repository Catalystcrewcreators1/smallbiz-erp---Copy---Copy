import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { NotesAPI } from '@/lib/api/tasks';
import { Note } from '@/lib/types';
import { toast } from 'sonner';

export const useNotes = () => {
  return useQuery({
    queryKey: ['notes'],
    queryFn: NotesAPI.getNotes,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const usePinnedNotes = () => {
  return useQuery({
    queryKey: ['notes', 'pinned'],
    queryFn: NotesAPI.getPinnedNotes,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useNotesByTag = (tag: string) => {
  return useQuery({
    queryKey: ['notes', 'tag', tag],
    queryFn: () => NotesAPI.getNotesByTag(tag),
    enabled: !!tag,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useSearchNotes = (query: string) => {
  return useQuery({
    queryKey: ['notes', 'search', query],
    queryFn: () => NotesAPI.searchNotes(query),
    enabled: query.length > 2,
    staleTime: 1000 * 60 * 1, // 1 minute
  });
};

export const useNotesByEntity = (entityType: string, entityId: string) => {
  return useQuery({
    queryKey: ['notes', 'entity', entityType, entityId],
    queryFn: () => NotesAPI.getNotesByEntity(entityType, entityId),
    enabled: !!entityType && !!entityId,
    staleTime: 1000 * 60 * 2, // 2 minutes
  });
};

export const useCreateNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: Omit<Note, 'id' | 'created_at' | 'updated_at'>) =>
      NotesAPI.createNote(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note created successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to create note');
    },
  });
};

export const useUpdateNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Note> }) =>
      NotesAPI.updateNote(id, data),
    onSuccess: (_, { id }) => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      queryClient.invalidateQueries({ queryKey: ['note', id] });
      toast.success('Note updated successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update note');
    },
  });
};

export const useToggleNotePinned = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => NotesAPI.toggleNotePinned(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note pin status updated');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to update note pin status');
    },
  });
};

export const useAddTagToNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, tag }: { id: string; tag: string }) =>
      NotesAPI.addTagToNote(id, tag),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Tag added successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to add tag');
    },
  });
};

export const useRemoveTagFromNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, tag }: { id: string; tag: string }) =>
      NotesAPI.removeTagFromNote(id, tag),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Tag removed successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to remove tag');
    },
  });
};

export const useDeleteNote = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => NotesAPI.deleteNote(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notes'] });
      toast.success('Note deleted successfully');
    },
    onError: (error: any) => {
      toast.error(error.message || 'Failed to delete note');
    },
  });
};

export const useAllTags = () => {
  return useQuery({
    queryKey: ['notes', 'tags'],
    queryFn: NotesAPI.getAllTags,
    staleTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useNoteStats = () => {
  return useQuery({
    queryKey: ['notes', 'stats'],
    queryFn: NotesAPI.getNoteStats,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
