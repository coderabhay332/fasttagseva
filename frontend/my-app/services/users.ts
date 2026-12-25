import api from './api';

export const login = (phone: string, password: string) => api.post('/users/login', { phone, password });
export const signup = (userData: { name: string; phone: string; email?: string; password: string; confirmPassword: string }) => 
	api.post('/users/create', userData);
export const me = () => api.get('/users/me');


export const forgotPassword = (email: string) => api.post('/users/forgot-password', { email });
export const resetPassword = (data: { token: string; password: string; confirmPassword: string }) => 
    api.post('/users/reset-password', data);

