/**
 * LoginPage - Point d'entrée unique d'authentification.
 * Accessible à tous les rôles avant redirection vers leur espace dédié.
 */
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useAuthStore } from '@/stores/authStore'
import toast from 'react-hot-toast'

const schema = z.object({
  username: z.string().min(1, 'Identifiant requis'),
  password: z.string().min(1, 'Mot de passe requis'),
})

type FormData = z.infer<typeof schema>

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  const onSubmit = async (data: FormData) => {
    setLoading(true)
    setErrorMsg('')
    try {
      await login(data.username, data.password)
      toast.success('Connexion réussie')
      navigate('/dashboard')
    } catch (err: any) {
      // Afficher le message d'erreur exact du backend
      const detail =
        err?.response?.data?.detail ||
        err?.response?.data?.non_field_errors?.[0] ||
        err?.message ||
        'Erreur de connexion'
      setErrorMsg(detail)
      toast.error(detail)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 to-blue-700 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-8">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-blue-700">UIST-2ITS</h1>
          <p className="text-gray-500 mt-1">Système de Gestion Universitaire</p>
          <p className="text-xs text-gray-400 mt-1">Côte d'Ivoire — Système LMD CAMES</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Identifiant / Matricule
            </label>
            <input
              {...register('username')}
              type="text"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Ex: admin, dg.konan, kb_2026_dawm_0001"
              autoComplete="username"
            />
            {errors.username && (
              <p className="text-red-500 text-xs mt-1">{errors.username.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mot de passe
            </label>
            <input
              {...register('password')}
              type="password"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              autoComplete="current-password"
            />
            {errors.password && (
              <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>
            )}
          </div>

          {/* Message d'erreur visible */}
          {errorMsg && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              <p className="text-red-600 text-sm">{errorMsg}</p>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        {/* Comptes de test */}
        <div className="mt-6 p-3 bg-gray-50 rounded-lg border border-gray-200">
          <p className="text-xs font-medium text-gray-600 mb-2">Comptes de test :</p>
          <div className="space-y-1 text-xs text-gray-500">
            <p><span className="font-mono bg-gray-100 px-1 rounded">admin</span> / Admin1234! — Super Admin</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">dg.konan</span> / Admin1234! — DG</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">dir.abidjan</span> / Admin1234! — Directeur</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">scolarite.abj</span> / Admin1234! — Scolarité</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">compta.abj</span> / Admin1234! — Comptabilité</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">ens.kone</span> / Admin1234! — Enseignant</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">parent.brou</span> / Parent1234! — Parent</p>
            <p><span className="font-mono bg-gray-100 px-1 rounded">kb_2026_dawm_0001</span> / Etudiant1234! — Étudiant</p>
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-4">
          UIST — Université Internationale des Sciences et Technologies
        </p>
      </div>
    </div>
  )
}
