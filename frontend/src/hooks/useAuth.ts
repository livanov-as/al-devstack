import { useContext } from 'react'
import { AuthContext, AuthContextType } from '../context/AuthContext'

/**
 * Custom hook to safely consume the authentication context state.
 */
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error(
      'useAuth must be executed within an architectural AuthProvider node',
    )
  }
  return context
}
