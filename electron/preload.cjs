const { contextBridge, ipcRenderer } = require("electron");

const desktopApi = {
  app: {
    getInfo: () => ipcRenderer.invoke("app:get-info"),
  },
  system: {
    health: () => ipcRenderer.invoke("system:health"),
  },
  auth: {
    login: (payload) => ipcRenderer.invoke("auth:login", payload),
    register: (payload) => ipcRenderer.invoke("auth:register", payload),
    logout: () => ipcRenderer.invoke("auth:logout"),
    getSession: () => ipcRenderer.invoke("auth:get-session"),
  },
  templates: {
    list: () => ipcRenderer.invoke("templates:list"),
    get: (id) => ipcRenderer.invoke("templates:get", id),
  },
  resumes: {
    list: () => ipcRenderer.invoke("resumes:list"),
    get: (id) => ipcRenderer.invoke("resumes:get", id),
    create: (payload) => ipcRenderer.invoke("resumes:create", payload),
    update: (id, payload) => ipcRenderer.invoke("resumes:update", id, payload),
    remove: (id) => ipcRenderer.invoke("resumes:remove", id),
    exportPdf: (payload) => ipcRenderer.invoke("resumes:export-pdf", payload),
  },
  career: {
    jobs: (filters) => ipcRenderer.invoke("career:jobs", filters),
    analyse: (resume) => ipcRenderer.invoke("career:analyse", resume),
    analyseFile: (file) => ipcRenderer.invoke("career:analyse-file", file),
  },
  account: {
    getProfile: () => ipcRenderer.invoke("account:get-profile"),
    updateProfile: (changes) => ipcRenderer.invoke("account:update-profile", changes),
    changePassword: (payload) => ipcRenderer.invoke("account:change-password", payload),
    requestEmailChange: (payload) => ipcRenderer.invoke("account:request-email-change", payload),
    confirmEmailChange: (token) => ipcRenderer.invoke("account:confirm-email-change", token),
    forgotPassword: (email) => ipcRenderer.invoke("account:forgot-password", email),
    resetPassword: (payload) => ipcRenderer.invoke("account:reset-password", payload),
  },
  admin: {
    listTemplates: () => ipcRenderer.invoke("admin:list-templates"),
    createTemplate: (payload) => ipcRenderer.invoke("admin:create-template", payload),
    updateTemplate: (id, changes) => ipcRenderer.invoke("admin:update-template", id, changes),
    listDomains: () => ipcRenderer.invoke("admin:list-domains"),
    getDomain: (name) => ipcRenderer.invoke("admin:get-domain", name),
    createDomain: (payload) => ipcRenderer.invoke("admin:create-domain", payload),
    renameDomain: (name, newName) => ipcRenderer.invoke("admin:rename-domain", name, newName),
    addDomainSkills: (name, skills) => ipcRenderer.invoke("admin:add-domain-skills", name, skills),
    updateDomainSkill: (id, changes) => ipcRenderer.invoke("admin:update-domain-skill", id, changes),
    listJobs: (params) => ipcRenderer.invoke("admin:list-jobs", params),
    getJob: (id) => ipcRenderer.invoke("admin:get-job", id),
    createJob: (payload) => ipcRenderer.invoke("admin:create-job", payload),
    updateJob: (id, changes) => ipcRenderer.invoke("admin:update-job", id, changes),
    listUsers: (params) => ipcRenderer.invoke("admin:list-users", params),
    getUser: (id) => ipcRenderer.invoke("admin:get-user", id),
    setUserRole: (id, role) => ipcRenderer.invoke("admin:set-user-role", id, role),
    deleteUser: (id) => ipcRenderer.invoke("admin:delete-user", id),
  },
  print: {
    getJob: (jobId) => ipcRenderer.invoke("print:get-job", jobId),
    ready: (jobId) => ipcRenderer.invoke("print:ready", jobId),
  },
};

contextBridge.exposeInMainWorld("resumePilotDesktop", desktopApi);
