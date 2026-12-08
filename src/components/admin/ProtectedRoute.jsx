import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

export default function ProtectedRoute({ children }) {
  const { session, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center bg-[#FAF5EE] text-[#3D2E27]">
        <p className="font-serif italic text-2xl tracking-[0.04em]">Bruna Xavier</p>
        <p className="mt-2 font-sans text-[10px] tracking-[0.3em] uppercase text-[#5A463B]">
          Verificando sessão...
        </p>
      </div>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" replace state={{ from: location }} />
  }

  return children
}