import { useState, useEffect, useRef } from 'react';
import { Project, Group, HistoryRecord, MOCK_PROJECTS, MOCK_GROUPS } from '../types';
import { ProjectTable } from './ProjectTable';
import { Charts } from './Charts';
import { ProjectModal } from './ProjectModal';
import { GroupModal } from './GroupModal';
import { HistoryModal } from './HistoryModal';
import { TargetOverview } from './TargetOverview';
import { LayoutDashboard, Plus, Search, Users, Settings, Trash2, Edit2, Save, History, Download, Upload, Cloud, CloudUpload, CloudDownload, LogOut, X } from 'lucide-react';
import { cn } from '../lib/utils';
import { exportToCSV } from '../lib/export';
import { parseCSV } from '../lib/import';
import { GoogleDriveService } from '../lib/googleDrive';

// Initialize outside component to avoid recreation
let driveService: GoogleDriveService | null = null;

export function Dashboard() {
  const [projects, setProjects] = useState<Project[]>(() => {
    const saved = localStorage.getItem('projects');
    return saved ? JSON.parse(saved) : MOCK_PROJECTS;
  });

  const [groups, setGroups] = useState<Group[]>(() => {
    const saved = localStorage.getItem('groups');
    return saved ? JSON.parse(saved) : MOCK_GROUPS;
  });

  const [history, setHistory] = useState<HistoryRecord[]>(() => {
    const saved = localStorage.getItem('history');
    return saved ? JSON.parse(saved) : [];
  });

  // Lifted State for Targets
  const [perCapitaTarget, setPerCapitaTarget] = useState(() => {
    const saved = localStorage.getItem('target_per_capita');
    return saved ? Number(saved) : 50000;
  });

  // Derived state for target headcount (default to actual if not set)
  // We store the *manual* override. If null, we use actual.
  const [manualTargetHeadcount, setManualTargetHeadcount] = useState<number | null>(() => {
    const saved = localStorage.getItem('target_headcount');
    return saved ? Number(saved) : null;
  });

  const totalHeadcount = groups.reduce((acc, g) => acc + g.headcount, 0);
  const targetHeadcount = manualTargetHeadcount !== null ? manualTargetHeadcount : totalHeadcount;

  // Google Drive State
  const [isDriveReady, setIsDriveReady] = useState(false);
  const [isDriveAuthenticated, setIsDriveAuthenticated] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [driveFiles, setDriveFiles] = useState<any[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Init Drive Service
    const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
    const apiKey = import.meta.env.VITE_GOOGLE_API_KEY;
    
    if (clientId && apiKey) {
      driveService = new GoogleDriveService(clientId, apiKey, (success) => {
        setIsDriveReady(success);
        // Check if already signed in (silent) - handled by service logic mostly, 
        // but we can check isAuthenticated flag if we persisted token (we didn't).
        // So user needs to sign in every time for this demo.
      });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('projects', JSON.stringify(projects));
  }, [projects]);

  useEffect(() => {
    localStorage.setItem('groups', JSON.stringify(groups));
  }, [groups]);

  useEffect(() => {
    localStorage.setItem('history', JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem('target_per_capita', perCapitaTarget.toString());
  }, [perCapitaTarget]);

  useEffect(() => {
    if (manualTargetHeadcount !== null) {
      localStorage.setItem('target_headcount', manualTargetHeadcount.toString());
    } else {
      localStorage.removeItem('target_headcount');
    }
  }, [manualTargetHeadcount]);

  const [filter, setFilter] = useState<'all' | 'active' | 'completed' | 'delayed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [editingProject, setEditingProject] = useState<Project | undefined>(undefined);

  // Group Modal State
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false);
  const [groupModalMode, setGroupModalMode] = useState<'add' | 'edit'>('add');
  const [editingGroup, setEditingGroup] = useState<Group | undefined>(undefined);

  // History Modal State
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);

  // Calculate total paid for TargetOverview
  const totalPaid = projects.reduce((acc, p) => acc + p.paidAmount, 0);

  const handleSaveSnapshot = () => {
    const newRecord: HistoryRecord = {
      id: Date.now().toString(),
      timestamp: Date.now(),
      projects: [...projects],
      groups: [...groups],
    };
    setHistory([newRecord, ...history]);
    alert('当前状态已保存至历史记录');
  };

  const handleLoadSnapshot = (record: HistoryRecord) => {
    if (confirm('确定要恢复到此历史版本吗？当前未保存的更改将会丢失。')) {
      setProjects(record.projects);
      setGroups(record.groups);
      setIsHistoryModalOpen(false);
    }
  };

  const handleDeleteHistory = (id: string) => {
    if (confirm('确定要删除这条历史记录吗？')) {
      setHistory(history.filter(h => h.id !== id));
    }
  };

  const handleExportCurrent = async () => {
    const dateStr = new Date().toISOString().split('T')[0];
    const filename = `项目数据导出_${dateStr}.csv`;
    
    // Local Download
    exportToCSV(projects, groups, perCapitaTarget, manualTargetHeadcount, filename);

    // Drive Backup
    if (isDriveAuthenticated && driveService) {
      try {
        if (confirm('是否同时备份到 Google Drive?')) {
          await driveService.uploadBackup(projects, groups, perCapitaTarget, manualTargetHeadcount, filename);
          alert('已成功备份到 Google Drive!');
        }
      } catch (error) {
        console.error('Drive upload failed:', error);
        alert('Google Drive 备份失败');
      }
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (text) {
        processImport(text);
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const processImport = (csvText: string) => {
    try {
      const { projects: newProjects, groups: newGroups, targetPerCapita: newTarget, targetHeadcount: newHeadcount } = parseCSV(csvText);
      if (newProjects.length === 0 && newGroups.length === 0) {
        alert('未从文件中解析出有效数据。请检查文件格式。');
        return;
      }

      if (confirm(`成功解析 ${newProjects.length} 个项目和 ${newGroups.length} 个分组。\n注意：这将覆盖当前所有数据。\n是否继续？`)) {
        // Backup
        const backupRecord: HistoryRecord = {
          id: `backup-${Date.now()}`,
          timestamp: Date.now(),
          projects: [...projects],
          groups: [...groups],
        };
        setHistory([backupRecord, ...history]);
        
        setProjects(newProjects);
        setGroups(newGroups);
        if (newTarget !== undefined) {
          setPerCapitaTarget(newTarget);
        }
        if (newHeadcount !== undefined) {
          setManualTargetHeadcount(newHeadcount);
        }
        alert('数据导入成功！旧数据已自动备份到历史记录。');
      }
    } catch (error) {
      console.error('Import error:', error);
      alert('导入失败：文件格式错误或解析异常。');
    }
  };

  // --- Google Drive Handlers ---

  const handleDriveSignIn = async () => {
    if (!driveService) return;
    try {
      await driveService.signIn();
      setIsDriveAuthenticated(true);
    } catch (error) {
      console.error('Sign in failed', error);
      alert('Google 登录失败');
    }
  };

  const handleDriveSignOut = () => {
    if (!driveService) return;
    driveService.signOut();
    setIsDriveAuthenticated(false);
  };

  const handleOpenDriveModal = async () => {
    if (!driveService || !isDriveAuthenticated) return;
    setIsLoadingDrive(true);
    setShowDriveModal(true);
    try {
      const files = await driveService.listBackups();
      setDriveFiles(files);
    } catch (error) {
      console.error('List files failed', error);
      alert('无法获取文件列表');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleLoadFromDrive = async (fileId: string) => {
    if (!driveService) return;
    try {
      setIsLoadingDrive(true);
      const content = await driveService.downloadFile(fileId);
      setShowDriveModal(false);
      processImport(content);
    } catch (error) {
      console.error('Download failed', error);
      alert('下载文件失败');
    } finally {
      setIsLoadingDrive(false);
    }
  };

  const handleUpdateTargets = (headcount: number, perCapita: number) => {
    setManualTargetHeadcount(headcount);
    setPerCapitaTarget(perCapita);
  };

  const handleAddClick = (groupId?: string) => {
    setModalMode('add');
    setEditingProject(undefined);
    // If groupId is provided (clicked from group header), we could pre-select it
    // But for now, we'll just open the modal and let user select or default to first
    setIsModalOpen(true);
  };

  const handleEditClick = (project: Project) => {
    setModalMode('edit');
    setEditingProject(project);
    setIsModalOpen(true);
  };

  const handleDeleteClick = (id: string) => {
    if (confirm('确定要删除这个项目吗？')) {
      setProjects(projects.filter(p => p.id !== id));
    }
  };

  const handleModalSubmit = (project: Project) => {
    if (modalMode === 'add') {
      setProjects([project, ...projects]);
    } else {
      setProjects(projects.map(p => p.id === project.id ? project : p));
    }
  };

  // Group Handlers
  const handleAddGroup = () => {
    setGroupModalMode('add');
    setEditingGroup(undefined);
    setIsGroupModalOpen(true);
  };

  const handleEditGroup = (group: Group) => {
    setGroupModalMode('edit');
    setEditingGroup(group);
    setIsGroupModalOpen(true);
  };

  const handleDeleteGroup = (id: string) => {
    if (confirm('确定要删除这个分组吗？组内的项目将保留但失去分组关联。')) {
      setGroups(groups.filter(g => g.id !== id));
      // Optionally reset groupId for projects in this group
      setProjects(projects.map(p => p.groupId === id ? { ...p, groupId: '' } : p));
    }
  };

  const handleGroupModalSubmit = (group: Group) => {
    if (groupModalMode === 'add') {
      setGroups([...groups, group]);
    } else {
      setGroups(groups.map(g => g.id === group.id ? group : g));
    }
  };

  const filteredProjects = projects.filter(project => {
    const matchesFilter = filter === 'all' || project.status === filter;
    const matchesSearch = project.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          project.client.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFilter && matchesSearch;
  });

  const stats = {
    total: projects.length,
    active: projects.filter(p => p.status === 'active').length,
    completed: projects.filter(p => p.status === 'completed').length,
    delayed: projects.filter(p => p.status === 'delayed').length,
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      {/* Sidebar / Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <LayoutDashboard className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">详细规划设计一所项目进程</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="hidden md:flex items-center gap-2 mr-2 border-r border-slate-200 pr-4">
              <button 
                onClick={handleSaveSnapshot}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="保存当前状态"
              >
                <Save className="w-4 h-4" />
                保存
              </button>
              <button 
                onClick={() => setIsHistoryModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="查看历史记录"
              >
                <History className="w-4 h-4" />
                历史
              </button>
              <button 
                onClick={handleExportCurrent}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="导出当前数据"
              >
                <Download className="w-4 h-4" />
                导出
              </button>
              <button 
                onClick={handleUploadClick}
                className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-600 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                title="导入CSV数据"
              >
                <Upload className="w-4 h-4" />
                导入
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                accept=".csv" 
                className="hidden" 
              />
            </div>
            <button 
              onClick={handleAddGroup}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-white text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors font-medium text-sm shadow-sm"
            >
              <Users className="w-4 h-4" />
              管理分组
            </button>
            <button 
              onClick={() => handleAddClick()}
              className="hidden sm:flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium text-sm shadow-sm hover:shadow-md"
            >
              <Plus className="w-4 h-4" />
              新建项目
            </button>
            <div className="w-8 h-8 rounded-full bg-slate-200 border border-slate-300 overflow-hidden">
              <img 
                src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" 
                alt="User" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </header>

      <ProjectModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSubmit={handleModalSubmit}
        mode={modalMode}
        initialData={editingProject}
        groups={groups}
      />

      <GroupModal 
        isOpen={isGroupModalOpen}
        onClose={() => setIsGroupModalOpen(false)}
        onSubmit={handleGroupModalSubmit}
        mode={groupModalMode}
        initialData={editingGroup}
      />

      <HistoryModal
        isOpen={isHistoryModalOpen}
        onClose={() => setIsHistoryModalOpen(false)}
        history={history}
        onLoad={handleLoadSnapshot}
        onDelete={handleDeleteHistory}
      />

        {/* Drive File Modal */}
        {showDriveModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden flex flex-col max-h-[80vh]">
              <div className="flex justify-between items-center p-4 border-b border-slate-100">
                <h3 className="text-lg font-semibold text-slate-900">选择云端备份文件</h3>
                <button onClick={() => setShowDriveModal(false)} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                {isLoadingDrive ? (
                  <div className="flex justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                  </div>
                ) : driveFiles.length === 0 ? (
                  <div className="text-center py-8 text-slate-500">
                    <Cloud className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p>未找到备份文件</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {driveFiles.map((file) => (
                      <button
                        key={file.id}
                        onClick={() => handleLoadFromDrive(file.id)}
                        className="w-full text-left p-3 rounded-lg hover:bg-slate-50 border border-transparent hover:border-slate-200 transition-all flex items-center justify-between group"
                      >
                        <div>
                          <p className="font-medium text-slate-900">{file.name}</p>
                          <p className="text-xs text-slate-500 mt-1">
                            {new Date(file.createdTime).toLocaleString()}
                          </p>
                        </div>
                        <CloudDownload className="w-4 h-4 text-slate-400 group-hover:text-indigo-600" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">2026年度项目概览</h2>
            <p className="text-slate-500 mt-1">查看所有项目的实时进度与资金状况</p>
          </div>
          
          {/* Google Drive Controls */}
          {isDriveReady && (
            <div className="flex items-center gap-2">
              {!isDriveAuthenticated ? (
                <button
                  onClick={handleDriveSignIn}
                  className="flex items-center gap-2 px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <Cloud className="w-4 h-4" />
                  连接 Google Drive
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleOpenDriveModal}
                    className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 border border-indigo-100 rounded-lg text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition-colors"
                  >
                    <CloudDownload className="w-4 h-4" />
                    云端加载
                  </button>
                  <button
                    onClick={handleDriveSignOut}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="断开连接"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
          {[
            { label: '总项目', value: stats.total, color: 'bg-indigo-50 text-indigo-700' },
            { label: '进行中', value: stats.active, color: 'bg-emerald-50 text-emerald-700' },
            { label: '已完成', value: stats.completed, color: 'bg-blue-50 text-blue-700' },
            { label: '延期', value: stats.delayed, color: 'bg-red-50 text-red-700' },
          ].map((stat, i) => (
            <div key={i} className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500">{stat.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</p>
              </div>
              <div className={cn("p-2 rounded-lg", stat.color)}>
                <LayoutDashboard className="w-5 h-5 opacity-80" />
              </div>
            </div>
          ))}
        </div>

        {/* Target Overview */}
        <TargetOverview 
          totalPaid={totalPaid} 
          totalHeadcount={totalHeadcount} 
          targetHeadcount={targetHeadcount}
          perCapitaTarget={perCapitaTarget}
          onUpdate={handleUpdateTargets}
        />

        {/* Charts Section */}
        <Charts projects={projects} groups={groups} />

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
          <div className="flex items-center gap-2 bg-white p-1 rounded-lg border border-slate-200 shadow-sm w-full sm:w-auto">
            {(['all', 'active', 'completed', 'delayed'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  "px-4 py-2 rounded-md text-sm font-medium transition-all",
                  filter === f 
                    ? "bg-slate-900 text-white shadow-sm" 
                    : "text-slate-600 hover:bg-slate-50"
                )}
              >
                {f === 'all' ? '全部' : 
                 f === 'active' ? '进行中' : 
                 f === 'completed' ? '已完成' : '延期'}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="搜索项目或客户..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent bg-white shadow-sm text-sm"
            />
          </div>
        </div>

        {/* Grouped Projects */}
        <div className="space-y-8">
          {groups.map(group => {
            const groupProjects = filteredProjects.filter(p => p.groupId === group.id);
            const groupTotalPaid = groupProjects.reduce((acc, p) => acc + p.paidAmount, 0);
            const groupPerCapita = group.headcount > 0 ? groupTotalPaid / group.headcount : 0;
            
            // Skip groups with no projects if searching/filtering, unless we want to show empty groups
            // Let's show all groups for now, but maybe hide if searching and no matches?
            if (filteredProjects.length !== projects.length && groupProjects.length === 0) return null;

            return (
              <div key={group.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <h3 className="text-lg font-bold text-slate-900">{group.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-2 py-1 rounded border border-slate-200">
                      <Users className="w-4 h-4" />
                      <span>{group.headcount} 人</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-6">
                    <div>
                      <span className="text-xs text-slate-500 uppercase tracking-wider font-medium block">组总收款</span>
                      <span className="text-lg font-bold text-emerald-600">¥{groupTotalPaid.toLocaleString()}</span>
                    </div>
                    <div className="w-px h-8 bg-slate-200 hidden sm:block"></div>
                    <div>
                      <span className="text-xs text-slate-500 uppercase tracking-wider font-medium block">组人均收款</span>
                      <span className="text-lg font-bold text-indigo-600">¥{groupPerCapita.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                    </div>
                    <div className="w-px h-8 bg-slate-200 hidden sm:block"></div>
                    <div className="flex items-center gap-2">
                       <button 
                        onClick={() => handleEditGroup(group)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="编辑分组"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => handleDeleteGroup(group.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="删除分组"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {groupProjects.length > 0 ? (
                  <ProjectTable 
                    projects={groupProjects} 
                    onEdit={handleEditClick}
                    onDelete={handleDeleteClick}
                  />
                ) : (
                  <div className="text-center py-8 text-slate-500 text-sm">
                    暂无项目
                  </div>
                )}
              </div>
            );
          })}

          {/* Projects without group */}
          {filteredProjects.filter(p => !p.groupId || !groups.find(g => g.id === p.groupId)).length > 0 && (
             <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-50 px-6 py-4 border-b border-slate-200">
                  <h3 className="text-lg font-bold text-slate-900">未分组项目</h3>
                </div>
                <ProjectTable 
                  projects={filteredProjects.filter(p => !p.groupId || !groups.find(g => g.id === p.groupId))} 
                  onEdit={handleEditClick}
                  onDelete={handleDeleteClick}
                />
             </div>
          )}
        </div>
      </main>
    </div>
  );
}
