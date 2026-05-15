import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import * as authApi from '../../api/auth'

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
})

type FormData = z.infer<typeof schema>

export default function Register() {
  const navigate = useNavigate()
  const [apiError, setApiError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setApiError(null)
    try {
      await authApi.register(data.email, data.password)
      navigate('/login', { state: { registered: true } })
    } catch (err: unknown) {
      const status = (err as { response?: { status?: number; data?: { detail?: string } } })
        ?.response?.status
      if (status === 409) {
        setApiError('An account with this email already exists.')
      } else {
        setApiError('Registration failed. Please try again.')
      }
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left brand panel — gradient */}
      <div className="hidden lg:flex lg:w-2/5 bg-gradient-brand flex-col justify-between p-12 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute bottom-16 -left-16 w-56 h-56 rounded-full bg-white/5" />
        <div>
          <span className="text-white font-extrabold text-2xl tracking-tight">
            Innovat<span className="text-primary-200">EPAM</span>
          </span>
          <p className="mt-2 text-primary-200 text-sm font-medium">Innovation Portal</p>
        </div>
        <div className="space-y-4 relative z-10">
          <div className="w-10 h-1 rounded-full bg-gradient-to-r from-accent-400 to-primary-300" />
          <p className="text-white/90 text-lg font-light leading-relaxed">
            Join the community of innovators driving EPAM forward.
          </p>
          <ul className="space-y-2 text-primary-200 text-sm">
            <li className="flex items-center gap-2"><span className="text-accent-300">✓</span> Submit your ideas</li>
            <li className="flex items-center gap-2"><span className="text-accent-300">✓</span> Track evaluation status</li>
            <li className="flex items-center gap-2"><span className="text-accent-300">✓</span> Receive expert feedback</li>
          </ul>
        </div>
        <p className="text-primary-300/60 text-xs">&copy; {new Date().getFullYear()} EPAM Systems</p>
      </div>

      {/* Right form panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12 bg-mesh-bg">
        <div className="w-full max-w-md">
          {/* Mobile logo */}
          <div className="lg:hidden text-center mb-8">
            <span className="font-extrabold text-xl tracking-tight text-gradient-brand">
              InnovatEPAM
            </span>
          </div>

          <div className="bg-white/80 backdrop-blur-sm rounded-2xl shadow-card-colored ring-1 ring-primary-100 p-8">
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Create your account</h1>
            <p className="text-sm text-gray-500 mb-7">Start submitting your ideas today</p>

            {apiError && (
              <div className="mb-5 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
                {apiError}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Email address
                </label>
                <input
                  id="email"
                  type="email"
                  {...register('email')}
                  className="w-full rounded-lg border border-primary-200 bg-primary-50/40 px-3.5 py-2.5 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
                  placeholder="you@example.com"
                />
                {errors.email && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.email.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1.5">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  {...register('password')}
                  className="w-full rounded-lg border border-primary-200 bg-primary-50/40 px-3.5 py-2.5 text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent transition"
                  placeholder="Min. 8 characters"
                />
                {errors.password && (
                  <p className="mt-1.5 text-xs text-red-600">{errors.password.message}</p>
                )}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-gradient-brand px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition shadow-md shadow-primary-500/25"
              >
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Already have an account?{' '}
              <Link to="/login" className="font-medium text-primary-600 hover:text-primary-700">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
