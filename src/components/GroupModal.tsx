import { useState, useEffect, FormEvent } from 'react';
import { Group } from '../types';
import { X } from 'lucide-react';

interface GroupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (group: Group) => void;
  initialData?: Group;
  mode: 'add' | 'edit';
}

export function GroupModal({ isOpen, onClose, onSubmit, initialData, mode }: GroupModalProps) {
  const [formData, setFormData] = useState({
    name: '',
    headcount: '',
  });

  useEffect(() => {
    if (isOpen && initialData && mode === 'edit') {
      setFormData({
        name: initialData.name,
        headcount: initialData.headcount.toString(),
      });
    } else if (isOpen && mode === 'add') {
      setFormData({
        name: '',
        headcount: '',
      });
    }
  }, [isOpen, initialData, mode]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const group: Group = {
      id: mode === 'edit' && initialData ? initialData.id : Date.now().toString(),
      name: formData.name,
      headcount: parseInt(formData.headcount, 10),
    };
    onSubmit(group);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md mx-4 overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">
            {mode === 'add' ? '新建分组' : '编辑分组'}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">分组名称</label>
            <input
              required
              type="text"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              value={formData.name}
              onChange={e => setFormData({...formData, name: e.target.value})}
            />
          </div>
          <div className="space-y-1">
            <label className="text-sm font-medium text-slate-700">团队人数</label>
            <input
              required
              type="number"
              min="0"
              step="1"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
              value={formData.headcount}
              onChange={e => setFormData({...formData, headcount: e.target.value})}
            />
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
              {mode === 'add' ? '创建分组' : '保存修改'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
