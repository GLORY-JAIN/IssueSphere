import axiosClient from './axiosClient';

export const issueApi = {
  getProjectIssues: async (projectId, params = {}) => {
    const { data } = await axiosClient.get(`/projects/${projectId}/issues`, { params });
    return {
      issues: data.data.issues,
      meta: data.meta,
    };
  },

  createIssue: async (projectId, payload) => {
    const { data } = await axiosClient.post(`/projects/${projectId}/issues`, payload);
    return data.data.issue;
  },

  getMyIssues: async (params = {}) => {
    const { data } = await axiosClient.get('/issues/my', { params });
    return {
      issues: data.data.issues,
      meta: data.meta,
    };
  },

  getIssueById: async (issueId) => {
    const { data } = await axiosClient.get(`/issues/${issueId}`);
    return data.data.issue;
  },

  updateIssue: async (issueId, payload) => {
    const { data } = await axiosClient.patch(`/issues/${issueId}`, payload);
    return data.data.issue;
  },

  deleteIssue: async (issueId) => {
    const { data } = await axiosClient.delete(`/issues/${issueId}`);
    return data;
  },
};
