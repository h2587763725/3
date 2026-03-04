import { Project, Group } from '../types';

export function parseCSV(csvText: string): { projects: Project[], groups: Group[], targetPerCapita?: number, targetHeadcount?: number } {
  const lines = csvText.split(/\r?\n/).filter(line => line.trim() !== '');
  if (lines.length < 2) return { projects: [], groups: [] };

  // Parse headers
  const headers = parseCSVLine(lines[0]);
  const headerMap = new Map<string, number>();
  headers.forEach((h, i) => headerMap.set(h.trim(), i));

  const projects: Project[] = [];
  const groupsMap = new Map<string, Group>();
  let foundTargetPerCapita: number | undefined = undefined;
  let foundTargetHeadcount: number | undefined = undefined;

  // Helper to get value by header name
  const getValue = (row: string[], header: string): string => {
    const index = headerMap.get(header);
    return index !== undefined && row[index] !== undefined ? row[index] : '';
  };

  // Process rows
  for (let i = 1; i < lines.length; i++) {
    const row = parseCSVLine(lines[i]);
    if (row.length < 2) continue; // Skip empty/malformed rows

    const groupName = getValue(row, '所属分组') || '未分组';
    const groupHeadcountStr = getValue(row, '分组人数');
    const targetPerCapitaStr = getValue(row, '人均目标 (¥)');
    const targetHeadcountStr = getValue(row, '团队目标人数');

    // Capture global targets if available (take from first valid row)
    if (foundTargetPerCapita === undefined && targetPerCapitaStr) {
      const val = Number(targetPerCapitaStr);
      if (!isNaN(val)) foundTargetPerCapita = val;
    }

    if (foundTargetHeadcount === undefined && targetHeadcountStr) {
      const val = Number(targetHeadcountStr);
      if (!isNaN(val)) foundTargetHeadcount = val;
    }
    
    // Create or get group
    if (!groupsMap.has(groupName)) {
      groupsMap.set(groupName, {
        id: `g-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        name: groupName,
        headcount: Number(groupHeadcountStr) || 0 // Use imported headcount or default to 0
      });
    } else {
      // Update headcount if we found a non-zero one and current is 0 (or just trust the latest row)
      const existing = groupsMap.get(groupName)!;
      const newHeadcount = Number(groupHeadcountStr);
      if (newHeadcount > 0 && existing.headcount === 0) {
        existing.headcount = newHeadcount;
      }
    }
    const group = groupsMap.get(groupName)!;

    // Create project
    const project: Project = {
      id: `p-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      groupId: group.id,
      name: getValue(row, '项目名称') || '未命名项目',
      client: getValue(row, '客户'),
      startDate: getValue(row, '开始日期'),
      endDate: getValue(row, '结束日期'),
      status: getStatusFromLabel(getValue(row, '状态')),
      totalAmount: Number(getValue(row, '总金额 (¥)')) || 0,
      paidAmount: Number(getValue(row, '已付金额 (¥)')) || 0,
      workProgress: Number(getValue(row, '工作进度 (%)')) || 0,
    };

    projects.push(project);
  }

  return {
    projects,
    groups: Array.from(groupsMap.values()),
    targetPerCapita: foundTargetPerCapita,
    targetHeadcount: foundTargetHeadcount
  };
}

function parseCSVLine(text: string): string[] {
  const result: string[] = [];
  let currentField = '';
  let inQuotes = false;
  
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    
    if (char === '"') {
      if (inQuotes && text[i + 1] === '"') {
        // Escaped quote
        currentField += '"';
        i++;
      } else {
        // Toggle quotes
        inQuotes = !inQuotes;
      }
    } else if (char === ',' && !inQuotes) {
      // End of field
      result.push(currentField);
      currentField = '';
    } else {
      currentField += char;
    }
  }
  result.push(currentField);
  
  return result;
}

function getStatusFromLabel(label: string): Project['status'] {
  switch (label) {
    case '进行中': return 'active';
    case '已完成': return 'completed';
    case '暂停': return 'on-hold';
    case '延期': return 'delayed';
    default: return 'active';
  }
}
