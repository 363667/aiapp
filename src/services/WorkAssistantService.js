import { store } from '../store';
import { addLog } from '../store/slices/devSlice';
import AsyncStorage from '@react-native-async-storage/async-storage';

const WORK_STORAGE_KEY = '@WorkAssistant:data';

class WorkAssistantService {
  constructor() {
    this.emails = [];
    this.documents = [];
    this.meetings = [];
    this.tasks = [];
    this.projects = [];
    this.contacts = [];
    this.calendar = [];
  }

  async initialize() {
    try {
      console.log('初始化工作助手服务...');
      await this.loadData();
      this.isInitialized = true;
      console.log('工作助手服务初始化完成');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '工作助手服务初始化完成',
        source: 'WorkAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('初始化工作助手服务失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `初始化工作助手服务失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      return false;
    }
  }

  async loadData() {
    try {
      const data = await AsyncStorage.getItem(WORK_STORAGE_KEY);
      if (data) {
        const parsedData = JSON.parse(data);
        this.emails = parsedData.emails || [];
        this.documents = parsedData.documents || [];
        this.meetings = parsedData.meetings || [];
        this.tasks = parsedData.tasks || [];
        this.projects = parsedData.projects || [];
        this.contacts = parsedData.contacts || [];
        this.calendar = parsedData.calendar || [];
      }
    } catch (error) {
      console.error('加载工作数据失败:', error);
    }
  }

  async saveData() {
    try {
      const data = {
        emails: this.emails,
        documents: this.documents,
        meetings: this.meetings,
        tasks: this.tasks,
        projects: this.projects,
        contacts: this.contacts,
        calendar: this.calendar,
      };
      await AsyncStorage.setItem(WORK_STORAGE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('保存工作数据失败:', error);
    }
  }

  async getEmails(folder = 'inbox') {
    try {
      console.log(`获取邮件: ${folder}`);
      
      // 实际项目中，这里应该调用真实的邮件API
      // 这里使用模拟数据
      if (this.emails.length === 0) {
        this.emails = this.generateMockEmails();
        await this.saveData();
      }
      
      let filteredEmails = this.emails;
      if (folder !== 'all') {
        filteredEmails = this.emails.filter(email => email.folder === folder);
      }
      
      // 按时间排序，最新的在前
      filteredEmails.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      return filteredEmails;
    } catch (error) {
      console.error('获取邮件失败:', error);
      throw error;
    }
  }

  generateMockEmails() {
    return [
      {
        id: '1',
        subject: 'Meeting Reminder: Project Kickoff',
        from: 'john.doe@example.com',
        to: 'you@example.com',
        body: 'Hi,\n\nJust a reminder about our project kickoff meeting tomorrow at 10 AM. Please come prepared with your initial ideas.\n\nBest regards,\nJohn',
        folder: 'inbox',
        read: false,
        timestamp: new Date().toISOString(),
        attachments: [],
      },
      {
        id: '2',
        subject: 'Document: Project Proposal',
        from: 'jane.smith@example.com',
        to: 'you@example.com',
        body: 'Hi,\n\nPlease find attached the project proposal for review. Let me know if you have any questions.\n\nThanks,\nJane',
        folder: 'inbox',
        read: false,
        timestamp: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        attachments: [
          {
            id: '1',
            name: 'project_proposal.pdf',
            size: '2.5 MB',
            type: 'application/pdf',
          },
        ],
      },
      {
        id: '3',
        subject: 'Weekly Report',
        from: 'you@example.com',
        to: 'manager@example.com',
        body: 'Hi,\n\nPlease find my weekly report attached.\n\nBest regards,\nYou',
        folder: 'sent',
        read: true,
        timestamp: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
        attachments: [
          {
            id: '2',
            name: 'weekly_report.docx',
            size: '1.8 MB',
            type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          },
        ],
      },
    ];
  }

  async sendEmail(emailData) {
    try {
      console.log('发送邮件:', emailData.subject);
      
      const newEmail = {
        id: Date.now().toString(),
        subject: emailData.subject,
        from: emailData.from || 'you@example.com',
        to: emailData.to,
        cc: emailData.cc || [],
        bcc: emailData.bcc || [],
        body: emailData.body,
        folder: 'sent',
        read: true,
        timestamp: new Date().toISOString(),
        attachments: emailData.attachments || [],
      };
      
      this.emails.push(newEmail);
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `发送邮件: ${emailData.subject}`,
        source: 'WorkAssistantService',
      }));
      
      return newEmail;
    } catch (error) {
      console.error('发送邮件失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `发送邮件失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      throw error;
    }
  }

