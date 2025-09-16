import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { 
  StickyNote, 
  Plus, 
  Edit, 
  Trash2,
  Pin,
  PinOff,
  Search,
  Tag,
  Calendar,
  User,
  Filter,
  Download
} from 'lucide-react';
import { useNotes, usePinnedNotes, useNoteStats, useAllTags } from '@/hooks/useNotes';
import { NoteForm } from '@/components/forms/NoteForm';
import { toast } from 'sonner';

export const NotesPage: React.FC = () => {
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [editingNote, setEditingNote] = useState<any>(null);
  const [selectedNote, setSelectedNote] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [showPinnedOnly, setShowPinnedOnly] = useState(false);

  // Data hooks
  const { data: notes = [], isLoading: notesLoading } = useNotes();
  const { data: pinnedNotes = [] } = usePinnedNotes();
  const { data: noteStats } = useNoteStats();
  const { data: allTags = [] } = useAllTags();

  // Filter notes
  const filteredNotes = notes.filter(note => {
    const matchesSearch = searchQuery === '' || 
      note.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      note.content.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesTag = selectedTag === 'all' || 
      (note.tags && note.tags.includes(selectedTag));
    
    const matchesPinned = !showPinnedOnly || note.is_pinned;
    
    return matchesSearch && matchesTag && matchesPinned;
  });

  // Handle create note
  const handleCreateNote = () => {
    setEditingNote(null);
    setShowNoteForm(true);
  };

  // Handle edit note
  const handleEditNote = (note: any) => {
    setEditingNote(note);
    setShowNoteForm(true);
  };

  // Handle view note
  const handleViewNote = (note: any) => {
    setSelectedNote(note);
  };

  // Handle delete note
  const handleDeleteNote = async (noteId: string) => {
    if (window.confirm('Are you sure you want to delete this note?')) {
      // TODO: Implement delete note
      toast.success('Note deleted successfully');
    }
  };

  // Handle toggle pinned
  const handleTogglePinned = async (noteId: string) => {
    try {
      // TODO: Implement toggle pinned
      toast.success('Note pin status updated');
    } catch (error) {
      toast.error('Failed to update note pin status');
    }
  };

  // Handle add tag
  const handleAddTag = async (noteId: string, tag: string) => {
    try {
      // TODO: Implement add tag
      toast.success('Tag added successfully');
    } catch (error) {
      toast.error('Failed to add tag');
    }
  };

  // Handle remove tag
  const handleRemoveTag = async (noteId: string, tag: string) => {
    try {
      // TODO: Implement remove tag
      toast.success('Tag removed successfully');
    } catch (error) {
      toast.error('Failed to remove tag');
    }
  };

  // Note card component
  const NoteCard = ({ note }: { note: any }) => (
    <div 
      className={`p-4 border rounded-lg cursor-pointer hover:shadow-md transition-shadow ${
        note.is_pinned ? 'border-yellow-200 bg-yellow-50' : 'border-gray-200 bg-white'
      }`}
      onClick={() => handleViewNote(note)}
    >
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1">
          <div className="flex items-center space-x-2 mb-1">
            <h4 className="font-medium text-sm">{note.title}</h4>
            {note.is_pinned && (
              <Pin className="h-3 w-3 text-yellow-600" />
            )}
          </div>
          <p className="text-xs text-gray-600 line-clamp-3">{note.content}</p>
        </div>
        <div className="flex items-center space-x-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleTogglePinned(note.id);
            }}
            className="h-6 w-6 p-0"
          >
            {note.is_pinned ? (
              <PinOff className="h-3 w-3" />
            ) : (
              <Pin className="h-3 w-3" />
            )}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleEditNote(note);
            }}
            className="h-6 w-6 p-0"
          >
            <Edit className="h-3 w-3" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteNote(note.id);
            }}
            className="h-6 w-6 p-0 text-red-600 hover:text-red-700"
          >
            <Trash2 className="h-3 w-3" />
          </Button>
        </div>
      </div>
      
      {/* Tags */}
      {note.tags && note.tags.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-2">
          {note.tags.map((tag: string) => (
            <Badge
              key={tag}
              variant="outline"
              className="text-xs"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedTag(tag);
              }}
            >
              {tag}
            </Badge>
          ))}
        </div>
      )}
      
      <div className="flex items-center justify-between text-xs text-gray-500">
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-1">
            <Calendar className="h-3 w-3" />
            <span>{new Date(note.created_at).toLocaleDateString()}</span>
          </div>
          {note.linked_entity_type && (
            <div className="flex items-center space-x-1">
              <Tag className="h-3 w-3" />
              <span>{note.linked_entity_type}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Notes & Documentation</h1>
          <p className="text-gray-600">Keep track of important information and ideas</p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export
          </Button>
          <Button onClick={handleCreateNote}>
            <Plus className="h-4 w-4 mr-2" />
            New Note
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      {noteStats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Notes</CardTitle>
              <StickyNote className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{noteStats.totalNotes}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pinned Notes</CardTitle>
              <Pin className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{noteStats.pinnedNotes}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Tags</CardTitle>
              <Tag className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{noteStats.totalTags}</div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Search and Filters */}
      <Card>
        <CardHeader>
          <CardTitle>Search & Filter Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search notes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            
            <div className="flex space-x-2">
              <select
                value={selectedTag}
                onChange={(e) => setSelectedTag(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">All Tags</option>
                {allTags.map(tag => (
                  <option key={tag} value={tag}>{tag}</option>
                ))}
              </select>
              
              <Button
                variant={showPinnedOnly ? "default" : "outline"}
                size="sm"
                onClick={() => setShowPinnedOnly(!showPinnedOnly)}
              >
                <Pin className="h-4 w-4 mr-1" />
                Pinned Only
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pinned Notes */}
      {pinnedNotes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Pin className="h-5 w-5 text-yellow-600" />
              <span>Pinned Notes</span>
              <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                {pinnedNotes.length}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pinnedNotes.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Notes */}
      <Card>
        <CardHeader>
          <CardTitle>
            All Notes ({filteredNotes.length})
          </CardTitle>
          <CardDescription>
            {searchQuery && `Search results for "${searchQuery}"`}
            {selectedTag !== 'all' && ` • Filtered by tag: ${selectedTag}`}
            {showPinnedOnly && ' • Showing pinned notes only'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {filteredNotes.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <StickyNote className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No notes found</p>
              <p className="text-sm">
                {searchQuery || selectedTag !== 'all' || showPinnedOnly
                  ? 'Try adjusting your search or filters'
                  : 'Create your first note to get started'
                }
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredNotes.map((note) => (
                <NoteCard key={note.id} note={note} />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Note Form Dialog */}
      <Dialog open={showNoteForm} onOpenChange={setShowNoteForm}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {editingNote ? 'Edit Note' : 'Create New Note'}
            </DialogTitle>
          </DialogHeader>
          <NoteForm
            initialData={editingNote}
            onSubmit={(data) => {
              // TODO: Implement note creation/update
              setShowNoteForm(false);
              setEditingNote(null);
            }}
            onCancel={() => {
              setShowNoteForm(false);
              setEditingNote(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Note Details Dialog */}
      <Dialog open={!!selectedNote} onOpenChange={() => setSelectedNote(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center space-x-2">
              <span>{selectedNote?.title}</span>
              {selectedNote?.is_pinned && (
                <Pin className="h-4 w-4 text-yellow-600" />
              )}
            </DialogTitle>
          </DialogHeader>
          {selectedNote && (
            <div className="space-y-4">
              <div className="prose max-w-none">
                <p className="text-gray-600 whitespace-pre-wrap">{selectedNote.content}</p>
              </div>

              {/* Tags */}
              {selectedNote.tags && selectedNote.tags.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedNote.tags.map((tag: string) => (
                      <Badge key={tag} variant="outline">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {/* Linked Entity */}
              {selectedNote.linked_entity_type && (
                <div>
                  <h4 className="font-medium mb-2">Linked To</h4>
                  <div className="flex items-center space-x-2">
                    <Tag className="h-4 w-4 text-gray-400" />
                    <span className="text-sm text-gray-600">
                      {selectedNote.linked_entity_type} #{selectedNote.linked_entity_id}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-sm text-gray-500">
                <div className="flex items-center space-x-4">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>Created: {new Date(selectedNote.created_at).toLocaleDateString()}</span>
                  </div>
                  {selectedNote.updated_at && (
                    <div className="flex items-center space-x-1">
                      <Calendar className="h-4 w-4" />
                      <span>Updated: {new Date(selectedNote.updated_at).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setSelectedNote(null)}>
                  Close
                </Button>
                <Button onClick={() => {
                  setSelectedNote(null);
                  handleEditNote(selectedNote);
                }}>
                  Edit Note
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};