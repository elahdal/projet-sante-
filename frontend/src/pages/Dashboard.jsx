import React, { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { Link } from 'react-router-dom'
import { appointmentService } from '../services/appointments'
import { medicationService } from '../services/medications'
import { Calendar, Pill, FileText, Activity, ArrowRight, Clock } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { fr } from 'date-fns/locale'
import api from '../services/api'

export default function Dashboard() {
  const { user } = useAuth()
  const [stats, setStats] = useState({ appointments: 0, medications: 0, observations: 0 })
  const [nextAppt, setNextAppt] = useState(null)
  const [health, setHealth] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      appointmentService.list(),
      medicationService.list(),
      api.get('/api/Observation/'),
      api.get('/health'),
    ]).then(([appts, meds, obs, h]) => {
      const entries = appts.data.entry || []
      const future = entries.filter(a => a.status !== 'cancelled' && new Date(a.start) > new Date())
      setStats({
        appointments: entries.filter(a => a.status !== 'cancelled').length,
        medications: (meds.data.entry || []).filter(m => m.status === 'active').length,
        observations: (obs.data.entry || []).length,
      })
      setNextAppt(future.sort((a, b) => new Date(a.start) - new Date(b.start))[0] || null)
      setHealth(h.data)
    }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  const statCards = [
    { label: 'Rendez-vous', value: stats.appointments, icon: Calendar, color: 'bg-blue-50 text-blue-600', to: '/appointments' },
    { label: 'Médicaments actifs', value: stats.medications, icon: Pill, color: 'bg-green-50 text-green-600', to: '/medications' },
    { label: 'Observations', value: stats.observations, icon: Activity, color: 'bg-purple-50 text-purple-600', to: '/records' },
    { label: 'Uptime système', value: health?.status === 'ok' ? '100%' : 'Vérif…', icon: FileText, color: 'bg-yellow-50 text-yellow-600', to: '/records' },
  ]

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          Bonjour{user?.first_name ? `, ${user.first_name}` : ''} 👋
        </h1>
        <p className="text-gray-500 mt-1">Voici un aperçu de votre dossier médical</p>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="card animate-pulse h-28 bg-gray-100" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {statCards.map(({ label, value, icon: Icon, color, to }) => (
            <Link key={label} to={to} className="card hover:shadow-md transition-shadow">
              <div className={`w-10 h-10 rounded-lg ${color} flex items-center justify-center mb-3`}>
                <Icon size={20} />
              </div>
              <p className="text-2xl font-bold text-gray-900">{value}</p>
              <p className="text-sm text-gray-500 mt-0.5">{label}</p>
            </Link>
          ))}
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {/* Prochain RDV */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Prochain rendez-vous</h2>
            <Link to="/appointments" className="text-blue-600 text-sm hover:underline flex items-center gap-1">
              Voir tout <ArrowRight size={14} />
            </Link>
          </div>
          {nextAppt ? (
            <div className="flex items-start gap-4 p-4 bg-blue-50 rounded-lg">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <Calendar size={20} className="text-white" />
              </div>
              <div>
                <p className="font-semibold text-gray-900">{nextAppt.serviceType?.[0]?.text || 'Consultation'}</p>
                <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                  <Clock size={14} />
                  {nextAppt.start ? format(parseISO(nextAppt.start), "d MMMM yyyy 'à' HH:mm", { locale: fr }) : 'Date non définie'}
                </p>
                {nextAppt.location && <p className="text-sm text-gray-500 mt-0.5">📍 {nextAppt.location}</p>}
              </div>
            </div>
          ) : (
            <div className="text-center py-6">
              <Calendar className="mx-auto text-gray-300 mb-2" size={40} />
              <p className="text-gray-500 text-sm">Aucun rendez-vous à venir</p>
              <Link to="/appointments" className="btn-primary inline-block mt-3 text-sm">
                Prendre un rendez-vous
              </Link>
            </div>
          )}
        </div>

        {/* État du système */}
        <div className="card">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">État du système</h2>
          {health ? (
            <div className="space-y-3">
              {Object.entries(health.components || {}).map(([name, status]) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 capitalize">{name}</span>
                  <span className={`badge ${status === 'ok' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {status === 'ok' ? '✓ Opérationnel' : '✗ Erreur'}
                  </span>
                </div>
              ))}
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <span className="text-sm text-gray-600">Version</span>
                <span className="text-sm text-gray-900">{health.version}</span>
              </div>
            </div>
          ) : (
            <div className="animate-pulse space-y-3">
              {[...Array(3)].map((_, i) => <div key={i} className="h-6 bg-gray-100 rounded" />)}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
