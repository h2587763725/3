import { Project, Group } from '../types';
import { exportToCSV } from './export';
import { parseCSV } from './import';

// Types for Google Drive API
interface GoogleFile {
  id: string;
  name: string;
  mimeType: string;
  createdTime?: string;
}

const SCOPES = 'https://www.googleapis.com/auth/drive.file';
const DISCOVERY_DOC = 'https://www.googleapis.com/discovery/v1/apis/drive/v3/rest';
const FOLDER_NAME = 'ProjectTracker_Backup';

export class GoogleDriveService {
  private tokenClient: any;
  private gapiInited = false;
  private gisInited = false;
  private accessToken: string | null = null;

  constructor(
    private clientId: string,
    private apiKey: string,
    private onInit: (success: boolean) => void
  ) {
    this.loadScripts();
  }

  private loadScripts() {
    const script1 = document.createElement('script');
    script1.src = 'https://apis.google.com/js/api.js';
    script1.async = true;
    script1.defer = true;
    script1.onload = () => this.gapiLoaded();
    document.body.appendChild(script1);

    const script2 = document.createElement('script');
    script2.src = 'https://accounts.google.com/gsi/client';
    script2.async = true;
    script2.defer = true;
    script2.onload = () => this.gisLoaded();
    document.body.appendChild(script2);
  }

  private async gapiLoaded() {
    window.gapi.load('client', async () => {
      await window.gapi.client.init({
        apiKey: this.apiKey,
        discoveryDocs: [DISCOVERY_DOC],
      });
      this.gapiInited = true;
      this.checkInit();
    });
  }

  private gisLoaded() {
    this.tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: this.clientId,
      scope: SCOPES,
      callback: (resp: any) => {
        if (resp.error !== undefined) {
          throw (resp);
        }
        this.accessToken = resp.access_token;
      },
    });
    this.gisInited = true;
    this.checkInit();
  }

  private checkInit() {
    if (this.gapiInited && this.gisInited) {
      this.onInit(true);
    }
  }

  public signIn(): Promise<string> {
    return new Promise((resolve, reject) => {
      this.tokenClient.callback = (resp: any) => {
        if (resp.error) {
          reject(resp);
        } else {
          this.accessToken = resp.access_token;
          resolve(resp.access_token);
        }
      };
      
      if (window.gapi.client.getToken() === null) {
        this.tokenClient.requestAccessToken({ prompt: 'consent' });
      } else {
        this.tokenClient.requestAccessToken({ prompt: '' });
      }
    });
  }

  public signOut() {
    const token = window.gapi.client.getToken();
    if (token !== null) {
      window.google.accounts.oauth2.revoke(token.access_token);
      window.gapi.client.setToken(null);
      this.accessToken = null;
    }
  }

  public get isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  // --- Drive Operations ---

  private async findOrCreateFolder(): Promise<string> {
    // 1. Search for folder
    const response = await window.gapi.client.drive.files.list({
      q: `mimeType='application/vnd.google-apps.folder' and name='${FOLDER_NAME}' and trashed=false`,
      fields: 'files(id, name)',
      spaces: 'drive',
    });

    const files = response.result.files;
    if (files && files.length > 0) {
      return files[0].id;
    }

    // 2. Create folder if not found
    const createResponse = await window.gapi.client.drive.files.create({
      resource: {
        name: FOLDER_NAME,
        mimeType: 'application/vnd.google-apps.folder',
      },
      fields: 'id',
    });

    return createResponse.result.id;
  }

  public async listBackups(): Promise<GoogleFile[]> {
    if (!this.accessToken) throw new Error('Not authenticated');

    const folderId = await this.findOrCreateFolder();
    const response = await window.gapi.client.drive.files.list({
      q: `'${folderId}' in parents and mimeType='text/csv' and trashed=false`,
      fields: 'files(id, name, createdTime, mimeType)',
      orderBy: 'createdTime desc',
    });

    return response.result.files || [];
  }

  public async uploadBackup(projects: Project[], groups: Group[], targetPerCapita: number, targetHeadcount: number | null, filename: string): Promise<void> {
    if (!this.accessToken) throw new Error('Not authenticated');

    const folderId = await this.findOrCreateFolder();

    // Generate CSV content (reusing logic from export.ts but returning string)
    // We need to duplicate the CSV generation logic here or refactor export.ts to return string
    // Let's refactor export.ts slightly or just copy the logic for simplicity to avoid breaking export.ts signature too much
    // Actually, let's just use the logic here.
    
    // --- CSV Generation Start ---
    const escape = (field: string | number | undefined | null) => {
        const stringField = String(field ?? '');
        if (stringField.includes(',') || stringField.includes('"') || stringField.includes('\n')) {
          return `"${stringField.replace(/"/g, '""')}"`;
        }
        return stringField;
    };
    const groupMap = new Map(groups.map(g => [g.id, g]));
    const headers = [
        '项目名称', '客户', '所属分组', '分组人数', '状态', 
        '开始日期', '结束日期', '总金额 (¥)', '已付金额 (¥)', 
        '工作进度 (%)', '汇款进度 (%)', '人均目标 (¥)', '团队目标人数'
    ];
    const rows = projects.map(p => {
        const group = groupMap.get(p.groupId);
        return [
          p.name, p.client, group ? group.name : '未分组', group ? group.headcount : 0,
          p.status === 'active' ? '进行中' : p.status === 'completed' ? '已完成' : p.status === 'on-hold' ? '暂停' : '延期',
          p.startDate, p.endDate, p.totalAmount, p.paidAmount, p.workProgress,
          p.totalAmount > 0 ? ((p.paidAmount / p.totalAmount) * 100).toFixed(2) : '0.00',
          targetPerCapita,
          targetHeadcount ?? ''
        ];
    });
    const csvContent = [
        headers.map(escape).join(','),
        ...rows.map(row => row.map(escape).join(','))
    ].join('\n');
    const fileContent = '\uFEFF' + csvContent;
    // --- CSV Generation End ---

    const file = new Blob([fileContent], { type: 'text/csv' });
    const metadata = {
      name: filename,
      mimeType: 'text/csv',
      parents: [folderId],
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', file);

    await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
      method: 'POST',
      headers: new Headers({ 'Authorization': 'Bearer ' + this.accessToken }),
      body: form,
    });
  }

  public async downloadFile(fileId: string): Promise<string> {
    if (!this.accessToken) throw new Error('Not authenticated');

    const response = await fetch(`https://www.googleapis.com/drive/v3/files/${fileId}?alt=media`, {
      method: 'GET',
      headers: new Headers({ 'Authorization': 'Bearer ' + this.accessToken }),
    });

    if (!response.ok) throw new Error('Download failed');
    return await response.text();
  }
}
