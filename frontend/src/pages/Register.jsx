import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { Heart, Shield } from 'lucide-react'
import toast from 'react-hot-toast'

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [consent, setConsent] = useState(false)
  const [form, setForm] = useState({
    email: '', password: '', first_name: '', last_name: '',
    date_of_birth: '', phone: '', address: '', ramq: '',
  })

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!consent) { toast.error('Vous devez accepter le consentement Loi 25'); return }
    if (form.password.length < 8) { toast.error('Mot de passe: minimum 8 caractères'); return }
    setLoading(true)
    try {
      await register({ ...form, consent: true })
      toast.success('Compte créé avec succès')
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Erreur lors de la création du compte')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-6">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Heart className="text-blue-600" size={28} />
            <span className="text-2xl font-bold text-gray-900">SantéCloud</span>
          </div>
        </div>

        <div className="card">
          <h1 className="text-xl font-semibold text-gray-900 mb-6">Créer un compte patient</h1>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Prénom *</label>
                <input className="input-field" value={form.first_name} onChange={set('first_name')} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input className="input-field" value={form.last_name} onChange={set('last_name')} required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Courriel *</label>
              <input type="email" className="input-field" value={form.email} onChange={set('email')} required />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mot de passe *</label>
              <input type="password" className="input-field" value={form.password} onChange={set('password')} required minLength={8} placeholder="Minimum 8 caractères" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de naissance</label>
                <input type="date" className="input-field" value={form.date_of_birth} onChange={set('date_of_birth')} />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <input type="tel" className="input-field" value={form.phone} onChange={set('phone')} placeholder="514-000-0000" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Numéro RAMQ</label>
              <input className="input-field" value={form.ramq} onChange={set('ramq')} placeholder="ABCD 1234 5678" />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
              <input className="input-field" value={form.address} onChange={set('address')} placeholder="123 rue Example, Montréal, QC" />
            </div>

            {/* Consentement Loi 25 */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex gap-3">
                <input
                  type="checkbox"
                  id="consent"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 text-blue-600"
                />
                <label htmlFor="consent" className="text-sm text-gray-700">
                  <span className="font-medium flex items-center gap-1 mb-1">
                    <Shield size={14} className="text-blue-600" />
                    Consentement Loi 25 — Québec
                  </span>
                  J'accepte que mes données personnelles de santé soient collectées, stockées de manière chiffrée (AES-256) et utilisées conformément à la Loi 25 du Québec sur la protection des renseignements personnels.
                </label>
              </div>
            </div>

            <button type="submit" disabled={loading || !consent} className="btn-primary w-full">
              {loading ? 'Création...' : 'Créer mon compte'}
            </button>
          </form>

          <p className="text-center text-sm text-gray-600 mt-4">
            Déjà un compte ?{' '}
            <Link to="/login" className="text-blue-600 hover:underline font-medium">Se connecter</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