  async markEmailAsRead(emailId) {
    const emailIndex = this.emails.findIndex(email => email.id === emailId);
    if (emailIndex !== -1) {
      this.emails[emailIndex].read = true;
      await this.saveData();
      return this.emails[emailIndex];
    }
    throw new Error('邮件不存在');
  }

  async moveEmailToFolder(emailId, folder) {
    const emailIndex = this.emails.findIndex(email => email.id === emailId);
    if (emailIndex !== -1) {
      this.emails[emailIndex].folder = folder;
      await this.saveData();
      return this.emails[emailIndex];
    }
    throw new Error('邮件不存在');
  }

  async getDocuments() {
    try {
      console.log('获取文档');
      
      // 实际项目中，这里应该调用真实的文档API
      // 这里使用模拟数据
      if (this.documents.length === 0) {
        this.documents = this.generateMockDocuments();
        await this.saveData();
      }
      
      return this.documents;
    } catch (error) {
      console.error('获取文档失败:', error);
      throw error;
    }
  }

  generateMockDocuments() {
    return [
      {
        id: '1',
        name: 'Project Proposal',
        type: 'document',
        format: 'pdf',
        size: '2.5 MB',
        location: 'Google Drive',
        lastModified: new Date().toISOString(),
        owner: 'You',
        sharedWith: ['John Doe', 'Jane Smith'],
        status: 'draft',
      },
      {
        id: '2',
        name: 'Weekly Report',
        type: 'document',
        format: 'docx',
        size: '1.8 MB',
        location: 'OneDrive',
        lastModified: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
        owner: 'You',
        sharedWith: ['Manager'],
        status: 'completed',
      },
      {
        id: '3',
        name: 'Meeting Notes',
        type: 'document',
        format: 'txt',
        size: '0.5 MB',
        location: 'Local',
        lastModified: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
        owner: 'You',
        sharedWith: [],
        status: 'completed',
      },
    ];
  }

