import { Project, Group } from '../types';

export function exportToCSV(projects: Project[], groups: Group[], targetPerCapita: number, targetHeadcount: number | null, filename: string) {
  // Helper to escape CSV fields
  const escape = (field: string | number | undefined | null) => {
    const stringField = String(field ?? '');
    if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
      return `"${stringField.replace(/"/g, '""')}"`;
    }
    return stringField;
  };

  // Create a map for group data
  const groupMap = new Map(groups.map(g => [g.id, g]));

  // Define headers
  const headers = [
    '项目名称',
    '客户',
    '所属分组',
    '分组人数',
    '状态',
    '开始日期',
    '结束日期',
    '总金额 (¥)',
    '已付金额 (¥)',
    '工作进度 (%)',
    '汇款进度 (%)',
    '人均目标 (¥)',
    '团队目标人数' // New
  ];

  // Generate rows
  const rows = projects.map(p => {
    const group = groupMap.get(p.groupId);
    return [
      p.name,
      p.client,
      group ? group.name : '未分组',
      group ? group.headcount : 0,
      getStatusLabel(p.status),
      p.startDate,
      p.endDate,
      p.totalAmount,
      p.paidAmount,
      p.workProgress,
      p.totalAmount > 0 ? ((p.paidAmount / p.totalAmount) * 100).toFixed(2) : '0.00',
      targetPerCapita,
      targetHeadcount ?? '' // Empty string if null
    ];
  });

  // Combine content
  const csvContent = [
    headers.map(escape).join(','),
    ...rows.map(row => row.map(escape).join(','))
  ].join('\n');

  // Create blob and download
  const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  if (link.download !== undefined) {
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

function getStatusLabel(status: Project['status']): string {
  switch (status) {
    case 'active': return '进行中';
    case 'completed': return '已完成';
    case 'on-hold': return '暂停';
    case 'delayed': return '延期';
    default: return status;
  }
}
