import axiosClient from './axiosClient';

export const analyticsApi = {
  getOverview: async (params = {}) => {
    const tzOffsetMinutes =
      params.tzOffsetMinutes !== undefined
        ? params.tzOffsetMinutes
        : -new Date().getTimezoneOffset();

    const { data } = await axiosClient.get('/analytics/overview', {
      params: { ...params, tzOffsetMinutes },
    });
    return data.data;
  },

  getProjectHealth: async (projectId) => {
    const { data } = await axiosClient.get(`/analytics/projects/${projectId}/health`);
    return data.data;
  },
};
