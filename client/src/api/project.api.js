import axiosClient from './axiosClient';

export const projectApi = {
  getProjects: async (params = {}) => {
    const { data } = await axiosClient.get('/projects', { params });
    return data.data.projects;
  },

  getProjectById: async (projectId) => {
    const { data } = await axiosClient.get(`/projects/${projectId}`);
    return data.data.project;
  },

  createProject: async (payload) => {
    const { data } = await axiosClient.post('/projects', payload);
    return data.data.project;
  },

  updateProject: async (projectId, payload) => {
    const { data } = await axiosClient.patch(`/projects/${projectId}`, payload);
    return data.data.project;
  },

  deleteProject: async (projectId) => {
    const { data } = await axiosClient.delete(`/projects/${projectId}`);
    return data;
  },

  addMember: async (projectId, payload) => {
    const { data } = await axiosClient.post(`/projects/${projectId}/members`, payload);
    return data.data.project;
  },

  removeMember: async (projectId, userId) => {
    const { data } = await axiosClient.delete(`/projects/${projectId}/members/${userId}`);
    return data.data.project;
  },
};
