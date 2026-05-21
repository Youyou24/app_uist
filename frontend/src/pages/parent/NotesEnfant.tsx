import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { notesAPI } from '@/services/api'
import { GraduationCap, Filter } from 'lucide-react'

export default function NotesEnfant() {
  const [selectedEnfant, setSelectedEnfant] = useState('')
  const [page, setPage] = useState(1)

  const { data: enfants } = useQuery({
    queryKey: ['enfants'],
    queryFn: async () => {
      const response = await fetch('/api/v1/auth/liens-parents/')
      const data = await response.json()
      return data.results || []
    }
  })

  const { data: notes, isLoading } = useQuery({
    queryKey: ['notes-enfant', selectedEnfant, page],
    queryFn: () => notesAPI.list({ etudiant: selectedEnfant, statut: 'VALIDEE', page: page.toString() }).then(r => r.data),
    enabled: !!selectedEnfant
  })

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Notes de mes Enfants</h1>
        <p className="text-gray-600 mt-1">Consultation des notes validées de vos enfants</p>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 mb-6">
        <div className="flex items-center gap-4">
          <Filter className="w-5 h-5 text-gray-500" />
          <select
            value={selectedEnfant}
            onChange={(e) => setSelectedEnfant(e.target.value)}
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="">Sélectionner un enfant...</option>
            {enfants?.map((enfant: any) => (
              <option key={enfant.etudiant_id} value={enfant.etudiant_id}>
                {enfant.etudiant_nom} - {enfant.filiere_nom}
              </option>
            ))}
          </select>
        </div>
      </div>

      {selectedEnfant && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          {isLoading ? (
            <div className="p-8 text-center">Chargement...</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">ECUE</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Note</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Coefficient</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {notes?.results?.map((note: any) => (
                  <tr key={note.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{note.ecue_intitule}</div>
                      <div className="text-sm text-gray-500">{note.ecue_code}</div>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{note.type_evaluation}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-1 text-sm rounded-full font-medium ${
                        note.valeur >= 10 ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                      }`}>
                        {note.valeur}/20
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-700">{note.coefficient}</td>
                    <td className="px-4 py-3 text-gray-500 text-sm">
                      {new Date(note.date_validation).toLocaleDateString('fr-FR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  )
}
