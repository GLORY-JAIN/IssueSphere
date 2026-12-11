import axiosClient from './axiosClient';

export const activityApi = {
  getRecentActivity: async (params = {}) => {
    const { data } = await axiosClient.get('/activity', { params });
    return data.data;
  },
};
