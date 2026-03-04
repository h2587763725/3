import { useState, useEffect, FormEvent } from 'react';
import { Project, Group } from '../types';
import { X } from 'lucide-react';

interface ProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (project: Project) => void;
  initialData?: Project;
  groups: Group[];
  mode: 'add' | 'edit';
}

export function ProjectModal({ isOpen, onClose, onSubmit, initialData, groups, mode }: ProjectModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    groupId: '',
    client: '',
    startDate: '',
    endDate: '',
    totalAmount: '',
    paidAmount: '',
    workProgress: '',
    status: 'active' as Project['status'],
  });

  useEffect(() => {
    if (isOpen && initialData && mode === 'edit') {
      setFormData({
        name: initialData.name,
        groupId: initialData.groupId || (groups.length > 0 ? groups[0].id : ''),
        client: initialData.client,
        startDate: initialData.startDate,
        endDate: initialData.endDate,
        totalAmount: initialData.totalAmount.toString(),
        paidAmount: initialData.paidAmount.toString(),
        workProgress: initialData.workProgress.toString(),
        status: initialData.status,
      });
    } else if (isOpen && mode === 'add') {
      setFormData({
        name: '',
        groupId: groups.length > 0 ? groups[0].id : '',
        client: '',
        startDate: '',
        endDate: '',
        totalAmount: '',
        paidAmount: '',
        workProgress: '',
        status: 'active',
      });
    }
  }, [isOpen, initialData, mode, groups]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const project: Project = {
      id: mode === 'edit' && initialData ? initialData.id : Date.now().toString(),
      groupId: formData.groupId,
      name: formData.name,
      client: formData.client,
      startDate: formData.startDate,
      endDate: formData.endDate,
      status: formData.status,
      totalAmount: Number(formData.totalAmount),
      paidAmount: Number(formData.paidAmount),
      workProgress: Number(formData.workProgress),
    };
    onSubmit(project);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">
            {mode === 'add' ? '新建项目' : '编辑项目'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">所属分组</label>
            <select
              required
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white"
              value={formData.groupId}
              onChange={e => setFormData({...formData, groupId: e.target.value})}
            >
              <option value="" disabled>选择分组</option>
              {groups.map(group => (
                <option key={group.id} value={group.id}>{group.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">项目名称</label>
              <input
                required
                type="text"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.name}
                onChange={e => setFormData({...formData, name: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">客户名称</label>
              <input
                required
                type="text"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.client}
                onChange={e => setFormData({...formData, client: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">开始日期</label>
              <input
                required
                type="date"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.startDate}
                onChange={e => setFormData({...formData, startDate: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">结束日期</label>
              <input
                required
                type="date"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.endDate}
                onChange={e => setFormData({...formData, endDate: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">总金额 (¥)</label>
              <input
                required
                type="number"
                min="0"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.totalAmount}
                onChange={e => setFormData({...formData, totalAmount: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">已付金额 (¥)</label>
              <input
                required
                type="number"
                min="0"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.paidAmount}
                onChange={e => setFormData({...formData, paidAmount: e.target.value})}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">工作进度 (%)</label>
              <input
                required
                type="number"
                min="0"
                max="100"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                value={formData.workProgress}
                onChange={e => setFormData({...formData, workProgress: e.target.value})}
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-slate-700">状态</label>
              <select
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all bg-white"
                value={formData.status}
                onChange={e => setFormData({...formData, status: e.target.value as Project['status']})}
              >
                <option value="active">进行中</option>
                <option value="completed">已完成</option>
                <option value="on-hold">暂停</option>
                <option value="delayed">延期</option>
              </select>
            </div>
          </div>

          <div className="pt-4 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              取消
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm hover:shadow transition-all"
            >
              {mode === 'add' ? '创建项目' : '保存修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
