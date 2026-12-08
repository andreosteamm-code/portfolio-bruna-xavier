import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export default function AdminLogin() {
  const { session, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const redirectTo = location.state?.from?.pathname || '/admin'

  if (!loading && session) {
    return <Navigate to={redirectTo} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setErrorMessage('')
    setSubmitting(true)

    try {
      await signIn(email, password)
      navigate(redirectTo, { replace: true })
    } catch (err) {
      const msg = err?.message || ''
      if (msg.toLowerCase().includes('invalid login credentials')) {
        setErrorMessage('E-mail ou senha incorretos. Tente novamente.')
      } else {
        setErrorMessage(msg || 'Não foi possível entrar agora. Tente novamente.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 overflow-y-auto golden-hour-bg flex items-center justify-center px-6 py-10">
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-[#FDFBF7]/90 backdrop-blur-md border border-[#3D2E27]/12 px-8 py-10 sm:px-10 sm:py-12 shadow-[0_24px_60px_-24px_rgba(61,46,39,0.16)]"
      >
        <div className="text-center mb-8">
          <h1 className="font-serif font-light text-3xl sm:text-4xl tracking-[0.05em] text-[#3D2E27]">
            Bruna Xavier
          </h1>
          <p className="mt-2 font-sans text-[10px] tracking-[0.32em] uppercase text-[#5A463B]">
            Acesso Administrativo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label
              htmlFor="admin-email"
              className="block font-sans text-[10px] tracking-[0.24em] uppercase text-[#5A463B] mb-2"
            >
              E-mail
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="bruna@exemplo.com"
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-3 text-sm text-[#3D2E27] placeholder:text-[#7D675B]/60 focus:outline-none focus:border-[#3D2E27] transition-colors"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block font-sans text-[10px] tracking-[0.24em] uppercase text-[#5A463B] mb-2"
            >
              Senha
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#FAF5EE] border border-[#3D2E27]/20 px-4 py-3 text-sm text-[#3D2E27] placeholder:text-[#7D675B]/60 focus:outline-none focus:border-[#3D2E27] transition-colors"
            />
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="text-xs text-[#9E3B2B] bg-[#F7E5E1] border border-[#9E3B2B]/20 px-3.5 py-2.5"
            >
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full cursor-pointer border border-[#3D2E27] bg-[#3D2E27] text-[#FDFBF7] py-3 font-sans text-[11px] tracking-[0.26em] uppercase hover:bg-[#5A463B] hover:border-[#5A463B] disabled:opacity-60 transition-colors"
          >
            {submitting ? 'Entrando...' : 'Entrar no Painel'}
          </button>
        </form>

        <div className="mt-8 pt-6 border-t border-[#3D2E27]/10 text-center">
          <Link
            to="/"
            className="font-sans text-[10px] tracking-[0.25em] uppercase text-[#5A463B] hover:text-[#3D2E27] transition-colors"
          >
            ← Voltar ao portfólio
          </Link>
        </div>
      </motion.div>
    </div>
  )
}