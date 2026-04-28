import React, { useEffect, useState } from 'react'
import { appointmentService } from '../services/appointments'
import { Calendar, Plus, Clock, MapPin, X, Check } from 'lucide-react'
import { format, parseISO, addHours, startOfDay } from 'date-fns'
import { fr } from 'date-fns/locale'
import toast from 'react-hot-toast'

const STATUS_LABELS = {
  proposed: { label: 'En attente', color: 'bg-yellow-100 text-yellow-700' },
  booked: { label: 'Confirmé', color: 'bg-blue-100 text-blue-700' },
  arrived: { label: 'Arrivé', color: 'bg-purple-100 text-purple-700' },
  fulfilled: { label: 'Terminé', color: 'bg-green-100 text-green-700' },
  cancelled: { label: 'Annulé', color: 'bg-red-100 text-red-700' },
}

const SERVICE_TYPES = [
  'Consultation générale', 'Suivi chronique', 'Bilan annuel',
  'Urgence mineure', 'Téléconsultation', 'Vaccination', 'Autre',
]

export default function Appointments() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [filter, setFilter] = useState('all')
  const [form, setForm] = useState({
    service_type: 'Consultation générale',
    start_time: '',
    end_time: '',
    reason_code: '',
    comment: '',
    location: 'Clinique principale',
  })

  const load = () => {
    setLoading(true)
    appointmentService.list()
      .then(({ data }) => setAppointments(data.entry || []))
      .catch(() => toast.error('Erreur de chargement'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const handleCreate = async (e) => {
    e.preventDefault()
    try {
      await appointmentService.create(form)
      toast.success('Rendez-vous créé')
      setShowModal(false)
      setForm({ service_type: 'Consultation générale', start_time: '', end_time: '', reason_code: '', comment: '', location: 'Clinique principale' })
      load()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur')
    }
  }

  const handleCancel = async (id) => {
    if (!confirm('Annuler ce rendez-vous ?')) return
    try {
      await appointmentService.cancel(id)
      toast.success('Rendez-vous annulé')
      load()
    } catch { toast.error('Erreur') }
  }

  const setStartTime = (v) => {
    const end = addHours(new Date(v), 1)
    setForm({
      ...form,
      start_time: v,
      end_time: format(end, "yyyy-MM-dd'T'HH:mm"),
    })
  }

  const filtered = filter === 'all'
    ? appointments
    : appointments.filter(a => filter === 'upcoming'
      ? a.status !== 'cancelled' && new Date(a.start) > new Date()
      : a.status === filter)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rendez-vous</h1>
          <p className="text-gray-500 text-sm mt-1">{appointments.filter(a => a.status !== 'cancelled').length} rendez-vous actifs</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary flex items-center gap-2">
          <Plus size={16} /> Nouveau rendez-vous
        </button>
      </div>

      {/* Filtres */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {[['all', 'Tous'], ['upcoming', 'À venir'], ['booked', 'Confirmés'], ['cancelled', 'Annulés']].map(([v, l]) => (
          <button
            key={v}
            onClick={() => setFilter(v)}
            className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${filter === v ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => <div key={i} className="card animate-pulse h-24 bg-gray-100" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="card text-center py-12">
          <Calendar className="mx-auto text-gray-300 mb-3" size={48} />
          <p className="text-gray-500">Aucun rendez-vous trouvé</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((appt) => {
            const st = STATUS_LABELS[appt.status] || STATUS_LABELS.proposed
            return (
              <div key={appt.id} className="card flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Calendar size={22} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-gray-900">{appt.serviceType?.[0]?.text || 'Consultation'}</p>
                      <div className="flex items-center gap-3 mt-1 text-sm text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock size={14} />
                          {appt.start ? format(parseISO(appt.start), "d MMM yyyy 'à' HH:mm", { locale: fr }) : '—'}
                        </span>
                        {appt.location && (
                          <span className="flex items-center gap-1">
                            <MapPin size={14} /> {appt.location}
                          </span>
                        )}
                      </div>
                      {appt.reasonCode?.[0]?.text && (
                        <p className="text-sm text-gray-600 mt-1">Motif : {appt.reasonCode[0].text}</p>
                      )}
                    </div>
                    <span className={`badge ${st.color} flex-shrink-0`}>{st.label}</span>
                  </div>
                </div>
                {appt.status !== 'cancelled' && appt.status !== 'fulfilled' && (
                  <button onClick={() => handleCancel(appt.id)} className="text-gray-400 hover:text-red-500 transition-colors flex-shrink-0" title="Annuler">
                    <X size={18} />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Modal création */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md p-6 shadow-xl">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-gray-900">Nouveau rendez-vous</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600"><X size={20} /></button>
            </div>
            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type de consultation *</label>
                <select className="input-field" value={form.service_type} onChange={e => setForm({ ...form, service_type: e.target.value })}>
                  {SERVICE_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date et heure *</label>
                <input type="datetime-local" className="input-field" value={form.start_time} onChange={e => setStartTime(e.target.value)} required min={format(new Date(), "yyyy-MM-dd'T'HH:mm")} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Lieu</label>
                <input className="input-field" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Motif</label>
                <input className="input-field" value={form.reason_code} onChange={e => setForm({ ...form, reason_code: e.target.value })} placeholder="Ex: Douleur thoracique" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Commentaire</label>
                <textarea className="input-field" rows={2} value={form.comment} onChange={e => setForm({ ...form, comment: e.target.value })} />
              </div>
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="btn-secondary flex-1">Annuler</button>
                <button type="submit" className="btn-primary flex-1">Créer</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
