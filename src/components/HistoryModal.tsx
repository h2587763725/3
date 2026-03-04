import { HistoryRecord, Project, Group } from '../types';
import { X, Download, RotateCcw, Trash2, FileText, Calendar } from 'lucide-react';
import { exportToCSV } from '../lib/export';

interface HistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  history: HistoryRecord[];
  onLoad: (record: HistoryRecord) => void;
  onDelete: (id: string) => void;
}

export function HistoryModal({ isOpen, onClose, history, onLoad, onDelete }: HistoryModalProps) {
  if (!isOpen) return null;

  const handleExport = (record: HistoryRecord) => {
    const dateStr = new Date(record.timestamp).toISOString().split('T')[0];
    exportToCSV(record.projects, record.groups, `项目数据备份_${dateStr}.csv`);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl mx-4 overflow-hidden flex flex-col max-h-[80vh]">
        <div className="flex justify-between items-center p-4 border-b border-slate-100">
          <h3 className="text-lg font-semibold text-slate-900">历史记录与备份</h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-full transition-colors">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {history.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <FileText className="w-12 h-12 mx-auto mb-3 text-slate-300" />
              <p>暂无历史记录</p>
              <p className="text-sm mt-1">点击主界面的"保存"按钮创建备份</p>
            </div>
          ) : (
            history.sort((a, b) => b.timestamp - a.timestamp).map((record) => {
              const date = new Date(record.timestamp);
              const totalAmount = record.projects.reduce((sum, p) => sum + p.totalAmount, 0);
              const totalPaid = record.projects.reduce((sum, p) => sum + p.paidAmount, 0);
              
              return (
                <div key={record.id} className="bg-slate-50 rounded-lg p-4 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2 text-slate-900 font-medium">
                      <Calendar className="w-4 h-4 text-indigo-500" />
                      {date.toLocaleString()}
                    </div>
                    <div className="text-sm text-slate-500 mt-1 flex gap-4">
                      <span>项目数: {record.projects.length}</span>
                      <span>总收款: ¥{totalPaid.toLocaleString()}</span>
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onLoad(record)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                      title="恢复此版本"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      恢复
                    </button>
                    <button
                      onClick={() => handleExport(record)}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                      title="导出CSV"
                    >
                      <Download className="w-3.5 h-3.5" />
                      导出
                    </button>
                    <button
                      onClick={() => onDelete(record.id)}
                      className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="删除"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
