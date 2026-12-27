import React, { useState, useEffect } from 'react';
import { 
  CheckSquare, Square, Plus, Trash2, RefreshCw, CheckCircle, Search, Calendar, Folder, Clipboard, AlertTriangle
} from 'lucide-react';
import { 
  listGoogleTaskLists, listGoogleTasks, createGoogleTaskList, createGoogleTask, updateGoogleTask, deleteGoogleTask, TaskList, GoogleTask 
} from '../lib/workspace';
import { isValidGoogleAccessToken } from '../lib/firebase';
import WorkspaceAuthBanner from './WorkspaceAuthBanner';
import { useNotifications } from '../context/NotificationContext';
import { extractErrorMessage } from '../lib/errorHandler';
import { validateNonEmptyText } from '../lib/validation';

interface TasksTabProps {
  token: string;
}

export default function TasksTab({ token }: TasksTabProps) {
  const { notifyError, notifySuccess } = useNotifications();
  const [taskLists, setTaskLists] = useState<TaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  
  const [loadingLists, setLoadingLists] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);

  // New List / New Task states
  const [newListTitle, setNewListTitle] = useState('');
  const [isCreatingList, setIsCreatingList] = useState(false);

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskNotes, setNewTaskNotes] = useState('');
  const [newTaskDue, setNewTaskDue] = useState('');
  const [isCreatingTask, setIsCreatingTask] = useState(false);

  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const loadTaskLists = async () => {
    setLoadingLists(true);
    setError(null);
    try {
      const lists = await listGoogleTaskLists(token);
      setTaskLists(lists);
      if (lists.length > 0 && !selectedListId) {
        setSelectedListId(lists[0].id);
      }
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Could not retrieve Google Task lists.');
      console.error(err);
      setError(msg);
      notifyError('Task List Load Error', msg, 'tasks');
    } finally {
      setLoadingLists(false);
    }
  };

  const loadTasksForList = async () => {
    if (!selectedListId) return;
    setLoadingTasks(true);
    setError(null);
    try {
      const items = await listGoogleTasks(token, selectedListId);
      setTasks(items);
    } catch (err: unknown) {
      const msg = extractErrorMessage(err, 'Could not retrieve tasks for the selected list.');
      console.error(err);
      setError(msg);
      notifyError('Tasks Load Error', msg, 'tasks');
    } finally {
      setLoadingTasks(false);
    }
  };

  useEffect(() => {
    loadTaskLists();
  }, [token]);

  useEffect(() => {
    if (selectedListId) {
      loadTasksForList();
    } else {
      setTasks([]);
    }
  }, [selectedListId]);

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateNonEmptyText(newListTitle, { fieldName: 'Task list title', minLen: 2, maxLen: 120 });
    if (!check.valid) {
      setError(check.error!);
      notifyError('Validation Error', check.error!, 'tasks');
      return;
    }
    setIsCreatingList(true);
    setError(null);
    setSuccess(null);
    try {
      const created = await createGoogleTaskList(token, check.value!);
      setNewListTitle('');
      const msg = `Task List "${created.title}" deployed successfully!`;
      setSuccess(msg);
      notifySuccess('Task List Created', msg, 'tasks');
      const lists = await listGoogleTaskLists(token);
      setTaskLists(lists);
      setSelectedListId(created.id);
    } catch (err: unknown) {
      const msg = `List deployment failed: ${extractErrorMessage(err)}`;
      console.error(err);
      setError(msg);
      notifyError('Task List Error', msg, 'tasks');
    } finally {
      setIsCreatingList(false);
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedListId) {
      const msg = 'Select or create a task list first.';
      setError(msg);
      notifyError('Validation Error', msg, 'tasks');
      return;
    }
    const titleCheck = validateNonEmptyText(newTaskTitle, { fieldName: 'Task title', minLen: 2, maxLen: 200 });
    if (!titleCheck.valid) {
      setError(titleCheck.error!);
      notifyError('Validation Error', titleCheck.error!, 'tasks');
      return;
    }
    setIsCreatingTask(true);
    setError(null);
    setSuccess(null);
    try {
      await createGoogleTask(token, selectedListId, titleCheck.value!, newTaskNotes.trim(), newTaskDue);
      setNewTaskTitle('');
      setNewTaskNotes('');
      setNewTaskDue('');
      const msg = 'Task registered and added to checklist ledger.';
      setSuccess(msg);
      notifySuccess('Task Added', msg, 'tasks');
      await loadTasksForList();
    } catch (err: unknown) {
      const msg = `Task deployment failed: ${extractErrorMessage(err)}`;
      console.error(err);
      setError(msg);
      notifyError('Task Creation Error', msg, 'tasks');
    } finally {
      setIsCreatingTask(false);
    }
  };

  const handleToggleStatus = async (taskId: string, currentStatus: 'needsAction' | 'completed') => {
    setError(null);
    const newStatus = currentStatus === 'completed' ? 'needsAction' : 'completed';
    try {
      await updateGoogleTask(token, selectedListId, taskId, {
        id: taskId,
        status: newStatus
      });
      await loadTasksForList();
    } catch (err: unknown) {
      const msg = `Failed to update task status: ${extractErrorMessage(err)}`;
      console.error(err);
      setError(msg);
      notifyError('Task Update Error', msg, 'tasks');
    }
  };

  const handleDeleteTask = async (taskId: string, title: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to permanently delete task "${title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSuccess(null);
    try {
      await deleteGoogleTask(token, selectedListId, taskId);
      setSuccess('Task completely removed.');
      notifySuccess('Task Removed', `"${title}" deleted from checklist.`, 'tasks');
      await loadTasksForList();
    } catch (err: unknown) {
      const msg = `Task deletion failed: ${extractErrorMessage(err)}`;
      console.error(err);
      setError(msg);
      notifyError('Task Delete Error', msg, 'tasks');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-white flex items-center gap-2">
          <CheckSquare className="w-5 h-5 text-emerald-400" />
          Google Tasks Scheduler
        </h2>
        <p className="text-xs text-gray-400 mt-1">Organize checklist items, synchronize schedules, and track operational project priorities.</p>
      </div>

      {!isValidGoogleAccessToken(token) && (
        <WorkspaceAuthBanner
          variant="compact"
          serviceName="Google Tasks"
        />
      )}

      {error && (
        <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-4 text-xs text-red-400 font-mono">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-4 text-xs text-emerald-400 flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          <span>{success}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: List selection / Creator */}
        <div className="space-y-6">
          {/* List Creator */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2 flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" />
              CREATE TASK LIST
            </h3>
            <form onSubmit={handleCreateList} className="space-y-3">
              <div>
                <label className="block text-[10px] font-mono text-gray-400 uppercase mb-1">List Title</label>
                <input 
                  type="text" 
                  value={newListTitle}
                  onChange={(e) => setNewListTitle(e.target.value)}
                  placeholder="e.g. Q3 Deployment Checklist"
                  className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={isCreatingList}
                className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-2 rounded text-xs transition-colors cursor-pointer"
              >
                {isCreatingList ? 'Creating...' : 'Create List'}
              </button>
            </form>
          </div>

          {/* List Directory Selection */}
          <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono">
                TASK BUCKETS
              </h3>
              <button 
                onClick={loadTaskLists}
                disabled={loadingLists}
                className="p-1 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                title="Reload Lists"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingLists ? 'animate-spin' : ''}`} />
              </button>
            </div>

            <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
              {taskLists.map((list) => (
                <button
                  key={list.id}
                  onClick={() => setSelectedListId(list.id)}
                  className={`w-full text-left p-3 rounded-lg border transition-all flex items-start gap-3 ${
                    selectedListId === list.id 
                      ? 'bg-emerald-500/10 border-emerald-500/30' 
                      : 'bg-white/5 border-white/5 hover:bg-white/10'
                  }`}
                >
                  <Folder className={`w-4 h-4 shrink-0 mt-0.5 ${selectedListId === list.id ? 'text-emerald-400' : 'text-gray-400'}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-200 truncate">{list.title}</p>
                    <p className="text-[10px] text-gray-500 font-mono mt-0.5">ID: {list.id.slice(0, 8)}...</p>
                  </div>
                </button>
              ))}

              {taskLists.length === 0 && !loadingLists && (
                <div className="text-center py-8 text-xs text-gray-500 font-mono">
                  NO BUCKETS INITIALIZED.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tasks Checklist review */}
        <div className="lg:col-span-2 space-y-6">
          {selectedListId ? (
            <div className="space-y-6">
              {/* Task Creator inside List */}
              <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono border-b border-white/5 pb-2">
                  ADD NEW TASK TO ACTIVE BUCKET
                </h3>
                <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="md:col-span-2 space-y-3">
                    <input 
                      type="text"
                      value={newTaskTitle}
                      onChange={(e) => setNewTaskTitle(e.target.value)}
                      placeholder="Task heading / priority"
                      className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                      required
                    />
                    <input 
                      type="text"
                      value={newTaskNotes}
                      onChange={(e) => setNewTaskNotes(e.target.value)}
                      placeholder="Operational details / notes (Optional)"
                      className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white placeholder-gray-500 focus:border-emerald-400/50 outline-none"
                    />
                  </div>
                  <div className="space-y-3 flex flex-col justify-between">
                    <input 
                      type="date"
                      value={newTaskDue}
                      onChange={(e) => setNewTaskDue(e.target.value)}
                      className="w-full bg-white/5 border border-white/10 rounded px-3 py-2 text-xs text-white focus:border-emerald-400/50 outline-none font-mono"
                    />
                    <button
                      type="submit"
                      disabled={isCreatingTask}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-white font-medium py-2 rounded text-xs transition-colors cursor-pointer"
                    >
                      {isCreatingTask ? 'Scheduling...' : 'Schedule Task'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Task list Display */}
              <div className="glass-panel border border-white/10 rounded-xl p-6 space-y-4">
                <div className="flex items-center justify-between border-b border-white/5 pb-2">
                  <h3 className="text-sm font-semibold text-white tracking-wider uppercase font-mono flex items-center gap-2">
                    <Clipboard className="w-4 h-4 text-emerald-400" />
                    CHRONICLED CHECKLIST ({tasks.length})
                  </h3>
                  <button 
                    onClick={loadTasksForList}
                    disabled={loadingTasks}
                    className="p-1 hover:bg-white/5 rounded text-gray-400 hover:text-white transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingTasks ? 'animate-spin' : ''}`} />
                  </button>
                </div>

                <div className="space-y-2.5 max-h-[450px] overflow-y-auto pr-1">
                  {loadingTasks ? (
                    <div className="flex flex-col items-center justify-center py-12 gap-3">
                      <div className="w-8 h-8 rounded-full border-2 border-emerald-500/30 border-t-emerald-400 animate-spin" />
                      <span className="text-xs font-mono text-gray-500 tracking-widest uppercase">PULLING OPERATION STREAM...</span>
                    </div>
                  ) : tasks.map((task) => {
                    const isCompleted = task.status === 'completed';

                    return (
                      <div 
                        key={task.id}
                        className={`p-4 rounded-xl border flex items-start gap-3 transition-all group ${
                          isCompleted 
                            ? 'bg-black/20 border-white/5 opacity-60' 
                            : 'bg-white/5 border-white/10 hover:border-emerald-400/20'
                        }`}
                      >
                        <button
                          onClick={() => handleToggleStatus(task.id, task.status)}
                          className="mt-0.5 text-gray-400 hover:text-emerald-400 transition-colors"
                          title={isCompleted ? 'Mark Active' : 'Mark Complete'}
                        >
                          {isCompleted ? (
                            <CheckSquare className="w-4 h-4 text-emerald-400" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                        
                        <div className="flex-1 min-w-0 space-y-1">
                          <p className={`text-xs font-medium text-gray-200 ${isCompleted ? 'line-through text-gray-500' : ''}`}>
                            {task.title}
                          </p>
                          {task.notes && (
                            <p className="text-[10px] text-gray-400 leading-relaxed font-mono">
                              {task.notes}
                            </p>
                          )}
                          {task.due && (
                            <span className="inline-flex items-center gap-1 text-[9px] font-mono text-indigo-400 bg-indigo-500/10 border border-indigo-500/10 px-1.5 py-0.5 rounded mt-1">
                              <Calendar className="w-3 h-3" />
                              DUE: {new Date(task.due).toLocaleDateString()}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => handleDeleteTask(task.id, task.title)}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-red-500/10 text-gray-400 hover:text-red-400 rounded transition-all cursor-pointer self-center"
                          title="Delete Task"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}

                  {tasks.length === 0 && !loadingTasks && (
                    <div className="text-center py-12 text-gray-500 font-mono text-xs">
                      NO ACTIVE SCHEDULED TASKS IN THIS BUCKET.
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel border border-white/10 rounded-xl p-12 text-center text-gray-500 space-y-3 flex flex-col items-center justify-center min-h-[400px]">
              <CheckSquare className="w-12 h-12 text-gray-600 mx-auto" />
              <p className="text-sm font-mono uppercase tracking-wider">No Bucket Selected</p>
              <p className="text-xs text-gray-500">Initialize a new Task List bucket or select an existing bucket from the directory sidebar.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