  async scheduleMeeting(meetingData) {
    try {
      console.log('安排会议:', meetingData.title);
      
      const newMeeting = {
        id: Date.now().toString(),
        title: meetingData.title,
        description: meetingData.description || '',
        participants: meetingData.participants || [],
        startTime: meetingData.startTime,
        endTime: meetingData.endTime,
        location: meetingData.location || '',
        recurrence: meetingData.recurrence || 'none',
        reminders: meetingData.reminders || [],
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      };
      
      this.meetings.push(newMeeting);
      
      // 添加到日历
      this.calendar.push({
        id: Date.now().toString(),
        type: 'meeting',
        title: meetingData.title,
        startTime: meetingData.startTime,
        endTime: meetingData.endTime,
        location: meetingData.location || '',
        description: meetingData.description || '',
        relatedId: newMeeting.id,
      });
      
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `安排会议: ${meetingData.title}`,
        source: 'WorkAssistantService',
      }));
      
      return newMeeting;
    } catch (error) {
      console.error('安排会议失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `安排会议失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      throw error;
    }
  }

  async getMeetings(startDate, endDate) {
    try {
      console.log(`获取会议: ${startDate} 到 ${endDate}`);
      
      // 实际项目中，这里应该调用真实的会议API
      // 这里使用模拟数据
      if (this.meetings.length === 0) {
        this.meetings = this.generateMockMeetings();
        await this.saveData();
      }
      
      let filteredMeetings = this.meetings;
      if (startDate && endDate) {
        filteredMeetings = this.meetings.filter(meeting => {
          const meetingStart = new Date(meeting.startTime);
          return meetingStart >= new Date(startDate) && meetingStart <= new Date(endDate);
        });
      }
      
      // 按时间排序
      filteredMeetings.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      
      return filteredMeetings;
    } catch (error) {
      console.error('获取会议失败:', error);
      throw error;
    }
  }

  generateMockMeetings() {
    return [
      {
        id: '1',
        title: 'Project Kickoff',
        description: 'Initial meeting to discuss project goals and timeline',
        participants: ['You', 'John Doe', 'Jane Smith', 'Manager'],
        startTime: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        endTime: new Date(Date.now() + 90000000).toISOString(), // 1 day from now + 1 hour
        location: 'Conference Room A',
        recurrence: 'none',
        reminders: ['15 minutes before'],
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        title: 'Weekly Team Meeting',
        description: 'Regular team meeting to discuss progress and issues',
        participants: ['You', 'John Doe', 'Jane Smith'],
        startTime: new Date(Date.now() + 604800000).toISOString(), // 1 week from now
        endTime: new Date(Date.now() + 608400000).toISOString(), // 1 week from now + 1 hour
        location: 'Virtual Meeting',
        recurrence: 'weekly',
        reminders: ['30 minutes before'],
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      },
    ];
  }

  async createTask(taskData) {
    try {
      console.log('创建任务:', taskData.title);
      
      const newTask = {
        id: Date.now().toString(),
        title: taskData.title,
        description: taskData.description || '',
        dueDate: taskData.dueDate,
        priority: taskData.priority || 'medium',
        status: 'todo', // todo, in_progress, completed
        assignee: taskData.assignee || 'You',
        projectId: taskData.projectId,
        tags: taskData.tags || [],
        createdAt: new Date().toISOString(),
      };
      
      this.tasks.push(newTask);
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `创建任务: ${taskData.title}`,
        source: 'WorkAssistantService',
      }));
      
      return newTask;
    } catch (error) {
      console.error('创建任务失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `创建任务失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      throw error;
    }
  }

  async getTasks(status) {
    try {
      console.log(`获取任务: ${status}`);
      
      // 实际项目中，这里应该调用真实的任务API
      // 这里使用模拟数据
      if (this.tasks.length === 0) {
        this.tasks = this.generateMockTasks();
        await this.saveData();
      }
      
      let filteredTasks = this.tasks;
      if (status) {
        filteredTasks = this.tasks.filter(task => task.status === status);
      }
      
      // 按优先级和截止日期排序
      filteredTasks.sort((a, b) => {
        const priorityOrder = { high: 0, medium: 1, low: 2 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      
      return filteredTasks;
    } catch (error) {
      console.error('获取任务失败:', error);
      throw error;
    }
  }

  generateMockTasks() {
    return [
      {
        id: '1',
        title: 'Review Project Proposal',
        description: 'Review the draft project proposal and provide feedback',
        dueDate: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        priority: 'high',
        status: 'todo',
        assignee: 'You',
        projectId: '1',
        tags: ['review', 'project'],
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        title: 'Prepare Weekly Report',
        description: 'Compile weekly progress report for manager',
        dueDate: new Date(Date.now() + 259200000).toISOString(), // 3 days from now
        priority: 'medium',
        status: 'todo',
        assignee: 'You',
        projectId: '1',
        tags: ['report', 'weekly'],
        createdAt: new Date().toISOString(),
      },
      {
        id: '3',
        title: 'Fix Bug in Application',
        description: 'Identify and fix the bug reported by user',
        dueDate: new Date(Date.now() + 604800000).toISOString(), // 1 week from now
        priority: 'high',
        status: 'in_progress',
        assignee: 'You',
        projectId: '2',
        tags: ['bug', 'development'],
        createdAt: new Date().toISOString(),
      },
    ];
  }

  async updateTaskStatus(taskId, status) {
    const taskIndex = this.tasks.findIndex(task => task.id === taskId);
    if (taskIndex !== -1) {
      this.tasks[taskIndex].status = status;
      this.tasks[taskIndex].updatedAt = new Date().toISOString();
      await this.saveData();
      return this.tasks[taskIndex];
    }
    throw new Error('任务不存在');
  }

  async createProject(projectData) {
    try {
      console.log('创建项目:', projectData.name);
      
      const newProject = {
        id: Date.now().toString(),
        name: projectData.name,
        description: projectData.description || '',
        startDate: projectData.startDate || new Date().toISOString(),
        endDate: projectData.endDate,
        members: projectData.members || ['You'],
        status: 'active', // active, completed, on_hold
        priority: projectData.priority || 'medium',
        milestones: projectData.milestones || [],
        createdAt: new Date().toISOString(),
      };
      
      this.projects.push(newProject);
      await this.saveData();
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: `创建项目: ${projectData.name}`,
        source: 'WorkAssistantService',
      }));
      
      return newProject;
    } catch (error) {
      console.error('创建项目失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `创建项目失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      throw error;
    }
  }

  async getProjects() {
    try {
      console.log('获取项目');
      
      // 实际项目中，这里应该调用真实的项目API
      // 这里使用模拟数据
      if (this.projects.length === 0) {
        this.projects = this.generateMockProjects();
        await this.saveData();
      }
      
      return this.projects;
    } catch (error) {
      console.error('获取项目失败:', error);
      throw error;
    }
  }

  generateMockProjects() {
    return [
      {
        id: '1',
        name: 'Website Redesign',
        description: 'Redesign company website to improve user experience',
        startDate: new Date().toISOString(),
        endDate: new Date(Date.now() + 2592000000).toISOString(), // 30 days from now
        members: ['You', 'John Doe', 'Jane Smith'],
        status: 'active',
        priority: 'high',
        milestones: [
          {
            id: '1',
            name: 'Design Phase',
            dueDate: new Date(Date.now() + 604800000).toISOString(), // 1 week from now
            status: 'in_progress',
          },
          {
            id: '2',
            name: 'Development Phase',
            dueDate: new Date(Date.now() + 1814400000).toISOString(), // 3 weeks from now
            status: 'pending',
          },
          {
            id: '3',
            name: 'Launch',
            dueDate: new Date(Date.now() + 2592000000).toISOString(), // 30 days from now
            status: 'pending',
          },
        ],
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        name: 'Mobile App Development',
        description: 'Develop new mobile app for iOS and Android',
        startDate: new Date(Date.now() - 604800000).toISOString(), // 1 week ago
        endDate: new Date(Date.now() + 5184000000).toISOString(), // 60 days from now
        members: ['You', 'John Doe'],
        status: 'active',
        priority: 'medium',
        milestones: [
          {
            id: '4',
            name: 'Requirements Gathering',
            dueDate: new Date(Date.now() - 259200000).toISOString(), // 3 days ago
            status: 'completed',
          },
          {
            id: '5',
            name: 'Design Phase',
            dueDate: new Date(Date.now() + 604800000).toISOString(), // 1 week from now
            status: 'in_progress',
          },
          {
            id: '6',
            name: 'Development Phase',
            dueDate: new Date(Date.now() + 3628800000).toISOString(), // 6 weeks from now
            status: 'pending',
          },
          {
            id: '7',
            name: 'Testing Phase',
            dueDate: new Date(Date.now() + 4733640000).toISOString(), // 8 weeks from now
            status: 'pending',
          },
          {
            id: '8',
            name: 'Launch',
            dueDate: new Date(Date.now() + 5184000000).toISOString(), // 60 days from now
            status: 'pending',
          },
        ],
        createdAt: new Date(Date.now() - 604800000).toISOString(), // 1 week ago
      },
    ];
  }

  async getContacts() {
    try {
      console.log('获取联系人');
      
      // 实际项目中，这里应该调用真实的联系人API
      // 这里使用模拟数据
      if (this.contacts.length === 0) {
        this.contacts = this.generateMockContacts();
        await this.saveData();
      }
      
      return this.contacts;
    } catch (error) {
      console.error('获取联系人失败:', error);
      throw error;
    }
  }

  generateMockContacts() {
    return [
      {
        id: '1',
        name: 'John Doe',
        email: 'john.doe@example.com',
        phone: '+1 (555) 123-4567',
        company: 'Example Inc.',
        position: 'Developer',
        department: 'Engineering',
        tags: ['work', 'developer'],
        lastContacted: new Date().toISOString(),
      },
      {
        id: '2',
        name: 'Jane Smith',
        email: 'jane.smith@example.com',
        phone: '+1 (555) 987-6543',
        company: 'Example Inc.',
        position: 'Designer',
        department: 'Design',
        tags: ['work', 'designer'],
        lastContacted: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
      },
      {
        id: '3',
        name: 'Manager',
        email: 'manager@example.com',
        phone: '+1 (555) 555-5555',
        company: 'Example Inc.',
        position: 'Project Manager',
        department: 'Management',
        tags: ['work', 'manager'],
        lastContacted: new Date(Date.now() - 172800000).toISOString(), // 2 days ago
      },
    ];
  }

  async getCalendar(startDate, endDate) {
    try {
      console.log(`获取日历: ${startDate} 到 ${endDate}`);
      
      // 实际项目中，这里应该调用真实的日历API
      // 这里使用模拟数据
      if (this.calendar.length === 0) {
        this.calendar = this.generateMockCalendar();
        await this.saveData();
      }
      
      let filteredCalendar = this.calendar;
      if (startDate && endDate) {
        filteredCalendar = this.calendar.filter(event => {
          const eventStart = new Date(event.startTime);
          return eventStart >= new Date(startDate) && eventStart <= new Date(endDate);
        });
      }
      
      // 按时间排序
      filteredCalendar.sort((a, b) => new Date(a.startTime) - new Date(b.startTime));
      
      return filteredCalendar;
    } catch (error) {
      console.error('获取日历失败:', error);
      throw error;
    }
  }

  generateMockCalendar() {
    return [
      {
        id: '1',
        type: 'meeting',
        title: 'Project Kickoff',
        startTime: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        endTime: new Date(Date.now() + 90000000).toISOString(), // 1 day from now + 1 hour
        location: 'Conference Room A',
        description: 'Initial meeting to discuss project goals and timeline',
        relatedId: '1',
      },
      {
        id: '2',
        type: 'task',
        title: 'Review Project Proposal',
        startTime: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        endTime: new Date(Date.now() + 86400000).toISOString(), // 1 day from now
        location: '',
        description: 'Review the draft project proposal and provide feedback',
        relatedId: '1',
      },
      {
        id: '3',
        type: 'meeting',
        title: 'Weekly Team Meeting',
        startTime: new Date(Date.now() + 604800000).toISOString(), // 1 week from now
        endTime: new Date(Date.now() + 608400000).toISOString(), // 1 week from now + 1 hour
        location: 'Virtual Meeting',
        description: 'Regular team meeting to discuss progress and issues',
        relatedId: '2',
      },
      {
        id: '4',
        type: 'task',
        title: 'Prepare Weekly Report',
        startTime: new Date(Date.now() + 259200000).toISOString(), // 3 days from now
        endTime: new Date(Date.now() + 259200000).toISOString(), // 3 days from now
        location: '',
        description: 'Compile weekly progress report for manager',
        relatedId: '2',
      },
    ];
  }

  async clearData() {
    try {
      this.emails = [];
      this.documents = [];
      this.meetings = [];
      this.tasks = [];
      this.projects = [];
      this.contacts = [];
      this.calendar = [];
      await AsyncStorage.removeItem(WORK_STORAGE_KEY);
      console.log('工作数据已清空');
      
      // 记录日志
      store.dispatch(addLog({
        level: 'info',
        message: '工作数据已清空',
        source: 'WorkAssistantService',
      }));
      
      return true;
    } catch (error) {
      console.error('清空工作数据失败:', error);
      
      // 记录错误日志
      store.dispatch(addLog({
        level: 'error',
        message: `清空工作数据失败: ${error.message}`,
        source: 'WorkAssistantService',
      }));
      
      throw error;
    }
  }
}

export const workAssistantService = new WorkAssistantService();
