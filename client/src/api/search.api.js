import axiosClient from './axiosClient';

export const searchApi = {
  globalSearch: async (q, limit = 6) => {
    const { data } = await axiosClient.get('/search', {
      params: { q, limit },
    });
    return data.data;
  },
};
