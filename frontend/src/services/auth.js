import api from './api'

export const authService = {
  login: (email, password) =>
    api.post('/api/auth/login', { email, password }),

  register: (data) =>
    api.post('/api/auth/register', data),

  logout: () =>
    api.post('/api/auth/logout').finally(() => localStorage.clear()),

  getMe: () =>
    api.get('/api/auth/me'),

  updateMe: (data) =>
    api.put('/api/auth/me', data),
}
