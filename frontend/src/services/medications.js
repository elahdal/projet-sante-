import api from './api'

export const medicationService = {
  list: () => api.get('/api/MedicationRequest/'),
  get: (id) => api.get(`/api/MedicationRequest/${id}`),
  create: (data) => api.post('/api/MedicationRequest/', data),
  update: (id, data) => api.put(`/api/MedicationRequest/${id}`, data),
}

export const observationService = {
  list: () => api.get('/api/Observation/'),
  get: (id) => api.get(`/api/Observation/${id}`),
  create: (data) => api.post('/api/Observation/', data),
}
