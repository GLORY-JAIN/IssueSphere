import axiosClient from './axiosClient';

export const dashboardApi = {
  getSummary: async () => {
    const { data } = await axiosClient.get('/dashboard/summary');
    return data.data;
  },
};
