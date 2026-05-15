import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import * as authApi from '../../api/auth'
import { useAuthStore } from '../../stores/authStore'

const schema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
})

type FormData = z.infer<typeof schema>

export default function Login() {
  const navigate = useNavigate()
  const setAuth = useAuthStore((s) => s.setAuth)
  const [apiError, setApiError] = useState<string | null>(null)
  const [lockoutMessage, setLockoutMessage] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: FormData) => {
    setApiError(null)
    setLockoutMessage(null)
    try {
      const { tokens } = await authApi.login(data.email, data.password)
      // Fetch full user info including role
      const userInfo = await authApi.getMe(tokens.access_token)
      setAuth(tokens.access_token, tokens.refresh_token, {
        id: userInfo.id,
        email: userInfo.email,
        role: userInfo.role,
      })
      navigate(userInfo.role === 'admin' ? '/evaluator' : '/submitter', { replace: true })
    } catch (err: unknown) {
      const response = (err as { response?: { status?: number; data?: { detail?: string } } })
        ?.response
      if (response?.status === 429) {
        setLockoutMessage(
          response.data?.detail ?? 'Too many failed attempts. Please wait before trying again.',
        )
      } else if (response?.status === 401) {
        setApiError('Invalid email or password.')
      } else {
        setApiError('Login failed. Please try again.')
      }
    }
  }

  return (
    <div className="flex min-h-screen">
      {/* Left brand panel — gradient */}
      <div className="hidden lg:flex lg:w-2/5 bg-gradient-brand flex-col justify-between p-12 relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-16 -right-16 w-64 h-64 rounded-full bg-white/5" />
        <div className="absolute bottom-16 -left-16 w-56 h-56 rounded-full bg-white/5" />
        <div>
          <span className="text-white font-extrabold text-2xl tracking-tight">
            Innovat<span className="text-primary-200">EPAM</span>
          </span>
          <p className="mt-2 text-primary-200 text-sm font-medium">Innovation Portal</p>
        </div>
        <div className="space-y-6 relative z-10">
          <div className="w-10 h-1 rounded-full bg-gradient-to-r from-accent-400 to-primary-300" />
          <blockquote className="text-white/90 text-lg font-light leading-relaxed">
            &ldquo;The best way to predict the future is to invent it.&rdquo;
          </blockquote>
          <p className="text-primary-200 text-sm">Share your ideas. Shape the future.</p>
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
            <h1 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h1>
            <p className="text-sm text-gray-500 mb-7">Sign in to your account to continue</p>

            {lockoutMessage && (
              <div className="mb-5 flex items-start gap-2.5 rounded-lg bg-amber-50 border border-amber-200 px-4 py-3 text-sm text-amber-800">
                <span className="mt-0.5">🔒</span>
                <span>{lockoutMessage}</span>
              </div>
            )}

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
                  placeholder="••••••••"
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
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-gray-500">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-medium text-primary-600 hover:text-primary-700">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
