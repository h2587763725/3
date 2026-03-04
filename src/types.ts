export interface Group {
  id: string;
  name: string;
  headcount: number;
}

export interface Project {
  id: string;
  groupId: string;
  name: string;
  client: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'completed' | 'on-hold' | 'delayed';
  workProgress: number; // 0-100
  totalAmount: number;
  paidAmount: number;
}

export interface HistoryRecord {
  id: string;
  timestamp: number;
  projects: Project[];
  groups: Group[];
}

export const MOCK_GROUPS: Group[] = [
  { id: 'g1', name: '开发一组', headcount: 5 },
  { id: 'g2', name: '设计组', headcount: 3 },
  { id: 'g3', name: '运维组', headcount: 2 },
];

export const MOCK_PROJECTS: Project[] = [
  {
    id: '1',
    groupId: 'g1',
    name: 'Website Redesign',
    client: 'Acme Corp',
    startDate: '2023-01-15',
    endDate: '2023-06-30',
    status: 'active',
    workProgress: 75,
    totalAmount: 50000,
    paidAmount: 25000,
  },
  {
    id: '2',
    groupId: 'g1',
    name: 'Mobile App Development',
    client: 'TechStart Inc',
    startDate: '2023-03-01',
    endDate: '2023-09-15',
    status: 'delayed',
    workProgress: 40,
    totalAmount: 120000,
    paidAmount: 30000,
  },
  {
    id: '3',
    groupId: 'g2',
    name: 'Data Migration',
    client: 'Global Logistics',
    startDate: '2023-02-10',
    endDate: '2023-04-30',
    status: 'completed',
    workProgress: 100,
    totalAmount: 15000,
    paidAmount: 15000,
  },
  {
    id: '4',
    groupId: 'g2',
    name: 'SEO Optimization',
    client: 'Local Bakery',
    startDate: '2023-05-01',
    endDate: '2023-08-01',
    status: 'active',
    workProgress: 20,
    totalAmount: 5000,
    paidAmount: 1000,
  },
  {
    id: '5',
    groupId: 'g3',
    name: 'Cloud Infrastructure Setup',
    client: 'NextGen Solutions',
    startDate: '2023-04-15',
    endDate: '2023-10-30',
    status: 'on-hold',
    workProgress: 10,
    totalAmount: 80000,
    paidAmount: 0,
  },
];
