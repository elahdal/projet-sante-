import api from './api'

export const appointmentService = {
  list: () => api.get('/api/Appointment/'),
  get: (id) => api.get(`/api/Appointment/${id}`),
  create: (data) => api.post('/api/Appointment/', data),
  update: (id, data) => api.put(`/api/Appointment/${id}`, data),
  cancel: (id) => api.delete(`/api/Appointment/${id}`),
}
