import React, { useState } from 'react'
import { forgotPassword } from '../services/users'
import { useNavigate } from 'react-router-dom'

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const navigate = useNavigate()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)
    try {
      await forgotPassword(email.trim())
      // The server answers the same way whether or not the email is registered.
      setMessage({ type: 'success', text: 'If an account exists for this email, a reset link has been sent. Check your inbox and spam folder.' })
    } catch (err: any) {
      // A real failure (e.g. the mail server is down) should not look like success.
      setMessage({ type: 'error', text: err?.message || 'Could not send the reset email. Please try again later.' })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center py-24">
      <form onSubmit={handleSubmit} className="bg-white shadow-lg rounded-lg p-8 w-full max-w-md">
        <h1 className="text-2xl font-semibold mb-2">Forgot Password</h1>
        <p className="text-sm text-gray-600 mb-6">Enter the email you added to your account and we will send you a reset link.</p>
        <label className="block text-sm font-medium mb-2">Email</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="w-full border rounded px-3 py-2 mb-4"
          required
        />
        <button type="submit" disabled={loading} className="w-full bg-blue-600 hover:bg-blue-700 text-white rounded px-4 py-2">
          {loading ? 'Sending...' : 'Send reset link'}
        </button>
        {message && (
          <p className={`mt-4 text-sm ${message.type === 'error' ? 'text-red-600' : 'text-green-700'}`} role="status">
            {message.text}
          </p>
        )}
        <p className="mt-4 text-xs text-gray-500">
          Registered with only a mobile number? Email resets are not available for your account yet. Please contact FASTagSeva support.
        </p>
        <button type="button" onClick={() => navigate('/login')} className="mt-4 text-blue-600 text-sm">Back to login</button>
      </form>
    </div>
  )
}

export default ForgotPassword
