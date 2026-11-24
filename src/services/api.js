import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api';

// Origin without the /api prefix, for the few endpoints that live at the root
// (currently /health). Exported so no other module has to repeat the host.
export const API_ORIGIN = API_BASE_URL.replace(/\/api\/?$/, '');

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach the bearer token (when one exists) to every outgoing request.
// Doing it here keeps components free of any mutation of the shared instance
// and means the header survives a full page reload.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Auth api functions

export const authApi = {
  register: (userData) => api.post('/auth/register', userData),
  login: (credentials) => api.post('/auth/login', credentials),
  logout: () => api.post('/auth/logout'),
  getMe: () => api.get('/auth/me/'),
};
// resume api functions
export const resumeApi = {
  createResume: (resumeData) => api.post('/resumes', resumeData),
  getResumes: () => api.get('/resumes'),
  getResumeById: (id) => api.get(`/resumes/${id}`),
  updateResume: (id, resumeData) => api.put(`/resumes/${id}`, resumeData),
  duplicateResume: (id) => api.post(`/resumes/${encodeURIComponent(id)}/duplicate`),
  deleteResume: (id) => api.delete(`/resumes/${id}`),
};

// template api functions
export const templateApi = {
  getTemplates: () => api.get('/templates'),
  getTemplateById: (id) => api.get(`/templates/${id}`),
};

export const careerApi = {
  getJobs: (filters = {}) =>
    api.get("/career/jobs", { params: filters }),
  getHistory: (limit = 10) =>
    api.get("/career/history", { params: { limit } }),
  deleteHistory: (id) =>
    api.delete(`/career/history/${encodeURIComponent(id)}`),
  analyseResume: (resume, domain) =>
    api.post("/career/analyse", {
      resume,
      ...(domain && domain !== "All" ? { domain } : {}),
    }),
  analyseFile: (file, domain) => {
    const formData = new FormData();
    formData.append("resume", file);
    if (domain && domain !== "All") {
      formData.append("domain", domain);
    }
    return api.post("/career/analyse-file", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

/*
 * Account (signed-in user) and public password/email flows.
 * Snake_case bodies match the API contract (see backend docs/API.md).
 */
export const accountApi = {
  getProfile: () => api.get('/users/me'),
  updateProfile: (changes) => api.put('/users/me', changes),
  changePassword: (payload) => api.put('/users/me/password', payload),
  requestEmailChange: (payload) => api.post('/users/me/email', payload),
  confirmEmailChange: (token) => api.post('/users/email/confirm', { token }),
  forgotPassword: (email) => api.post('/auth/password/forgot', { email }),
  resetPassword: (payload) => api.post('/auth/password/reset', payload),
};

const enc = encodeURIComponent;

/* Admin (admin + super admin) and super-admin user management. */
export const adminApi = {
  listTemplates: () => api.get('/admin/templates'),
  createTemplate: (payload) => api.post('/admin/templates', payload),
  updateTemplate: (id, changes) => api.put(`/admin/templates/${enc(id)}`, changes),
  deleteTemplate: (id) => api.delete(`/admin/templates/${enc(id)}`),

  listDomains: () => api.get('/admin/domains'),
  getDomain: (name) => api.get(`/admin/domains/${enc(name)}`),
  createDomain: (payload) => api.post('/admin/domains', payload),
  renameDomain: (name, newName) => api.put(`/admin/domains/${enc(name)}`, { domain_name: newName }),
  addDomainSkills: (name, skills) => api.post(`/admin/domains/${enc(name)}/skills`, { skills }),
  updateDomainSkill: (id, changes) => api.put(`/admin/domain-skills/${enc(id)}`, changes),
  deleteDomainSkill: (id) => api.delete(`/admin/domain-skills/${enc(id)}`),

  listJobs: (params = {}) => api.get('/admin/jobs', { params }),
  getJob: (id) => api.get(`/admin/jobs/${enc(id)}`),
  createJob: (payload) => api.post('/admin/jobs', payload),
  updateJob: (id, changes) => api.put(`/admin/jobs/${enc(id)}`, changes),
  deleteJob: (id) => api.delete(`/admin/jobs/${enc(id)}`),

  listUsers: (params = {}) => api.get('/admin/users', { params }),
  getUser: (id) => api.get(`/admin/users/${enc(id)}`),
  setUserRole: (id, role) => api.patch(`/admin/users/${enc(id)}/role`, { role }),
  deleteUser: (id) => api.delete(`/admin/users/${enc(id)}`),
};

export default api;