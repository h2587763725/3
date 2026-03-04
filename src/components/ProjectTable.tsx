import { Project } from "../types";
import { cn } from "../lib/utils";
import { CheckCircle, AlertCircle, PauseCircle, Edit2, Trash2 } from "lucide-react";

interface ProjectTableProps {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDelete: (id: string) => void;
}

const statusConfig = {
  active: { color: "bg-emerald-100 text-emerald-700", icon: CheckCircle, label: "进行中" },
  completed: { color: "bg-blue-100 text-blue-700", icon: CheckCircle, label: "已完成" },
  "on-hold": { color: "bg-amber-100 text-amber-700", icon: PauseCircle, label: "暂停" },
  delayed: { color: "bg-red-100 text-red-700", icon: AlertCircle, label: "延期" },
};

export function ProjectTable({ projects, onEdit, onDelete }: ProjectTableProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200">
            <tr>
              <th className="px-6 py-4">项目名称 / 客户</th>
              <th className="px-6 py-4">状态</th>
              <th className="px-6 py-4">工作进度</th>
              <th className="px-6 py-4">汇款进度</th>
              <th className="px-6 py-4">资金概况</th>
              <th className="px-6 py-4">周期</th>
              <th className="px-6 py-4 text-right">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {projects.map((project) => {
              const status = statusConfig[project.status];
              const StatusIcon = status.icon;
              const paymentProgress = (project.paidAmount / project.totalAmount) * 100;

              return (
                <tr key={project.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="font-medium text-slate-900">{project.name}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{project.client}</div>
                  </td>
                  <td className="px-6 py-4">
                    <div className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium", status.color)}>
                      <StatusIcon className="w-3.5 h-3.5" />
                      {status.label}
                    </div>
                  </td>
                  <td className="px-6 py-4 w-48">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-indigo-500 rounded-full" 
                          style={{ width: `${project.workProgress}%` }}
                        />
                      </div>
                      <span className="text-slate-700 font-medium w-9 text-right">{project.workProgress}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 w-48">
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div 
                          className="h-full bg-emerald-500 rounded-full" 
                          style={{ width: `${paymentProgress}%` }}
                        />
                      </div>
                      <span className="text-slate-700 font-medium w-9 text-right">{paymentProgress.toFixed(0)}%</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-slate-900 font-medium">¥{project.totalAmount.toLocaleString()}</div>
                    <div className="text-slate-500 text-xs mt-0.5">已付: ¥{project.paidAmount.toLocaleString()}</div>
                  </td>
                  <td className="px-6 py-4 text-slate-500 text-xs">
                    <div>{project.startDate}</div>
                    <div className="mt-0.5">至 {project.endDate}</div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <button 
                        onClick={() => onEdit(project)}
                        className="p-2 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="编辑"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button 
                        onClick={() => onDelete(project.id)}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
