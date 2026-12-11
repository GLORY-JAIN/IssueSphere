import axiosClient from './axiosClient';

export const userApi = {
  searchUsers: async (search = '') => {
    const { data } = await axiosClient.get('/users', {
      params: search ? { search } : {},
    });
    return data.data.users;
  },
};
