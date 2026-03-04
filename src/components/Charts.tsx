import { Project, Group } from "../types";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';

interface ChartsProps {
  projects: Project[];
  groups: Group[];
}

const COLORS = [
  '#6366f1', // Indigo
  '#ec4899', // Pink
  '#8b5cf6', // Violet
  '#f59e0b', // Amber
  '#10b981', // Emerald
  '#3b82f6', // Blue
  '#ef4444', // Red
  '#14b8a6', // Teal
];

export function Charts({ projects, groups }: ChartsProps) {
  // Create a map of group colors
  const groupColorMap = groups.reduce((acc, group, index) => {
    acc[group.id] = COLORS[index % COLORS.length];
    return acc;
  }, {} as Record<string, string>);

  // Create a map of group names
  const groupNameMap = groups.reduce((acc, group) => {
    acc[group.id] = group.name;
    return acc;
  }, {} as Record<string, string>);

  // Data for Work vs Payment Comparison
  // Sort projects by group first
  const sortedProjects = [...projects].sort((a, b) => {
    const groupA = groupNameMap[a.groupId] || '';
    const groupB = groupNameMap[b.groupId] || '';
    return groupA.localeCompare(groupB);
  });

  const comparisonData = sortedProjects.map(p => ({
    name: p.name.length > 10 ? p.name.substring(0, 10) + '...' : p.name,
    fullName: p.name,
    groupName: groupNameMap[p.groupId] || '未分组',
    work: p.workProgress,
    payment: (p.paidAmount / p.totalAmount) * 100,
    color: groupColorMap[p.groupId] || '#94a3b8', // Default slate-400
  }));

  // Data for Total Financials
  const totalAmount = projects.reduce((acc, p) => acc + p.totalAmount, 0);
  const totalPaid = projects.reduce((acc, p) => acc + p.paidAmount, 0);
  const totalRemaining = totalAmount - totalPaid;

  const financialData = [
    { name: '已支付', value: totalPaid, color: '#10b981' }, // emerald-500
    { name: '未支付', value: totalRemaining, color: '#e2e8f0' }, // slate-200
  ];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-white p-3 border border-slate-200 shadow-lg rounded-lg text-sm">
          <p className="font-medium text-slate-900 mb-1">{data.fullName}</p>
          <p className="text-xs text-slate-500 mb-2">分组: {data.groupName}</p>
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center gap-2 mb-1">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
              <span className="text-slate-600">{entry.name}:</span>
              <span className="font-medium text-slate-900">
                {typeof entry.value === 'number' ? entry.value.toFixed(1) : entry.value}%
              </span>
            </div>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* Comparison Chart */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm lg:col-span-2">
        <h3 className="text-lg font-semibold text-slate-900 mb-6">项目进度对比 (工作 vs 汇款)</h3>
        <div className="h-[400px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              layout="vertical"
              data={comparisonData}
              margin={{ top: 20, right: 30, left: 40, bottom: 5 }}
              barGap={4}
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
              <XAxis 
                type="number"
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }}
                unit="%"
              />
              <YAxis 
                type="category"
                dataKey="name" 
                axisLine={false} 
                tickLine={false} 
                tick={{ fill: '#64748b', fontSize: 12 }}
                width={100}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
              <Legend 
                verticalAlign="top" 
                height={36} 
                iconType="circle"
                wrapperStyle={{ paddingTop: '0px', paddingBottom: '20px' }}
              />
              <Bar 
                name="工作进度" 
                dataKey="work" 
                radius={[0, 4, 4, 0]} 
                barSize={12}
              >
                {comparisonData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
              <Bar 
                name="汇款进度" 
                dataKey="payment" 
                fill="#10b981" 
                radius={[0, 4, 4, 0]} 
                barSize={12}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm flex flex-col">
        <h3 className="text-lg font-semibold text-slate-900 mb-2">总体资金概况</h3>
        <div className="flex-1 flex flex-col justify-center items-center relative">
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={financialData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  stroke="none"
                >
                  {financialData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip 
                  formatter={(value: number) => `¥${value.toLocaleString()}`}
                  contentStyle={{ borderRadius: '8px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                />
              </PieChart>
            </ResponsiveContainer>
            {/* Center Text */}
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">已支付</span>
              <span className="text-2xl font-bold text-slate-900">
                {((totalPaid / totalAmount) * 100).toFixed(0)}%
              </span>
            </div>
          </div>
          
          <div className="w-full mt-4 space-y-3">
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-sm text-slate-600">已支付金额</span>
              </div>
              <span className="font-semibold text-slate-900">¥{totalPaid.toLocaleString()}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-slate-200" />
                <span className="text-sm text-slate-600">剩余金额</span>
              </div>
              <span className="font-semibold text-slate-900">¥{totalRemaining.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
