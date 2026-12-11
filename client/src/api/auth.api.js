import axiosClient from './axiosClient';

export const authApi = {
  register: async (payload) => {
    const { data } = await axiosClient.post('/auth/register', payload);
    return data.data;
  },

  login: async (payload) => {
    const { data } = await axiosClient.post('/auth/login', payload);
    return data.data;
  },

  logout: async () => {
    const { data } = await axiosClient.post('/auth/logout');
    return data;
  },

  getMe: async () => {
    const { data } = await axiosClient.get('/auth/me');
    return data.data;
  },
};
