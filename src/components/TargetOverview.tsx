import { useState, useEffect } from 'react';
import { Users, Target, TrendingUp, Edit2, Check, X } from 'lucide-react';
import { cn } from '../lib/utils';

interface TargetOverviewProps {
  totalPaid: number;
  totalHeadcount: number;
  targetHeadcount: number;
  perCapitaTarget: number;
  onUpdate: (headcount: number, perCapita: number) => void;
}

export function TargetOverview({ 
  totalPaid, 
  totalHeadcount: actualTotalHeadcount,
  targetHeadcount,
  perCapitaTarget,
  onUpdate
}: TargetOverviewProps) {
  const [isEditing, setIsEditing] = useState(false);
  
  // Temporary state for editing
  const [tempHeadcount, setTempHeadcount] = useState(targetHeadcount);
  const [tempPerCapita, setTempPerCapita] = useState(perCapitaTarget);

  // Sync temp state when props change (e.g. after import)
  useEffect(() => {
    setTempHeadcount(targetHeadcount);
    setTempPerCapita(perCapitaTarget);
  }, [targetHeadcount, perCapitaTarget]);

  const totalTarget = targetHeadcount * perCapitaTarget;
  const progress = totalTarget > 0 ? Math.min((totalPaid / totalTarget) * 100, 100) : 0;
  const remaining = Math.max(totalTarget - totalPaid, 0);

  const handleEdit = () => {
    setTempHeadcount(targetHeadcount);
    setTempPerCapita(perCapitaTarget);
    setIsEditing(true);
  };

  const handleSave = () => {
    onUpdate(tempHeadcount, tempPerCapita);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 mb-8">
      <div className="flex justify-between items-start mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">年度目标概览</h3>
          <p className="text-slate-500 text-sm mt-1">基于团队规模与人均产值的目标追踪</p>
        </div>
        {!isEditing ? (
          <button 
            onClick={handleEdit}
            className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 px-3 py-1.5 rounded-lg transition-colors"
          >
            <Edit2 className="w-4 h-4" />
            调整目标
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button 
              onClick={handleSave}
              className="flex items-center gap-1.5 text-sm font-medium text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Check className="w-4 h-4" />
              保存
            </button>
            <button 
              onClick={handleCancel}
              className="flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-600 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
              取消
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Inputs / Stats */}
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-100 text-blue-600 rounded-lg">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">团队总人数</p>
                {isEditing ? (
                  <input 
                    type="number" 
                    min="0"
                    step="1"
                    className="mt-1 w-24 px-2 py-1 text-lg font-bold text-slate-900 bg-white border border-slate-300 rounded focus:ring-2 focus:ring-blue-500 outline-none"
                    value={tempHeadcount}
                    onChange={(e) => setTempHeadcount(parseInt(e.target.value, 10) || 0)}
                  />
                ) : (
                  <div>
                    <p className="text-xl font-bold text-slate-900">{targetHeadcount} 人</p>
                    {targetHeadcount !== actualTotalHeadcount && (
                      <p className="text-xs text-amber-500 mt-1">实际: {actualTotalHeadcount} 人</p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-100 text-amber-600 rounded-lg">
                <Target className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">人均目标</p>
                {isEditing ? (
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-slate-400 font-medium">¥</span>
                    <input 
                      type="number" 
                      min="0"
                      className="w-32 px-2 py-1 text-lg font-bold text-slate-900 bg-white border border-slate-300 rounded focus:ring-2 focus:ring-amber-500 outline-none"
                      value={tempPerCapita}
                      onChange={(e) => setTempPerCapita(Number(e.target.value))}
                    />
                  </div>
                ) : (
                  <p className="text-xl font-bold text-slate-900">¥{perCapitaTarget.toLocaleString()}</p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Main Target Visualization */}
        <div className="md:col-span-2 flex flex-col justify-center p-6 bg-slate-900 rounded-xl text-white relative overflow-hidden">
          {/* Background Pattern */}
          <div className="absolute top-0 right-0 p-8 opacity-10">
            <TrendingUp className="w-32 h-32" />
          </div>

          <div className="relative z-10">
            <div className="flex justify-between items-end mb-2">
              <div>
                <p className="text-slate-400 text-sm font-medium mb-1">年度总收款目标</p>
                <p className="text-3xl font-bold">¥{totalTarget.toLocaleString()}</p>
              </div>
              <div className="text-right">
                <p className="text-slate-400 text-sm font-medium mb-1">当前完成</p>
                <div className="flex items-baseline gap-2 justify-end">
                  <p className="text-2xl font-bold text-emerald-400">¥{totalPaid.toLocaleString()}</p>
                  <span className="text-sm text-slate-400">({progress.toFixed(1)}%)</span>
                </div>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="h-4 bg-slate-700 rounded-full overflow-hidden mb-4">
              <div 
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all duration-1000 ease-out relative"
                style={{ width: `${progress}%` }}
              >
                <div className="absolute top-0 right-0 bottom-0 w-1 bg-white/30 animate-pulse" />
              </div>
            </div>

            <div className="flex justify-between text-xs text-slate-400 font-medium">
              <span>0%</span>
              <span>尚需 ¥{remaining.toLocaleString()} 达标</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
